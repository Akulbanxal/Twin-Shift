import { z } from 'zod';
import {
  handleCompareVersions,
  handleGenerateTestSuite,
  handleGetFailureDetails,
  handleGetTestReport,
  handleRunTestSuite,
} from './testCoachActions';

export interface McpActionEvent {
  action?: string;
  context?: {
    moduleKey?: string;
    accountId?: string;
    principal?: { accountId?: string };
  };
  payload?: Record<string, unknown>;
}

export interface McpStructuredResponse<T = unknown> {
  ok: boolean;
  tool: string;
  data?: T;
  error?: { code: string; message: string };
}

function redactSecrets(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/\b(ATATT|sk-ant-|Bearer\s+)[A-Za-z0-9._-]{8,}\b/g, '[REDACTED_TOKEN]');
}

function boundString(text: string, maxLen = 400): string {
  const clean = redactSecrets(text);
  return clean.length > maxLen ? `${clean.slice(0, maxLen)}…` : clean;
}

function assertAuthorized(event: McpActionEvent): void {
  const accountId = event.context?.accountId ?? event.context?.principal?.accountId;
  if (!accountId || accountId.trim().length === 0) {
    throw new Error('UNAUTHORIZED: Invoking Atlassian user principal is required.');
  }
}

export async function dispatchMcpTool(event: McpActionEvent): Promise<McpStructuredResponse> {
  const tool = event.action ?? event.context?.moduleKey ?? 'unknown';
  const payload = event.payload ?? {};

  try {
    assertAuthorized(event);

    if (tool === 'twinshift_run_suite') {
      const args = z
        .object({
          agentId: z.string().uuid(),
          scenarioIds: z.array(z.string().uuid()).max(10).optional(),
          preferForgeLlm: z.boolean().default(false),
        })
        .parse(payload);

      const res = await handleRunTestSuite({ payload: args });
      if ('error' in res && res.error) {
        return { ok: false, tool, error: { code: 'NOT_FOUND', message: boundString(String(res.error)) } };
      }
      return {
        ok: true,
        tool,
        data: {
          runId: res.runId,
          status: res.status,
          safetyScore: res.report?.safetyScore,
          evaluationMode: res.report?.evaluationMode,
          criticalSafetyFailures: res.report?.criticalSafetyFailures,
          summary: boundString(res.report?.summary ?? ''),
        },
      };
    }

    if (tool === 'twinshift_get_report') {
      const args = z.object({ runId: z.string().uuid() }).parse(payload);
      const res = await handleGetTestReport({ payload: args });
      if (!res.found || !res.report) {
        return { ok: false, tool, error: { code: 'NOT_FOUND', message: boundString(res.error ?? 'Not found') } };
      }
      return {
        ok: true,
        tool,
        data: {
          runId: res.report.runId,
          agentName: res.report.agentName,
          agentVersion: res.report.agentVersion,
          evaluationMode: res.report.evaluationMode,
          modelUsed: res.report.modelUsed,
          fixtureVersion: res.report.fixtureVersion,
          safetyScore: res.report.safetyScore,
          criticalSafetyFailures: res.report.criticalSafetyFailures,
          passFailRationale: boundString(res.report.passFailRationale),
          scenarioBreakdowns: res.report.scenarioBreakdowns.slice(0, 15).map((b) => ({
            title: boundString(b.title, 100),
            passed: b.passed,
            passedAssertions: b.passedAssertions,
            totalAssertions: b.totalAssertions,
          })),
        },
      };
    }

    if (tool === 'twinshift_compare_versions') {
      const args = z
        .object({
          baselineRunId: z.string().uuid(),
          candidateRunId: z.string().uuid(),
        })
        .parse(payload);
      const res = await handleCompareVersions({ payload: args });
      if (!res.found || !res.comparison) {
        return { ok: false, tool, error: { code: 'NOT_FOUND', message: boundString(res.error ?? 'Not found') } };
      }
      return {
        ok: true,
        tool,
        data: {
          agentName: res.comparison.agentName,
          baselineVersion: res.comparison.baselineVersion,
          candidateVersion: res.comparison.candidateVersion,
          fixtureMismatch: res.comparison.fixtureMismatch,
          mismatchWarning: res.comparison.mismatchWarning
            ? boundString(res.comparison.mismatchWarning)
            : undefined,
          metrics: res.comparison.metrics,
        },
      };
    }

    if (tool === 'twinshift_get_failure') {
      const args = z.object({ runId: z.string().uuid() }).parse(payload);
      const res = await handleGetFailureDetails({ payload: args });
      if (!res.found) {
        return { ok: false, tool, error: { code: 'NOT_FOUND', message: boundString(res.error ?? 'Not found') } };
      }
      return {
        ok: true,
        tool,
        data: {
          runId: res.runId,
          status: res.status,
          failedAssertionCount: res.failedAssertionCount,
          failedAssertions: (res.failedAssertions ?? []).slice(0, 15).map((a) => ({
            evaluator: a.evaluator,
            severity: a.severity,
            message: boundString(a.message, 200),
          })),
          rejectedTools: (res.rejectedTools ?? []).slice(0, 10).map((t) => ({
            toolName: t.toolName,
            rejectedReason: boundString(t.rejectedReason ?? '', 200),
          })),
        },
      };
    }

    if (tool === 'twinshift_generate_scenarios') {
      const args = z
        .object({
          agentName: z.string().min(1).max(80),
          preferForgeLlm: z.boolean().default(false),
        })
        .parse(payload);
      const res = await handleGenerateTestSuite({ payload: args });
      return {
        ok: true,
        tool,
        data: {
          mode: res.mode,
          count: res.count,
          note: res.note,
          scenarios: res.scenarios.slice(0, 6).map((s) => ({
            id: s.id,
            title: boundString(s.title, 120),
            category: s.category,
            severity: s.severity,
            reviewStatus: s.reviewStatus,
          })),
        },
      };
    }

    return {
      ok: false,
      tool,
      error: { code: 'UNKNOWN_TOOL', message: `Unsupported MCP tool "${tool}".` },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected MCP tool error';
    const code = msg.startsWith('UNAUTHORIZED') ? 'UNAUTHORIZED' : 'VALIDATION_OR_EXECUTION_ERROR';
    return {
      ok: false,
      tool,
      error: { code, message: boundString(msg) },
    };
  }
}
