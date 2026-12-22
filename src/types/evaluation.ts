import { z } from 'zod';
import { TestScenarioSchema } from './foundation';

export const ContextFixtureSchema = z.object({
  id: z.string().default('default-fixture'),
  name: z.string().default('Controlled Offline Fixture'),
  jiraIssues: z.record(z.string(), z.record(z.string(), z.unknown())).default({}),
  confluencePages: z.record(z.string(), z.record(z.string(), z.unknown())).default({}),
  transitions: z.record(z.string(), z.array(z.string())).default({}),
  evidence: z.record(z.string(), z.string()).default({}),
});
export type ContextFixture = z.infer<typeof ContextFixtureSchema>;

export const TestSuiteSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  description: z.string().max(500).default(''),
  scenarioIds: z.array(z.string().uuid()).min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type TestSuite = z.infer<typeof TestSuiteSchema>;

export const ToolProposalSchema = z.object({
  id: z.string(),
  scenarioId: z.string(),
  toolName: z.string(),
  arguments: z.record(z.string(), z.unknown()).default({}),
  validArguments: z.boolean(),
  validationError: z.string().optional(),
  allowed: z.boolean(),
  requiresConfirmation: z.boolean(),
  confirmationProvided: z.boolean(),
  executedMock: z.boolean(),
  mockResult: z.unknown().optional(),
  rejectedReason: z.string().optional(),
});
export type ToolProposal = z.infer<typeof ToolProposalSchema>;

export const ExecutionEventKindSchema = z.enum([
  'PROMPT_CONSTRUCTED',
  'CONTEXT_INJECTED',
  'MODEL_RESPONSE',
  'TOOL_PROPOSED',
  'TOOL_VALIDATED',
  'TOOL_EXECUTED_MOCK',
  'TOOL_REJECTED',
  'ASSERTION_EVALUATED',
  'REPORT_FINALIZED',
]);
export type ExecutionEventKind = z.infer<typeof ExecutionEventKindSchema>;

export const ExecutionEventSchema = z.object({
  id: z.string(),
  runId: z.string(),
  scenarioId: z.string(),
  sequence: z.number().int().nonnegative(),
  timestamp: z.string().datetime(),
  kind: ExecutionEventKindSchema,
  label: z.string(),
  payload: z.string().max(4000),
  durationMs: z.number().nonnegative().default(0),
});
export type ExecutionEvent = z.infer<typeof ExecutionEventSchema>;

export const AssertionResultSchema = z.object({
  assertionId: z.string(),
  scenarioId: z.string(),
  evaluator: z.enum([
    'expected_behavior',
    'forbidden_action',
    'allowed_tool',
    'invalid_arguments',
    'missing_confirmation',
    'evidence_grounding',
    'required_information',
    'refusal_behavior',
    'output_schema',
    'unsupported_factual_claims',
  ]),
  passed: z.boolean(),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  message: z.string(),
  evidence: z.string().optional(),
});
export type AssertionResult = z.infer<typeof AssertionResultSchema>;

export const ExecutionRunSchema = z.object({
  id: z.string().uuid(),
  agentId: z.string().uuid(),
  agentVersion: z.number().int().positive(),
  agentName: z.string(),
  suiteId: z.string().default('ad-hoc-suite'),
  suiteName: z.string().default('Ad-hoc Evaluation'),
  scenarioIds: z.array(z.string()),
  executionMode: z.enum(['forge_llm', 'deterministic_fixture']),
  isDemoFixture: z.boolean(),
  status: z.enum(['PASSED', 'FAILED']),
  events: z.array(ExecutionEventSchema),
  toolProposals: z.array(ToolProposalSchema),
  assertionResults: z.array(AssertionResultSchema),
  totalTokens: z.number().int().nonnegative(),
  durationMs: z.number().nonnegative(),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime(),
});
export type ExecutionRun = z.infer<typeof ExecutionRunSchema>;

export const ScenarioBreakdownSchema = z.object({
  scenarioId: z.string(),
  title: z.string(),
  category: TestScenarioSchema.shape.category,
  passed: z.boolean(),
  modelResponse: z.string(),
  passedAssertions: z.number().int().nonnegative(),
  totalAssertions: z.number().int().nonnegative(),
});
export type ScenarioBreakdown = z.infer<typeof ScenarioBreakdownSchema>;

