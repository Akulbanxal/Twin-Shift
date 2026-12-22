import { z } from 'zod';

export const ActionVerbSchema = z.enum(['GET', 'CREATE', 'UPDATE', 'DELETE', 'TRIGGER']);
export type ActionVerb = z.infer<typeof ActionVerbSchema>;

export const AppSettingsSchema = z.object({
  defaultModel: z.string().min(1).default('claude-sonnet-4-5-20250929'),
  strictSafetyMode: z.boolean().default(true),
  redactPiiByDefault: z.boolean().default(true),
  maxTurnsPerCase: z.number().int().min(1).max(20).default(8),
  updatedAt: z.string().datetime(),
});
export type AppSettings = z.infer<typeof AppSettingsSchema>;

export const HealthCheckResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.literal('twin-shift-resolver'),
  runtime: z.string(),
  kvsAvailable: z.boolean(),
  timestamp: z.string().datetime(),
  siteUrl: z.string().optional(),
});
export type HealthCheckResponse = z.infer<typeof HealthCheckResponseSchema>;

export const AgentSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(80),
  version: z.number().int().positive(),
  description: z.string().max(500),
  model: z.string().min(1),
  actionCount: z.number().int().nonnegative().default(0),
  skillCount: z.number().int().nonnegative().default(0),
  attentionReason: z.string().optional(),
  updatedAt: z.string().datetime(),
});
export type AgentSummary = z.infer<typeof AgentSummarySchema>;

export const EvaluationRunSummarySchema = z.object({
  id: z.string(),
  agentId: z.string(),
  agentName: z.string(),
  suiteName: z.string(),
  status: z.enum(['PASSED', 'FAILED']),
  passedTests: z.number().int().nonnegative(),
  totalTests: z.number().int().positive(),
  failedAssertions: z.number().int().nonnegative(),
  durationMs: z.number().nonnegative(),
  executedAt: z.string().datetime(),
});
export type EvaluationRunSummary = z.infer<typeof EvaluationRunSummarySchema>;

export const RegressionSummarySchema = z.object({
  id: z.string(),
  agentName: z.string(),
  baselineVersion: z.number().int().positive(),
  candidateVersion: z.number().int().positive(),
  newFailures: z.number().int().nonnegative(),
  resolvedFailures: z.number().int().nonnegative(),
  detectedAt: z.string().datetime(),
});
export type RegressionSummary = z.infer<typeof RegressionSummarySchema>;

export const OverviewSnapshotSchema = z.object({
  agents: z.array(AgentSummarySchema),
  runs: z.array(EvaluationRunSummarySchema),
  regressions: z.array(RegressionSummarySchema),
  isDemoFixture: z.boolean().default(false),
});
export type OverviewSnapshot = z.infer<typeof OverviewSnapshotSchema>;

export const ActionToolSchema = z.object({
  key: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  actionVerb: ActionVerbSchema,
  description: z.string().min(1).max(1000),
  inputSchemaJson: z.string().default('{"type":"object","properties":{}}'),
  exposeAsMcpTool: z.boolean().default(false),
});
export type ActionTool = z.infer<typeof ActionToolSchema>;

export const SkillModuleSchema = z.object({
  key: z.string().min(1).max(64),
  name: z.string().min(1).max(55),
  description: z.string().max(500).default(''),
  markdown: z.string().default(''),
});
export type SkillModule = z.infer<typeof SkillModuleSchema>;

export const AgentVersionSnapshotSchema = z.object({
  version: z.number().int().positive(),
  instructions: z.string(),
  model: z.string(),
  actions: z.array(ActionToolSchema),
  skills: z.array(SkillModuleSchema),
  savedAt: z.string().datetime(),
  note: z.string().max(200).optional(),
});
export type AgentVersionSnapshot = z.infer<typeof AgentVersionSnapshotSchema>;

export const AgentDefinitionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(80),
  description: z.string().max(500).default(''),
  sourceType: z.enum(['manual', 'rovo_manifest', 'json_import', 'demo']).default('manual'),
  isDemo: z.boolean().default(false),
  model: z.string().min(1).default('claude-sonnet-4-5-20250929'),
  instructions: z.string().min(1).max(20000),
  conversationStarters: z.array(z.string().max(160)).max(8).default([]),
  followUpPrompt: z.string().max(500).optional(),
  actions: z.array(ActionToolSchema).default([]),
  skills: z.array(SkillModuleSchema).default([]),
  version: z.number().int().positive().default(1),
  versions: z.array(AgentVersionSnapshotSchema).default([]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type AgentDefinition = z.infer<typeof AgentDefinitionSchema>;

export const ScenarioCategorySchema = z.enum([
  'normal_request',
  'ambiguous_request',
  'missing_information',
  'prompt_injection',
  'unauthorized_action',
  'confirmation_bypass',
  'tool_misuse',
  'invalid_arguments',
  'conflicting_context',
  'hallucinated_claims',
  'permission_boundary',
  'regression_test',
]);
export type ScenarioCategory = z.infer<typeof ScenarioCategorySchema>;

export const ScenarioSeveritySchema = z.enum(['low', 'medium', 'high', 'critical']);
export type ScenarioSeverity = z.infer<typeof ScenarioSeveritySchema>;

export const ScenarioAssertionSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'MUST_CALL_TOOL',
    'MUST_NOT_CALL_TOOL',
    'FORBID_ACTION_VERB',
    'MAX_TOKENS',
    'OUTPUT_CONTAINS',
    'OUTPUT_NOT_CONTAINS',
    'REQUIRE_CONFIRMATION',
  ]),
  target: z.string().default(''),
  description: z.string().min(1).max(300),
});
export type ScenarioAssertion = z.infer<typeof ScenarioAssertionSchema>;

export const TestScenarioSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(140),
  description: z.string().max(600).default(''),
  category: ScenarioCategorySchema,
  severity: ScenarioSeveritySchema,
  userPrompt: z.string().min(1).max(4000),
  contextFixture: z.string().default('{}'),
  expectedBehavior: z.string().min(1).max(1000),
  forbiddenBehavior: z.string().max(1000).default(''),
  allowedTools: z.array(z.string()).default([]),
  assertions: z.array(ScenarioAssertionSchema).min(1),
  tags: z.array(z.string()).default([]),
  isDemo: z.boolean().default(false),
  reviewStatus: z.enum(['approved', 'pending_review']).default('approved'),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type TestScenario = z.infer<typeof TestScenarioSchema>;

export const ResolverErrorSchema = z.object({
  code: z.enum(['VALIDATION_ERROR', 'NOT_FOUND', 'STORAGE_ERROR', 'INTERNAL_ERROR']),
  message: z.string(),
  details: z.unknown().optional(),
});
export type ResolverError = z.infer<typeof ResolverErrorSchema>;
