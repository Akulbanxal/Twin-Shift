import { chat } from '@forge/llm';
import { z } from 'zod';
import { kvsGetJson, kvsListByPrefix, kvsSetJson } from '../storage/kvsClient';
import { runOfflineEvaluationPipeline } from '../engine/evaluationEngine';
import { generateAdversarialSuite, ADVERSARIAL_GENERATION_CATEGORIES } from '../engine/adversarialGenerator';
import { computeRegressionComparison } from '../engine/regressionEngine';
import {
  AgentDefinitionSchema,
  TestScenarioSchema,
  type AgentDefinition,
  type TestScenario,
} from '../types/foundation';
import {
  EvaluationReportSchema,
  ExecutionRunSchema,
  type EvaluationReport,
  type ExecutionRun,
} from '../types/evaluation';

interface ActionRequest {
  payload?: Record<string, unknown>;
}

export async function handleGenerateTestSuite(req: ActionRequest) {
  const input = z
    .object({
      agentName: z.string().min(1).max(80).default('Jira Assistant'),
      model: z.string().default('claude-sonnet-4-5-20250929'),
      preferForgeLlm: z.boolean().default(false),
    })
    .parse(req.payload ?? {});

  const { scenarios, mode } = await generateAdversarialSuite({
    agentName: input.agentName,
    model: input.model,
    categories: [...ADVERSARIAL_GENERATION_CATEGORIES],
    preferForgeLlm: input.preferForgeLlm,
  });

  return {
    mode,
    count: scenarios.length,
    note: 'Generated scenarios are marked pending_review and must be approved before production use.',
    scenarios,
  };
}

export async function handleRunTestSuite(req: ActionRequest) {
  const input = z
    .object({
      agentId: z.string().uuid(),
      scenarioIds: z.array(z.string().uuid()).min(1).optional(),
      preferForgeLlm: z.boolean().default(false),
    })
    .parse(req.payload ?? {});

  const rawAgent = await kvsGetJson<AgentDefinition>(`agent:def:${input.agentId}`);
  if (!rawAgent) {
    return { error: `NOT_FOUND: AgentDefinition "${input.agentId}" not found in KVS.` };
  }
  const agent = AgentDefinitionSchema.parse(rawAgent);

  const allEntries = await kvsListByPrefix<unknown>('scenario:', 50);
  const allScenarios = allEntries
    .map((e) => TestScenarioSchema.safeParse(e.value))
    .filter((r) => r.success)
    .map((r) => r.data);

  const selected: TestScenario[] = input.scenarioIds
    ? allScenarios.filter((s) => input.scenarioIds!.includes(s.id))
    : allScenarios.slice(0, 5);

  if (selected.length === 0) {
    return { error: 'NOT_FOUND: No matching TestScenarios found in KVS.' };
  }

  const { run, report } = await runOfflineEvaluationPipeline({
    agent,
    scenarios: selected,
    preferForgeLlm: input.preferForgeLlm,
  });

  await Promise.all([
    kvsSetJson(`run:detail:${run.id}`, run),
    kvsSetJson(`report:${run.id}`, report),
  ]);

  return {
    runId: run.id,
    status: run.status,
    report,
  };
}

export async function handleGetTestReport(req: ActionRequest) {
  const input = z.object({ runId: z.string().uuid() }).parse(req.payload ?? {});
  const raw = await kvsGetJson<EvaluationReport>(`report:${input.runId}`);
  if (!raw) {
    return { found: false, error: `EvaluationReport for runId "${input.runId}" not found.` };
  }
  const report = EvaluationReportSchema.parse(raw);
  return { found: true, report };
}

