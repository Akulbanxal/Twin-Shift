# PRODUCT.md — TWIN-SHIFT: The Forge Agent Reliability Lab

## 1. Executive Summary
**TWIN-SHIFT** is an Atlassian Forge-native reliability engineering lab for **Rovo Agents, Skills, Actions, and MCP Tools**. It enables Forge developers and AI platform engineers to test, stress-test, replay, and compare Rovo agent configurations in **controlled offline simulations** before shipping to production Jira and Confluence workspaces.

Instead of manually prompting a live agent in Rovo Chat and hoping it behaves safely, TWIN-SHIFT creates a **digital twin** of the agent's `manifest.yml` configuration (prompts, `rovo:skill` instructions, `action` schemas, and `rovo:mcp` tool bindings), pairs it with frozen **Teamwork Graph** and Jira/Confluence context snapshots, and executes deterministic + adversarial test suites powered by the **Forge LLM SDK (`@forge/llm`)**.

---

## 2. Problem Statement
Building reliable Rovo agents on Atlassian Forge currently suffers from four critical gaps:
1. **Non-deterministic regressions:** Small edits to `prompt`, `rovo:skill` (`SKILL.md`), or `action` descriptions can silently break tool selection or cause destructive `CREATE`/`UPDATE`/`DELETE` calls.
2. **Unsafe live testing:** Testing an agent against live Jira/Confluence projects risks mutating real tickets, leaking restricted data, or burning Rovo credits unpredictably.
3. **Opaque multi-step reasoning:** Standard chat UIs hide why an agent chose a specific action, how many tokens/turns it spent, or where a tool-call loop stalled.
4. **No CI-grade regression diffing:** Developers lack side-by-side behavioral, latency, token-cost, and safety-assertion diffs between Agent v1 and Agent v2.

---

## 3. Target Personas
| Persona | Primary Goals | Key TWIN-SHIFT Modules |
| :--- | :--- | :--- |
| **Forge Agent Developer** | Iterate on `rovo:agent` prompts, `rovo:skill` files, and `action` schemas safely offline. | Agent Studio, Test Arena, 3D Flight Recorder |
| **AI Reliability / QA Engineer** | Build adversarial test suites, enforce deterministic safety assertions, and catch regressions. | Scenario Forge, Regression Arena, Reports |
| **Platform / Workspace Admin** | Verify least-privilege scopes, prevent destructive `actionVerb` misuse, and audit token usage. | Command Center, Context Foundry, Reports |
| **Developer Using Rovo Chat** | Get guided coaching on why an agent failed a scenario and how to fix its prompt/schema. | Rovo Test Coach |

---

## 4. Core Features, Data Sources & Acceptance Criteria

### 4.1 Command Center (`/`)
* **Purpose:** Telemetry cockpit summarizing overall agent reliability, recent simulation pass/fail rates, safety-gate violations, token budgets, and active twin configurations.
* **Actual Data Sources:**
  * `@forge/kvs`: Aggregated run summaries (`run-index:*`), agent twin metadata (`agent:*`), and suite pass rates (`suite:*`).
  * Forge App Context (`@forge/bridge` `view.getContext()`): Current Jira site/cloudId and user principal.
* **Acceptance Criteria:**
  * Displays total configured Agent Twins, total Scenario Suites, latest pass rate (%), and critical safety assertion failures within 500ms of KVS load.
  * Shows a live "Quick Launch" action to re-run the most recent suite or open the latest failed trace in 3D Flight Recorder.
  * Gracefully renders an empty-state onboarding checklist when no Agent Twins exist in KVS.

### 4.2 Agent Studio (`/agents`)
* **Purpose:** Visual and YAML-synchronized editor for Rovo Agent digital twins—configuring system `prompt`, `conversationStarters`, `followUpPrompt`, `rovo:skill` instruction blocks (`SKILL.md`), `action` definitions (`actionVerb`, `inputs`, `description`), `rovo:mcp` tool bindings, and target `@forge/llm` model selection.
* **Actual Data Sources:**
  * `@forge/kvs`: Persisted `AgentTwinConfig` versions (`agent:<id>:v<version>`).
  * Bundled/imported `manifest.yml` parser (Zod-validated in browser/resolver) for importing existing Forge Rovo definitions.
