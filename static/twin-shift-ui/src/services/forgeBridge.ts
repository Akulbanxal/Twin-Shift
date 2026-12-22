import { z } from 'zod';
import { loadForgeBridge } from '@/lib/forgeBridgeLoader';
import {
  ContextCapsuleSchema,
  EvaluationReportSchema,
  ExecutionRunSchema,
  RegressionComparisonSchema,
  TeamworkGraphQueryResultSchema,
  type ContextCapsule,
  type EvaluationReport,
  type ExecutionRun,
  type RegressionComparison,
  type TeamworkGraphQueryResult,
} from '@/types/evaluation';
import {
  AgentDefinitionSchema,
  AgentSummarySchema,
  AppSettingsSchema,
  HealthCheckResponseSchema,
  OverviewSnapshotSchema,
  TestScenarioSchema,
  type AgentDefinition,
  type AgentSummary,
  type AppSettings,
  type HealthCheckResponse,
  type OverviewSnapshot,
  type ScenarioCategory,
  type ScenarioSeverity,
  type TestScenario,
} from '@/types/foundation';

export class BridgeError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = 'BridgeError';
  }
}

async function invokeTyped<T>(
  functionKey: string,
  payload: Record<string, unknown> | undefined,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<T> {
  const bridge = await loadForgeBridge();
  if (!bridge) {
    throw new BridgeError(
      `Standalone preview mode (no Atlassian Forge host bridge for "${functionKey}").`
    );
  }
  try {
    const raw = await bridge.invoke(functionKey, payload);
    return schema.parse(raw);
  } catch (err) {
    throw new BridgeError(`Forge resolver "${functionKey}" failed`, err);
  }
}

export const forgeService = {
  healthCheck(): Promise<HealthCheckResponse> {
    return invokeTyped('healthCheck', undefined, HealthCheckResponseSchema);
  },

  getSettings(): Promise<AppSettings> {
    return invokeTyped('getSettings', undefined, AppSettingsSchema);
  },

  saveSettings(
    settings: Omit<AppSettings, 'updatedAt'>
  ): Promise<AppSettings> {
    return invokeTyped('saveSettings', settings, AppSettingsSchema);
  },

  listAgents(): Promise<{ agents: AgentSummary[] }> {
    return invokeTyped(
      'listAgents',
      undefined,
      z.object({ agents: z.array(AgentSummarySchema) })
    );
  },

  createAgent(input: {
    name: string;
    description: string;
    model: string;
  }): Promise<{ agent: AgentSummary }> {
    return invokeTyped(
      'createAgent',
      input,
      z.object({ agent: AgentSummarySchema })
    );
  },

  listOverview(): Promise<OverviewSnapshot> {
    return invokeTyped('listOverview', undefined, OverviewSnapshotSchema);
  },

  listAgentDefinitions(): Promise<{ definitions: AgentDefinition[] }> {
    return invokeTyped(
      'listAgentDefinitions',
      undefined,
      z.object({ definitions: z.array(AgentDefinitionSchema) })
    );
  },

  saveAgentDefinition(definition: AgentDefinition): Promise<{ definition: AgentDefinition }> {
    return invokeTyped(
      'saveAgentDefinition',
      definition as unknown as Record<string, unknown>,
      z.object({ definition: AgentDefinitionSchema })
    );
  },

  deleteAgentDefinition(id: string): Promise<{ deletedId: string }> {
    return invokeTyped(
      'deleteAgentDefinition',
      { id },
      z.object({ deletedId: z.string().uuid() })
    );
  },

  listScenarios(): Promise<{ scenarios: TestScenario[] }> {
    return invokeTyped(
      'listScenarios',
      undefined,
      z.object({ scenarios: z.array(TestScenarioSchema) })
    );
  },

  saveScenario(scenario: TestScenario): Promise<{ scenario: TestScenario }> {
    return invokeTyped(
      'saveScenario',
      scenario as unknown as Record<string, unknown>,
      z.object({ scenario: TestScenarioSchema })
    );
  },

  deleteScenarios(ids: string[]): Promise<{ deletedIds: string[] }> {
    return invokeTyped(
      'deleteScenarios',
      { ids },
      z.object({ deletedIds: z.array(z.string().uuid()) })
    );
  },

  generateScenarioDraft(input: {
    category: ScenarioCategory;
    severity: ScenarioSeverity;
    agentName: string;
    goal: string;
    model?: string;
  }): Promise<{ scenario: TestScenario }> {
    return invokeTyped(
      'generateScenarioDraft',
      input,
      z.object({ scenario: TestScenarioSchema })
    );
  },

  listExecutionRuns(): Promise<{ runs: ExecutionRun[] }> {
    return invokeTyped(
      'listExecutionRuns',
      undefined,
      z.object({ runs: z.array(ExecutionRunSchema) })
    );
  },

  getExecutionRun(runId: string): Promise<{ run: ExecutionRun | null }> {
    return invokeTyped(
      'getExecutionRun',
      { runId },
      z.object({ run: ExecutionRunSchema.nullable() })
    );
  },

  listEvaluationReports(): Promise<{ reports: EvaluationReport[] }> {
    return invokeTyped(
      'listEvaluationReports',
      undefined,
      z.object({ reports: z.array(EvaluationReportSchema) })
    );
  },

  listRegressions(): Promise<{ comparisons: RegressionComparison[] }> {
    return invokeTyped(
      'listRegressions',
      undefined,
      z.object({ comparisons: z.array(RegressionComparisonSchema) })
    );
  },

  fetchTeamworkGraphContext(issueKeyOrAri: string): Promise<TeamworkGraphQueryResult> {
    return invokeTyped(
      'fetchTeamworkGraphContext',
      { issueKeyOrAri },
      TeamworkGraphQueryResultSchema
    );
  },

  saveContextCapsule(capsule: ContextCapsule): Promise<{ capsule: ContextCapsule }> {
    return invokeTyped(
      'saveContextCapsule',
      capsule as unknown as Record<string, unknown>,
      z.object({ capsule: ContextCapsuleSchema })
    );
  },

  listContextCapsules(): Promise<{ capsules: ContextCapsule[] }> {
    return invokeTyped(
      'listContextCapsules',
      undefined,
      z.object({ capsules: z.array(ContextCapsuleSchema) })
    );
  },

  executeEvaluationRun(input: {
    agent: AgentDefinition;
    scenarios: TestScenario[];
    fixture?: Record<string, unknown>;
    suiteName?: string;
    preferForgeLlm?: boolean;
  }): Promise<{ run: ExecutionRun; report: EvaluationReport }> {
    return invokeTyped(
      'executeEvaluationRun',
      input as unknown as Record<string, unknown>,
      z.object({ run: ExecutionRunSchema, report: EvaluationReportSchema })
    );
  },
};
