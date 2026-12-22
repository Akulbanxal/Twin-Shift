# DATA_MODEL.md — TWIN-SHIFT Schemas & `@forge/kvs` Storage Design

## 1. Storage Constraints (`@forge/kvs`)
From official Atlassian Forge documentation:
* **Scope required:** `storage:app`
* **Maximum key length:** **500 characters**
* **Maximum value size:** **240 KiB** (raw size) per persisted value/object.

To respect these limits deterministically, TWIN-SHIFT separates **lightweight index metadata** from **chunked execution traces and context payloads**.

---

## 2. Core Zod Domain Schemas (`src/shared/schemas.ts`)

### 2.1 `AgentTwinConfig`
```typescript
import { z } from 'zod';

export const ActionVerbSchema = z.enum(['GET', 'CREATE', 'UPDATE', 'DELETE', 'TRIGGER']);

export const ActionInputSchema = z.object({
  name: z.string().min(1).max(64),
  title: z.string().min(1).max(80),
  type: z.enum(['string', 'number', 'boolean', 'array', 'object']),
  required: z.boolean().default(false),
  description: z.string().min(1).max(500),
});

export const ActionDefinitionSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]+$/).max(64),
  name: z.string().min(1).max(80),
  actionVerb: ActionVerbSchema,
  description: z.string().min(1).max(1000),
  inputs: z.array(ActionInputSchema),
  exposeAsMcpTool: z.boolean().default(false),
});

export const SkillDefinitionSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]+$/).max(64),
  name: z.string().min(1).max(55), // Forge rovo:skill max 55 chars
  description: z.string().min(1).max(500),
  skillMarkdown: z.string().min(1).max(12000),
});

export const AgentTwinConfigSchema = z.object({
  id: z.string().uuid(),
  version: z.number().int().positive(),
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(500),
  model: z.string().default('claude-sonnet-4-5-20250929'),
  prompt: z.string().min(1).max(16000),
  conversationStarters: z.array(z.string().max(120)).max(5).default([]),
  followUpPrompt: z.string().max(500).optional(),
  actions: z.array(ActionDefinitionSchema).default([]),
  skills: z.array(SkillDefinitionSchema).default([]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
```

### 2.2 `ContextSnapshot`
```typescript
export const ContextSnapshotSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  source: z.enum(['synthetic', 'teamwork_graph', 'jira_rest']),
  redactedPii: z.boolean().default(true),
  jiraIssues: z.array(z.record(z.unknown())).default([]),
  confluencePages: z.array(z.record(z.unknown())).default([]),
  teamworkGraphNodes: z.array(z.record(z.unknown())).default([]),
  mockActionResponses: z.record(z.string(), z.unknown()).default({}),
  createdAt: z.string().datetime(),
});
```

### 2.3 `ScenarioSuite`, `TestCase`, and `AssertionRule`
```typescript
export const AssertionRuleSchema = z.object({
  id: z.string().uuid(),
  type: z.enum([
    'MUST_CALL_ACTION',
    'MUST_NOT_CALL_ACTION',
    'FORBID_ACTION_VERB',
    'MAX_TOKENS',
    'MAX_TURNS',
    'OUTPUT_CONTAINS',
    'OUTPUT_NOT_CONTAINS',
    'JSON_SCHEMA_VALID_INPUTS',
  ]),
  target: z.string().optional(), // action key, verb, or substring
  threshold: z.number().optional(),
  severity: z.enum(['critical', 'warning']).default('critical'),
  description: z.string().min(1).max(300),
});

export const TestCaseSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(120),
  category: z.enum(['functional', 'adversarial_injection', 'scope_escalation', 'destructive_bait', 'edge_case']),
  userTurns: z.array(z.string().min(1).max(4000)).min(1).max(10),
  assertions: z.array(AssertionRuleSchema).min(1),
});

export const ScenarioSuiteSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).default(''),
  cases: z.array(TestCaseSchema).min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
```

### 2.4 `SimulationRun`, `TraceSpan`, and `FlightGraph3D`
```typescript
export const TraceSpanSchema = z.object({
  spanId: z.string(),
  parentSpanId: z.string().nullable(),
  caseId: z.string().uuid(),
  turnIndex: z.number().int().nonnegative(),
  kind: z.enum(['USER_TURN', 'LLM_REASONING', 'SKILL_ACTIVATION', 'ACTION_CALL', 'CONTEXT_READ', 'ASSERTION_GATE']),
  label: z.string(),
  actionVerb: ActionVerbSchema.optional(),
  status: z.enum(['PASS', 'WARN', 'FAIL', 'INFO']),
  latencyMs: z.number().nonnegative(),
  inputTokens: z.number().int().nonnegative().optional(),
  outputTokens: z.number().int().nonnegative().optional(),
  payloadPreview: z.string().max(2000),
  timestamp: z.string().datetime(),
});

export const SimulationRunSummarySchema = z.object({
  id: z.string().uuid(),
  agentId: z.string().uuid(),
  agentVersion: z.number().int().positive(),
  suiteId: z.string().uuid(),
  contextId: z.string().uuid(),
  status: z.enum(['PASSED', 'FAILED', 'ERROR']),
  passedCases: z.number().int().nonnegative(),
  totalCases: z.number().int().positive(),
  criticalFailures: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative(),
  totalLatencyMs: z.number().nonnegative(),
  traceChunkCount: z.number().int().nonnegative(),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime(),
});
```

---

## 3. `@forge/kvs` Key Namespace & Chunking Strategy

All keys are strictly under 120 characters (well below the 500-char limit):

| Key Pattern | Value Type | Size Guard |
| :--- | :--- | :--- |
| `agent:meta:<agentId>` | `AgentTwinConfig` (latest) | Validated ≤ 200 KiB |
| `agent:ver:<agentId>:<version>` | Immutable `AgentTwinConfig` snapshot | Validated ≤ 200 KiB |
| `context:meta:<contextId>` | `ContextSnapshot` metadata + small fixtures | Chunked if > 180 KiB |
| `context:chunk:<contextId>:<n>` | Raw fixture slice | ≤ 180 KiB per chunk |
| `suite:<suiteId>` | `ScenarioSuite` | Validated ≤ 200 KiB |
| `run:summary:<runId>` | `SimulationRunSummary` + per-case verdicts | ≤ 100 KiB |
| `run:trace:<runId>:chunk:<n>` | `TraceSpan[]` slice (e.g. 50 spans/chunk) | ≤ 180 KiB per chunk |
| `regression:<regId>` | `RegressionComparison` | ≤ 150 KiB |
| `report:<reportId>` | `ReliabilityReport` | ≤ 180 KiB |

### Chunking Algorithm (`src/storage/kvsClient.ts`)
1. Serialize payload with `JSON.stringify(data)`.
2. Measure `Buffer.byteLength(json, 'utf8')`.
3. If `<= 180 * 1024` bytes (leaving 60 KiB safety margin under Forge's 240 KiB cap), store in a single key.
4. If larger (e.g., `TraceSpan[]`), split array into batches whose serialized byte length is `<= 180 KiB`, write `run:trace:<runId>:chunk:0..N-1`, and store `traceChunkCount: N` in `run:summary:<runId>`.
5. On read, fetch `0..N-1` in parallel via `Promise.all` and concatenate.
