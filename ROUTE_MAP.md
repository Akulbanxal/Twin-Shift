# ROUTE_MAP.md — TWIN-SHIFT Navigation & Routing Architecture

## 1. Host Integration (`jira:globalPage` + `view.createHistory()`)
TWIN-SHIFT runs inside a Forge Custom UI iframe mounted at `jira:globalPage` (`key: twin-shift-lab`).
To support deep-linking, browser back/forward navigation, and URL synchronization with the Jira host shell, `App.tsx` initializes `view.createHistory()` from `@forge/bridge` before mounting React Router (`<Router navigator={navigator} navigationType={action} location={location}>`).

When running outside Forge (local `vite dev`), `App.tsx` falls back cleanly to `MemoryRouter` or `BrowserRouter` via `mockBridge.ts`.

---

## 2. Complete Route Table

| Route Path | Module | Primary View / Purpose | Query / Route Params |
| :--- | :--- | :--- | :--- |
| `/` | **Command Center** | Reliability telemetry cockpit, pass-rate trend, quick launch, onboarding checklist | `?agentId=<uuid>` |
| `/agents` | **Agent Studio** | List of Agent Twins + split-pane Prompt/Skill/Action/MCP editor | `?selected=<agentId>&tab=prompt\|skills\|actions\|mcp\|yaml` |
| `/agents/new` | **Agent Studio** | Wizard / YAML importer to create a new Agent Twin | — |
| `/context` | **Context Foundry** | Manage frozen Context Snapshots, synthetic fixtures & Teamwork Graph capture | `?snapshotId=<uuid>` |
| `/scenarios` | **Scenario Forge** | Author Scenario Suites, multi-turn prompts, adversarial templates & assertions | `?suiteId=<uuid>&caseId=<uuid>` |
| `/arena` | **Test Arena** | Select Agent Twin + Suite + Context Snapshot; execute simulation & view live verdicts | `?runId=<uuid>` |
| `/recorder` | **3D Flight Recorder** | Run selector + 3D WebGL execution trajectory & 2D accessible span table | — |
| `/recorder/:runId` | **3D Flight Recorder** | Deep-linked 3D replay for a specific `SimulationRun` | `?caseId=<uuid>&spanId=<spanId>&view=3d\|2d` |
| `/regressions` | **Regression Arena** | Side-by-side Baseline vs. Candidate run diffing & release-gate status | `?baseline=<runId>&candidate=<runId>` |
| `/reports` | **Reports** | Reliability scorecards, scope hygiene audit & Markdown/JSON export | `?reportId=<uuid>` |
| `/coach` | **Rovo Test Coach** | In-app AI failure triage & prompt/schema diff recommendations | `?runId=<uuid>` |

---

## 3. Navigation Rail & Cross-Module Deep Links
1. **Command Center -> 3D Flight Recorder:** Clicking any failed run card navigates directly to `/recorder/:runId?view=3d`.
2. **Test Arena -> 3D Flight Recorder:** "Inspect in 3D" button on any completed run routes to `/recorder/:runId`.
3. **Test Arena -> Rovo Test Coach:** "Diagnose Failure" button routes to `/coach?runId=<runId>`.
4. **Regression Arena -> 3D Flight Recorder:** Clicking a regressed test case opens `/recorder/:candidateRunId?caseId=<caseId>`.