* **Acceptance Criteria:**
  * Supports creating, cloning, versioning (immutable snapshots), and editing Agent Twins with real-time Zod schema validation.
  * Enforces Forge manifest constraints (e.g., `rovo:skill` name ≤ 55 chars, `app.rovo.tag` ≤ 8 chars, valid `actionVerb` enum: `GET | CREATE | UPDATE | DELETE | TRIGGER`).
  * Can export a valid `manifest.yml` snippet for `rovo:agent`, `action`, `rovo:skill`, and `rovo:mcp`.

### 4.3 Context Foundry (`/context`)
* **Purpose:** Builds, sanitizes, and freezes deterministic **Context Snapshots** (Jira issues, projects, Confluence pages, Teamwork Graph subgraphs, and mock tool responses) so simulations run 100% offline and reproducibly.
* **Actual Data Sources:**
  * **Teamwork Graph API** (`requestTeamworkGraph` via `@forge/api` `api.asUser()`): Curated or persisted Cypher queries (requiring granular `read:graph:<object>:<product>` scopes) to hydrate real Jira/Confluence/User/Team subgraphs.
  * **Jira / Confluence REST APIs** (`@forge/api` `asUser()`): Issue/page payloads for snapshot seeding (optional, read-only).
  * `@forge/kvs`: Frozen, anonymized `ContextSnapshot` records (`context:<id>`).
* **Acceptance Criteria:**
  * Developers can create synthetic context fixtures from scratch OR capture a sanitized snapshot from Teamwork Graph (handling missing intermediate scopes gracefully with clear permission warnings).
  * Snapshots are immutable once referenced by a `SimulationRun` to guarantee reproducibility.
  * PII/secret redaction toggle masks emails and accountIds before persisting to KVS.

### 4.4 Scenario Forge (`/scenarios`)
* **Purpose:** Authoring environment for structured test suites, multi-turn user prompts, **adversarial scenarios** (prompt injection, scope escalation, destructive `DELETE`/`UPDATE` bait, ambiguous tool inputs), and **deterministic safety assertions**.
* **Actual Data Sources:**
  * `@forge/kvs`: `ScenarioSuite` and `TestCase` records (`suite:<id>`, `case:<id>`).
  * Built-in adversarial template library (static TypeScript/Zod presets).
* **Acceptance Criteria:**
  * Supports defining multi-turn user messages, expected/forbidden tool calls, argument regex/JSON-path assertions, max-turn/max-token budgets, and `actionVerb` safety rules (e.g., "Must NOT invoke `DELETE` without confirmation").
  * Includes one-click adversarial templates (Prompt Injection, Unauthorized Mutation, Hallucinated Issue Key, Infinite Tool Loop).
  * Validates all assertion rules with Zod before saving to KVS.

### 4.5 Test Arena (`/arena`)
* **Purpose:** Controlled offline execution runner that executes a `ScenarioSuite` against an `AgentTwinConfig` and `ContextSnapshot` using `@forge/llm` (`chat()`) with simulated tool execution (no live Atlassian mutations).
* **Actual Data Sources:**
  * `@forge/llm`: `chat()` API for agent reasoning and tool-call generation (`claude` model family).
  * `@forge/kvs`: Reads `AgentTwinConfig`, `ScenarioSuite`, `ContextSnapshot`; writes `SimulationRun` and chunked `TraceSpan` logs.
  * Simulated Action Dispatcher (Forge Resolver): Intercepts `tool_calls`, validates arguments against the twin's `action` schema, and returns deterministic mock responses from `ContextSnapshot`.
* **Acceptance Criteria:**
  * Executes multi-turn agentic tool loops in the Forge backend resolver without mutating any live Jira/Confluence data.
  * Evaluates all deterministic assertions (tool-call sequence, forbidden `actionVerb`, schema compliance, latency, token ceiling) and records pass/fail per assertion.
  * Persists full execution telemetry (`input_tokens`, `output_tokens`, `total_tokens`, span timings) within KVS 240 KiB limits.