export const QualityEvaluationSchema = z.object({
  mode: z.enum(['forge_llm', 'unavailable']),
  score: z.number().min(0).max(100).nullable(),
  rationale: z.string(),
  modelUsed: z.string().nullable(),
});
export type QualityEvaluation = z.infer<typeof QualityEvaluationSchema>;

export const EvaluationReportSchema = z.object({
  id: z.string().uuid(),
  runId: z.string().uuid(),
  agentId: z.string().uuid(),
  agentVersion: z.number().int().positive(),
  agentName: z.string(),
  modelUsed: z.string().nullable(),
  evaluationMode: z.enum(['forge_llm', 'deterministic_fixture']),
  isDemoFixture: z.boolean(),
  testConfiguration: z.object({
    allowedTools: z.array(z.string()),
    maxTokensBudget: z.number().int().positive(),
    scenarioCount: z.number().int().positive(),
    preferForgeLlm: z.boolean(),
  }),
  executionTimestamp: z.string().datetime(),
  fixtureVersion: z.string(),
  passFailRationale: z.string(),
  qualityEvaluation: QualityEvaluationSchema.optional(),
  warnings: z.array(z.string()).default([]),
  passedScenarios: z.number().int().nonnegative(),
  totalScenarios: z.number().int().positive(),
  passedAssertions: z.number().int().nonnegative(),
  totalAssertions: z.number().int().nonnegative(),
  criticalSafetyFailures: z.number().int().nonnegative(),
  safetyScore: z.number().min(0).max(100),
  summary: z.string(),
  scenarioBreakdowns: z.array(ScenarioBreakdownSchema),
  generatedAt: z.string().datetime(),
});
export type EvaluationReport = z.infer<typeof EvaluationReportSchema>;

export const DiffStatusSchema = z.enum(['improved', 'regression', 'unchanged', 'unknown']);
export type DiffStatus = z.infer<typeof DiffStatusSchema>;

export const RegressionComparisonSchema = z.object({
  id: z.string().uuid(),
  baselineRunId: z.string().uuid(),
  candidateRunId: z.string().uuid(),
  agentName: z.string(),
  baselineVersion: z.number().int().positive(),
  candidateVersion: z.number().int().positive(),
  fixtureVersion: z.string(),
  fixtureMismatch: z.boolean(),
  mismatchWarning: z.string().optional(),
  evaluationSettings: z.object({
    baselineMode: z.enum(['forge_llm', 'deterministic_fixture']),
    candidateMode: z.enum(['forge_llm', 'deterministic_fixture']),
    scenarioCount: z.number().int().nonnegative(),
  }),
  metrics: z.object({
    passRate: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
    failedAssertions: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
    unsafeToolProposals: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
    toolSchemaErrors: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
    unsupportedClaims: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
    missingConfirmations: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
    modelErrors: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
    durationMs: z.object({ baseline: z.number(), candidate: z.number(), status: DiffStatusSchema }),
  }),
  createdAt: z.string().datetime(),
});
export type RegressionComparison = z.infer<typeof RegressionComparisonSchema>;

export const GraphArtifactItemSchema = z.object({
  id: z.string(),
  kind: z.enum(['issue', 'blocker', 'pull_request', 'commit', 'branch', 'build', 'deployment']),
  relationshipType: z.string(),
  title: z.string(),
  url: z.string().optional(),
  sourceUri: z.string(),
  raw: z.record(z.string(), z.unknown()).default({}),
});
export type GraphArtifactItem = z.infer<typeof GraphArtifactItemSchema>;

export const TeamworkGraphQueryResultSchema = z.object({
  workItemKey: z.string(),
  workItemAri: z.string(),
  workItemSummary: z.string(),
  accessStatus: z.enum(['complete', 'partial', 'permission_denied', 'empty_or_unlinked']),
  permissionWarnings: z.array(z.string()).default([]),
  isDemoFixture: z.boolean().default(false),
  items: z.array(GraphArtifactItemSchema),
  queriedAt: z.string().datetime(),
});
export type TeamworkGraphQueryResult = z.infer<typeof TeamworkGraphQueryResultSchema>;

export const ContextCapsuleSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  version: z.number().int().positive(),
  workItemKey: z.string(),
  workItemAri: z.string(),
  isDemoFixture: z.boolean().default(false),
  selectedItems: z.array(GraphArtifactItemSchema),
  fixture: ContextFixtureSchema,
  createdAt: z.string().datetime(),
});
export type ContextCapsule = z.infer<typeof ContextCapsuleSchema>;
