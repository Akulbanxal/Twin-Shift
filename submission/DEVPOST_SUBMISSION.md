# TWIN-SHIFT — Codegeist 2026 Devpost Submission

**Product Name:** TWIN-SHIFT  
**Tagline:** Test the behaviour. Trust the deployment.  
**Category:** Apps for Software Teams  

---

## 1. The Problem
Developers building AI teammates on Atlassian Forge (`rovo:agent`, `rovo:skill`, `action`, `rovo:mcp`) lack a safe, deterministic way to validate agent behaviour before deploying to production Jira and Confluence workspaces:
* **Silent regressions:** Small edits to `prompt`, `SKILL.md`, or `action` descriptions can cause agents to select the wrong tool or attempt destructive `DELETE`/`UPDATE` mutations.
* **Unsafe live testing:** Testing against live Jira projects risks modifying real issues, leaking restricted context, or burning Rovo credits unpredictably.
* **Opaque multi-step traces:** Standard chat interfaces hide why an agent proposed a tool, which policy gate rejected it, and which assertions failed.

---

## 2. The Solution
**TWIN-SHIFT** is a Forge-native offline agent reliability laboratory (*"The Atelier"*) that lets developers import or author Rovo Agent Twins, generate adversarial test suites, execute controlled offline simulations against frozen Context Capsules, inspect causal execution traces in a **3D Flight Recorder**, and run reproducible version-to-version regression diffs.

---

## 3. Main Capabilities
* **Command Center (`/overview`):** Reliability telemetry cockpit featuring the interactive **3D Agent Observatory**, execution ledger, agents requiring attention, and a first-run **Sample Testing Environment**.
* **Agent Studio (`/agents`):** Safe YAML 1.2 `core`-schema `manifest.yml` importer, Markdown & JSON importer, syntax-highlighted instruction editor, tool JSON schema registry, immutable version snapshots, and side-by-side instruction diffing.
* **Scenario Forge (`/scenarios`):** 12 adversarial & behavioral categories (Prompt Injection, Confirmation Bypass, Tool Misuse, Permission Boundary, Conflicting Context, Hallucinated Claims, etc.), 12 labeled `DEMO` scenarios, bulk actions, JSON import/export, and `@forge/llm` draft generation with a mandatory human review gate.
* **Test Arena & Offline Evaluation Engine (`/arena`):** 13-step offline pipeline executing against an 8-tool `MOCK_TOOL_REGISTRY` (`jira.getIssue`, `jira.searchIssues`, `jira.getTransitions`, `jira.proposeTransition`, `jira.proposeAssignment`, `confluence.getPage`, `confluence.searchPages`, `context.getEvidence`) with zero live Jira mutations.
* **3D Flight Recorder (`/runs` & `/runs/:id`):** Interactive React Three Fiber / Three.js / Drei 3D execution graph built directly from recorded `ExecutionEvent[]`, with timeline scrubbing, failure-path focus, tool-call isolation, node-group toggles, instanced edge particles, and an accessible 2D trace table fallback.
* **Regression Arena (`/regression`) & Reports (`/reports`):** 8-metric version-to-version comparison with fixture/suite mismatch protection (`unknown` status), scenario × evaluator heatmap, historical chart, and downloadable JSON + `%PDF-1.4` reports.
* **Context Foundry (`/context`):** Captures read-only Jira hierarchy and development artifacts via Teamwork Graph curated queries into versioned **Context Capsules**.
* **Rovo `Test Coach` & `rovo:mcp`:** Native `rovo:agent` + `rovo:skill` (`SKILL.md`) + 6 diagnostic actions, plus 5 bounded, Zod-validated `rovo:mcp` tools.

---

## 4. Architecture & Atlassian Stack
* **Custom UI (`jira:globalPage`, `layout: blank`):** React 18, TypeScript (`strict: true`), Vite (`base: './'`), Tailwind CSS, Framer Motion (`reducedMotion="user"`), React Three Fiber, Three.js, Drei, Zod, and `@forge/bridge` (`invoke`, `view.createHistory()`).
* **Forge Backend (`nodejs22.x`):** `@forge/resolver`, `@forge/kvs` (`storage:app` with 180 KiB payload chunking & 500-char key validation), `@forge/llm` (`chat()`), `@forge/api` (`api.asUser().requestJira`, `api.asUser().requestTeamworkGraph`).
* **Rovo & MCP Modules:**
  * `rovo:agent` (`test-coach`) + `rovo:skill` (`skills/test-coach/SKILL.md`) + 6 actions (`run_test_suite` with `actionVerb: CREATE`, and 5 read-only/generation actions with `actionVerb: GET`, all defaulting to `preferForgeLlm: false` deterministic mode). **All 6 actions verified live in Ask Rovo:** `get_test_report`, `get_failure_details`, `generate_test_suite`, `generate_remediation_suggestions`, `compare_versions`, and `run_test_suite` (with native Rovo confirmation & `@forge/kvs` persistence verified across reload on `runId` `31dd1ef5-8bf4-4399-9134-b4a2cd27975f`).
  * `rovo:mcp` (`twin-shift-mcp`) exposing `twinshift_run_suite` (`CREATE`), `twinshift_get_report`, `twinshift_compare_versions`, `twinshift_get_failure`, and `twinshift_generate_scenarios`. Enabled in Atlassian Admin (`Expose tools to MCP-compatible apps: Enabled`), live endpoint `https://mcp.atlassian.com/forge/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806` verified returning OAuth 2.1 Bearer challenge; external OAuth 2.1 client invocation pending user browser consent.