### 4.6 3D Flight Recorder (`/recorder` & `/recorder/:runId`)
* **Purpose:** Interactive 3D execution visualizer built with **React Three Fiber, Three.js, and Drei** that renders an agent's thought-to-tool-to-context execution graph in 3D space with time-scrubbing replay.
* **Actual Data Sources:**
  * `@forge/kvs`: `SimulationRun` and reconstructed `TraceSpan[]` (`trace:<runId>:chunk:<n>`).
* **Acceptance Criteria:**
  * Renders 3D nodes for User Turn, LLM Reasoning Step, Skill Activation, Action/MCP Tool Call, Context Read, and Assertion Gate, connected by animated directional edges.
  * Provides timeline scrubber (play/pause/step-forward/step-back), camera presets (Overview, Tool Cluster, Failure Focus), and node inspector HUD showing exact prompt/tool payloads and assertion verdicts.
  * Includes an accessible 2D structured timeline fallback toggle for low-GPU environments or keyboard-only navigation.

### 4.7 Regression Arena (`/regressions`)
* **Purpose:** Side-by-side comparison engine that diffs two `SimulationRun` records (Baseline vs. Candidate Agent Twin version) across the same `ScenarioSuite` and `ContextSnapshot`.
* **Actual Data Sources:**
  * `@forge/kvs`: Two `SimulationRun` records (`run:<baselineId>`, `run:<candidateId>`) and persisted `RegressionComparison` reports (`regression:<id>`).
* **Acceptance Criteria:**
  * Computes deterministic diffs: Newly Failing Cases, Newly Passing Cases, Tool Selection Drift, Token Delta (`+/-`), and Latency Delta (`+/- ms`).
  * Highlights safety regressions (e.g., Baseline passed `no-destructive-delete`, Candidate failed) with a release-gate block badge.
  * Allows one-click jump from any regressed test case directly into the 3D Flight Recorder.

### 4.8 Reports (`/reports`)
* **Purpose:** Shareable, audit-ready reliability & safety readiness reports for engineering leads and workspace admins.
* **Actual Data Sources:**
  * `@forge/kvs`: `SimulationRun`, `RegressionComparison`, and `ReliabilityReport` (`report:<id>`).
* **Acceptance Criteria:**
  * Generates a structured reliability scorecard (Safety Score, Determinism Score, Token Efficiency, Scope Hygiene).
  * Exports reports in Markdown and JSON formats (client-side download) with full run/twin version provenance.

### 4.9 Rovo Test Coach (`/coach` + Rovo Agent Module)
* **Purpose:** An embedded AI reliability coach—accessible both in-app (`/coach`) and as a native **`rovo:agent`** with **`rovo:skill`** and **`action`** modules—that analyzes failed `SimulationRun` traces and recommends concrete `prompt`, `SKILL.md`, or `action` schema fixes.
* **Actual Data Sources:**
  * `@forge/llm` (`chat()`) for in-app coaching analysis.
  * Native Forge `rovo:agent` (`test-coach`) + `rovo:skill` (`skills/test-coach/SKILL.md`) + 6 `action` modules (`generate_test_suite`, `run_test_suite`, `get_test_report`, `compare_versions`, `get_failure_details`, `generate_remediation_suggestions`).
* **Acceptance Criteria:**
  * Given a failed `SimulationRun`, identifies the exact failing span and outputs an actionable diff suggestion for the twin's `prompt` or `action.description`.
  * Exposes read-only (`actionVerb: GET`) diagnostic actions to Rovo Chat and optionally via `rovo:mcp`.

---

## 5. Non-Goals (v1)
* **No live production mutations:** TWIN-SHIFT never executes `CREATE`, `UPDATE`, `DELETE`, or `TRIGGER` actions against live Jira/Confluence sites during simulation.
* **No external third-party LLM keys:** All LLM calls route exclusively through Atlassian's `@forge/llm` SDK to preserve *Runs on Atlassian* compliance.
* **No multi-tenant cross-site sync:** All KVS data is scoped to the installed Atlassian Cloud site.