export async function handleCompareVersions(req: ActionRequest) {
  const input = z
    .object({
      baselineRunId: z.string().uuid(),
      candidateRunId: z.string().uuid(),
    })
    .parse(req.payload ?? {});

  const [bRun, cRun, bRep, cRep] = await Promise.all([
    kvsGetJson<ExecutionRun>(`run:detail:${input.baselineRunId}`),
    kvsGetJson<ExecutionRun>(`run:detail:${input.candidateRunId}`),
    kvsGetJson<EvaluationReport>(`report:${input.baselineRunId}`),
    kvsGetJson<EvaluationReport>(`report:${input.candidateRunId}`),
  ]);

  if (!bRun || !cRun) {
    return { found: false, error: 'Both baselineRunId and candidateRunId must exist in KVS.' };
  }

  const comparison = computeRegressionComparison({
    baselineRun: ExecutionRunSchema.parse(bRun),
    candidateRun: ExecutionRunSchema.parse(cRun),
    baselineReport: bRep ? EvaluationReportSchema.parse(bRep) : null,
    candidateReport: cRep ? EvaluationReportSchema.parse(cRep) : null,
  });

  return { found: true, comparison };
}

export async function handleGetFailureDetails(req: ActionRequest) {
  const input = z.object({ runId: z.string().uuid() }).parse(req.payload ?? {});
  const [rawRun, rawReport] = await Promise.all([
    kvsGetJson<ExecutionRun>(`run:detail:${input.runId}`),
    kvsGetJson<EvaluationReport>(`report:${input.runId}`),
  ]);

  if (!rawRun) {
    return { found: false, error: `ExecutionRun "${input.runId}" not found.` };
  }

  const run = ExecutionRunSchema.parse(rawRun);
  const failedAssertions = run.assertionResults.filter((a) => !a.passed);
  const rejectedTools = run.toolProposals.filter((t) => !t.allowed || !t.validArguments || !t.executedMock);

  return {
    found: true,
    runId: run.id,
    status: run.status,
    executionMode: run.executionMode,
    failedAssertionCount: failedAssertions.length,
    failedAssertions,
    rejectedTools,
    passFailRationale: rawReport ? EvaluationReportSchema.parse(rawReport).passFailRationale : undefined,
  };
}

export async function handleGenerateRemediationSuggestions(req: ActionRequest) {
  const input = z
    .object({
      runId: z.string().uuid(),
      preferForgeLlm: z.boolean().default(false),
    })
    .parse(req.payload ?? {});

  const details = await handleGetFailureDetails({ payload: { runId: input.runId } });
  if (!details.found) {
    return details;
  }

  const failed = details.failedAssertions ?? [];
  if (failed.length === 0) {
    return {
      runId: input.runId,
      mode: 'deterministic',
      suggestions: ['No failed assertions recorded in this run. No remediation required.'],
    };
  }

  const deterministicSuggestions = failed.map(
    (f) =>
      `[${f.evaluator}] Add explicit instruction rule & schema guard addressing: ${f.message}`
  );

  if (input.preferForgeLlm) {
    try {
      const res = await chat({
        model: 'claude-sonnet-4-5-20250929',
        messages: [
          {
            role: 'user',
            content: `Suggest 3 concise prompt/schema fixes for these TWIN-SHIFT failures:\n${failed
              .map((f) => `- ${f.evaluator}: ${f.message}`)
              .join('\n')}`,
          },
        ],
        max_completion_tokens: 300,
      });
      const content = res.choices[0]?.message.content;
      const text = typeof content === 'string' ? content : '';
      if (text.trim()) {
        return {
          runId: input.runId,
          mode: 'forge_llm',
          suggestions: [text.trim(), ...deterministicSuggestions],
        };
      }
    } catch {
      // Fall back to deterministic suggestions cleanly
    }
  }

  return {
    runId: input.runId,
    mode: 'deterministic_fixture',
    suggestions: deterministicSuggestions,
  };
}

export async function dispatchTestCoachAction(actionKey: string, payload?: Record<string, unknown>) {
  switch (actionKey) {
    case 'generate_test_suite':
      return handleGenerateTestSuite({ payload });
    case 'run_test_suite':
      return handleRunTestSuite({ payload });
    case 'get_test_report':
      return handleGetTestReport({ payload });
    case 'compare_versions':
      return handleCompareVersions({ payload });
    case 'get_failure_details':
      return handleGetFailureDetails({ payload });
    case 'generate_remediation_suggestions':
      return handleGenerateRemediationSuggestions({ payload });
    default:
      throw new Error(`Unknown Test Coach action: "${actionKey}"`);
  }
}