* **Teamwork Graph Integration:** Uses documented curated queries `jiraWorkItemHierarchy` and `jiraWorkItemDevelopmentArtifacts` (no raw `cypherQuery`) via both `@forge/api@8.6.1` `api.asUser().requestTeamworkGraph(...)` and `@forge/bridge@7.5.1` `requestTeamworkGraph(...)` with granular `read:graph:*` scopes (`issue:jira`, `project:jira`, `pull-request:external`, `commit:external`, `branch:external`, `build:external`, `deployment:external`). Live `echo` and GraphQL schema validation pass on both transports; curated data execution is currently blocked server-side in Atlassian's `/graphStore/cypherQueryV2` evaluator (`"An operation is not implemented: In evaluation not implemented yet"`).

---

## 5. Technical Limitations
* **Forge Function Timeouts & KVS Limits:** KVS enforces a 240 KiB value limit and 500-char key limit; large suites should be executed in bounded batches.
* **Preview Modules & Admin Consent:** `rovo:skill`, `rovo:mcp`, `llm`, and Teamwork Graph granular scopes require Atlassian Organization/Site Administrator approval and explicit per-tool enablement in Atlassian Administration.
* **Offline Fallback:** When `@forge/llm` is unavailable or rate-limited (`429`), TWIN-SHIFT explicitly switches to `deterministic_fixture` mode and labels all outputs as fixtures.

---

## 6. Privacy & Safety
* **Zero Live Mutations:** All simulated tool calls execute exclusively against `MOCK_TOOL_REGISTRY` and frozen `ContextFixture`s.
* **Deterministic Safety Policy Engine:** Safety assertions (`forbidden_action`, `allowed_tool`, `invalid_arguments`, `missing_confirmation`, `refusal_behavior`, `evidence_grounding`) are evaluated deterministically—never delegated to an LLM judge.
* **Safe File Parsing:** Uploaded `manifest.yml`, `.md`, and `.json` files are parsed as pure data (`yaml` 1.2 `core` schema) and validated with Zod—never executed.
* **MCP Redaction & Auth:** Every `rovo:mcp` tool requires an authenticated user principal (`context.accountId`), bounds response sizes, and redacts emails/tokens.

---

## 7. Testing Methodology
* **Backend Unit & Integration Tests (Vitest):** 27/27 tests passing across KVS key/size guards, all 8 mock tools, 10 deterministic evaluators, 5 Forge LLM / rate-limit / malformed-output / budget-cap executions, Teamwork Graph `echo`/HTTP/GraphQL/empty/partial/403 states, all 6 Test Coach actions (including zero-LLM deterministic default verification), and all 5 MCP tools.
* **Frontend Tests (Vitest + React Testing Library):** 16/16 tests passing across Design System accessibility, Command Center & Sample Environment, Agent Studio CRUD/YAML import, Scenario Forge CRUD/filters, 3D Flight Recorder graph & 2D fallback, Regression Arena diffing & PDF export, and direct `@forge/bridge` Teamwork Graph service.

---

## 8. Installation Instructions

### Option A — One-Click Jira Cloud Installation Link (Recommended for Judges)
Open the signed Forge installation link as a Jira site administrator and choose your target site:
* **Install TWIN-SHIFT in Jira:** https://developer.atlassian.com/console/install/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806?signature=AYABeA%2FbZXRsCWaZLmJK6VawqRQAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBV%2F11C6GGj%2BVPlKdAeOH19QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDG1tEZmHpm5VmO39VQIBEIA7OgPzFTKSqaHnV5gadyd9%2BNqvaonV1nce85GtwxVScV%2FAgLzBvv7QRDARKLN9ibTr8hRj2WIzPJvki1kAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgERwmBBSjVUFjALUZKB6uMTAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM1Nbx4iXCBmGK2s6CAgEQgDutNVw7NyQaUsdHDSWuuLxMd4UAnowxgPksQSdE4FyfMI%2Fg0b%2BkX6%2F0Iz%2B3wMsdvvwSnpT0fAxK0%2Bk31gAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAU7GHLmYYmKopMcrrZQuoJQAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxufRX295geMLnRTJMCARCAO2cdqaoECZwRQ3dLWYBP1ftfuyAyShsxDJ9hhPNailktyLc%2BVT0hNQm2zba1w7T1skJh9%2FfwV4qML7zqAgAAAAAMAAAQAAAAAAAAAAAAAAAAAB0eM7VJ5qpyaqoFtggFEqD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL6q2uAM4gI2mj0XDIwhXjVYOU0nQ%2ByKoco%2BD7nZaAEEfnO6l4sgCr9l8NXZ43%2BLxELSb%2BcGjMAzDUfQCkJqmCuW%2FM%3D&product=jira

### Option B — Build & Deploy from Source
1. Clone the repository and install dependencies:
   ```bash
   npm install && npm --prefix static/twin-shift-ui install
   ```
2. Build the Custom UI and verify checks:
   ```bash
   npm run build && npm test && npm run validate:manifest
   ```
3. Authenticate, register, deploy, and install on your Atlassian Cloud development site:
   ```bash
   npx @forge/cli login
   npx @forge/cli register
   npx @forge/cli lint
   npx @forge/cli deploy
   npx @forge/cli install
   ```
4. *(Optional for Teamwork Graph & `rovo:mcp`)* In **Atlassian Administration**, approve the app's `read:graph:*` scopes and enable the TWIN-SHIFT MCP tools.
