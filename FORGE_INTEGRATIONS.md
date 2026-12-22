# FORGE_INTEGRATIONS.md — Verified Atlassian Forge Modules, APIs & Permissions

> Matches the live implemented [manifest.yml](file:///Users/akul/Desktop/Twin%20shift/manifest.yml) and verified official Atlassian Forge documentation (`developer.atlassian.com`).

---

## 1. Implemented Manifest Summary (`manifest.yml`)

* **App Runtime:** `nodejs22.x` (`app.rovo.tag: twinshft`, description ≤ 100 chars, keywords: `rovo-testing`, `reliability`, `simulation`).
* **UI Module:** `jira:globalPage` (`key: twin-shift-lab`, `resource: main`, `layout: blank`, `resolver.function: main-resolver`) pointing to `static/twin-shift-ui/dist`.
* **Functions:**
  * `main-resolver` → `index.handler` (Custom UI `@forge/resolver`)
  * `coach-action-handler` → `index.coachHandler` (Rovo `Test Coach` actions)
  * `mcp-action-handler` → `index.mcpHandler` (`rovo:mcp` tool actions)
* **LLM Module:** `twin-shift-llm` (`model: [claude]`).
* **Rovo Agent:** `test-coach` (*Test Coach*) wired to `test-coach-skill` (`skills/test-coach/SKILL.md`) and 6 actions:
  * `generate_test_suite` (`GET`)
  * `run_test_suite` (`CREATE` — persists `ExecutionRun` + `EvaluationReport` to `@forge/kvs`)
  * `get_test_report` (`GET`)
  * `compare_versions` (`GET`)
  * `get_failure_details` (`GET`)
  * `generate_remediation_suggestions` (`GET`)
* **Rovo MCP (`rovo:mcp`):** `twin-shift-mcp` (`name: TWIN-SHIFT MCP`, max 1 per app) exposing 5 bounded, principal-authorized tools:
  * `twinshift_run_suite` (`CREATE` — persists run & report to `@forge/kvs`, returns bounded summary)
  * `twinshift_get_report` (`GET`)
  * `twinshift_compare_versions` (`GET`)
  * `twinshift_get_failure` (`GET`)
  * `twinshift_generate_scenarios` (`GET`)
* **Permissions & Scopes:**
  * `storage:app`
  * `read:jira-work`
  * `read:graph:issue:jira`
  * `read:graph:project:jira`
  * `read:graph:pull-request:external`
  * `read:graph:commit:external`
  * `read:graph:branch:external`
  * `read:graph:build:external`
  * `read:graph:deployment:external`
* **Custom UI CSP (`permissions.content`):** `styles: ["unsafe-inline"]`, `scripts: ["unsafe-inline"]`.

---

## 2. Integration Details & Platform Caveats

### 2.1 `@forge/llm` SDK (`1.1.2`)
* **Exports:** `chat()`, `stream()`, `list()`, `ForgeLlmError`, `PromptValidationError`.
* **Deployment Caveat:** Adding the `llm` module triggers a **major version upgrade** requiring administrator approval upon installation/update.

### 2.2 `@forge/kvs`
* **Required Scope:** `storage:app`
* **Limits:** Key ≤ 500 chars; Value ≤ 240 KiB raw size (guarded at 180 KiB in `src/storage/kvsClient.ts`).

### 2.3 Teamwork Graph API (`requestTeamworkGraph`)
* Uses curated GraphQL queries (`jiraWorkItemHierarchy`, `jiraWorkItemDevelopmentArtifacts`) as the authenticated user (`api.asUser().requestTeamworkGraph`). No raw `cypherQuery`.
* Granular `read:graph:*` scopes require **Organization Admin consent**. Missing intermediate scopes omit data silently; `teamworkGraphService.ts` classifies `accessStatus` as `complete`, `partial`, `permission_denied`, or `empty_or_unlinked`.

### 2.4 Rovo Skill, Actions & `rovo:mcp` Administrator Activation
* **`rovo:skill` (Preview):** `name` must be ≤ 55 characters (`TWIN-SHIFT Test Coach Diagnostics` = 35 chars).
* **`rovo:mcp` (Preview):** Maximum 1 `rovo:mcp` module per app. Exposed at `https://mcp.atlassian.com/forge/<appId>`.
* **Administrator Activation:** After `forge deploy` and `forge install`, an Atlassian Site/Org Administrator must open **Atlassian Administration → Apps → Connected Apps / MCP Settings** and enable each TWIN-SHIFT MCP tool before external MCP clients can discover or invoke them.
* **Authorization & Privacy:** Every MCP invocation requires `context.accountId`, validates inputs with Zod, bounds output arrays/strings, and redacts emails/tokens.
