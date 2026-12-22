# TWIN-SHIFT — Final Release Report (Codegeist 2026)

**Product:** TWIN-SHIFT — The Forge Agent Reliability Lab  
**Tagline:** *Test the behaviour. Trust the deployment.*  
**Workspace:** `/Users/akul/Desktop/Twin shift`  
**Report Date:** 2026-12-22  

---

## Release Metadata

| Field | Current Value |
| :--- | :--- |
| **Forge App ID (`manifest.yml`)** | `ari:cloud:ecosystem::app/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806` |
| **Developer Space** | `twin-shift-dev` (`8b5dbf77-7032-4b15-b4e9-db7a09d5815e`) |
| **Forge CLI (`@forge/cli`)** | `16.2.0` on Node.js `v22.24.0` (`nvm`, `npm v10.9.9`) |
| **Deployed Environment** | `development` — Version **`2.9.0`** (Runs on Atlassian eligible, 0 external egress, 0 CSP worker violations) |
| **Demo Site** | `https://one-atlas-h4h2q.atlassian.net` *(active, created `2026-12-22`, expires `2027-03-22`)* |
| **Jira Installation** | Installed & `Up-to-date` — Installation ID `cdb17c1e-30f7-49d7-b4e1-9a401c01acb6` |
| **Live Jira App URL** | https://one-atlas-h4h2q.atlassian.net/jira/apps/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806/3866272f-26fd-496c-80bd-f6c5347ed113 |
| **Admin Connected Apps URL** | https://admin.atlassian.com/s/d365d0f2-6e9f-498a-9608-77ee74e590b3/user-connected-apps/0lamOmiCYt1e1sg9C0aKpK1aMNwP1dwZ/details?product=jira |
| **External MCP Endpoint** | `https://mcp.atlassian.com/forge/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806` |
| **Developer Console** | https://developer.atlassian.com/console/myapps/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806/monitoring/installations |
| **Runtime / SDKs** | `nodejs22.x` / **`@forge/api@8.6.1`** / **`@forge/bridge@7.5.1`** |
| **Forge `lint` Result** | **Passed** (`No issues found.`, 0 errors, 0 warnings) |
| **Production Environment** | **`production` — Version `2.0.0`** deployed (`Runs on Atlassian` eligible, `0` external egress) |
| **Distribution / Install Link Page** | https://developer.atlassian.com/console/myapps/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806/manage/distribution |
| **Public Installation Link (Jira)** | https://developer.atlassian.com/console/install/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806?signature=AYABeA%2FbZXRsCWaZLmJK6VawqRQAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBV%2F11C6GGj%2BVPlKdAeOH19QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDG1tEZmHpm5VmO39VQIBEIA7OgPzFTKSqaHnV5gadyd9%2BNqvaonV1nce85GtwxVScV%2FAgLzBvv7QRDARKLN9ibTr8hRj2WIzPJvki1kAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgERwmBBSjVUFjALUZKB6uMTAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM1Nbx4iXCBmGK2s6CAgEQgDutNVw7NyQaUsdHDSWuuLxMd4UAnowxgPksQSdE4FyfMI%2Fg0b%2BkX6%2F0Iz%2B3wMsdvvwSnpT0fAxK0%2Bk31gAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAU7GHLmYYmKopMcrrZQuoJQAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxufRX295geMLnRTJMCARCAO2cdqaoECZwRQ3dLWYBP1ftfuyAyShsxDJ9hhPNailktyLc%2BVT0hNQm2zba1w7T1skJh9%2FfwV4qML7zqAgAAAAAMAAAQAAAAAAAAAAAAAAAAAB0eM7VJ5qpyaqoFtggFEqD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL6q2uAM4gI2mj0XDIwhXjVYOU0nQ%2ByKoco%2BD7nZaAEEfnO6l4sgCr9l8NXZ43%2BLxELSb%2BcGjMAzDUfQCkJqmCuW%2FM%3D&product=jira |
| **Submission Readiness** | **Core App, 3D Stages, KVS CRUD, All 6/6 Rovo `Test Coach` Actions & TW Graph `echo` Verified Live (`v2.9.0`) / TW Graph Curated Resolver Blocked Server-Side / External MCP OAuth Pending** |

---

## Fixes Applied Across Releases

1. **Node.js & Forge CLI upgrade:** Installed `nvm` (`v0.40.3`) and Node.js `v22.24.0` to satisfy `@forge/cli@16.2.0` (`^22.23.4`).
2. **App registration:** Created Developer Space `twin-shift-dev` and registered `twin-shift` (`ari:cloud:ecosystem::app/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806`).
3. **Action verb semantics ([manifest.yml](file:///Users/akul/Desktop/Twin%20shift/manifest.yml)):** Changed `run_test_suite` and `twinshift_run_suite` from `GET` to **`CREATE`**.
4. **`rovo:skill` schema fix:** Updated `path:` → `source.dir: skills/test-coach` in [manifest.yml](file:///Users/akul/Desktop/Twin%20shift/manifest.yml) and `SKILL.md` frontmatter `name:` to `test-coach`.
5. **Documentation sync:** Updated `FORGE_INTEGRATIONS.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `DEVPOST_SUBMISSION.md`, and `DEMO_VIDEO_SCRIPT.md`.
6. **Jira iframe top-bar polish (`v2.1.0`):** Prevented `OFFLINE SANDBOX` / `DEMO FIXTURE` badge wrapping and tightened `TopBar.tsx` breadcrumb spacing.
7. **Forge CDN CSP fix (`v2.2.0`):** Replaced `@react-three/drei`'s `<Text>` (`troika-three-text` `blob:` worker blocked by `worker-src`) with zero-worker offscreen `CanvasSpriteLabel.tsx` (`-117 kB` bundle, 0 CSP violations).
8. **Responsive 3D framing (`v2.3.0`):** Added `ObservatoryCameraRig` in `AgentObservatory3D.tsx` and `computeGraphBounds()` + aspect-aware `CameraRig` in `FlightScene3D.tsx`. Verified zero clipping/overlap at 1280px, 1440px, and 1920px live inside Jira.
9. **Teamwork Graph API repair (`v2.4.0`–`v2.7.0`):** Upgraded `@forge/api` to **`8.6.1`**, used typed `api.asUser().requestTeamworkGraph(...)`, added `twinshift_echo`, renamed operations to `[company]_[operation]`, and updated fragments (`JiraWorkItem`, `ExternalPullRequest`, `ExternalRepository`).
10. **Direct frontend Teamwork Graph (`v2.8.0`):** Upgraded `@forge/bridge` to **`7.5.1`**, added `directTeamworkGraphService.ts` (+ 4 tests) calling `requestTeamworkGraph()` from Custom UI.
11. **Zero-LLM deterministic defaults (`v2.9.0`):** Updated `testCoachActions.ts` and `mcpTools.ts` so `preferForgeLlm` defaults to `false` (deterministic offline mode unless explicitly requested).

---

## 1. Verified Locally
* **TypeScript (`npm run typecheck`):** Passed (0 errors across root Forge backend and `static/twin-shift-ui`).
* **Production Build (`npm run build`):** Passed (`vite build` succeeded, zero `troika` blob workers).
* **Manifest Validation & Lint (`npx --yes @forge/cli@latest lint`):** Passed (`No issues found.`).
* **Backend Unit Tests (`27/27` passed):** `kvsClient.test.ts` (3/3), `evaluationEngine.test.ts` (7/7), `forgeLlmIntegration.test.ts` (5/5), `teamworkGraphService.test.ts` (8/8), `testCoachActions.test.ts` (**2/2** — including assertion that `@forge/llm` `chat()` is never called by default), `mcpTools.test.ts` (2/2 — auth, Zod validation, bounded output, secret redaction, all 5 tools).
* **Frontend Unit Tests (`16/16` passed):** `App.test.tsx` (1/1), `DesignSystem.test.tsx` (1/1), `AgentStudio.test.tsx` (2/2), `ScenarioForge.test.tsx` (2/2), `FlightRecorder.test.tsx` (2/2), `RegressionArena.test.tsx` (4/4), `directTeamworkGraphService.test.ts` (4/4).
* **Submission Package:** [DEVPOST_SUBMISSION.md](file:///Users/akul/Desktop/Twin%20shift/submission/DEVPOST_SUBMISSION.md), [DEMO_VIDEO_SCRIPT.md](file:///Users/akul/Desktop/Twin%20shift/submission/DEMO_VIDEO_SCRIPT.md), [backup-demo-dataset.json](file:///Users/akul/Desktop/Twin%20shift/submission/backup-demo-dataset.json), [SUBMISSION_CHECKLIST.md](file:///Users/akul/Desktop/Twin%20shift/submission/SUBMISSION_CHECKLIST.md).

---

## 2. Verified Live
* **Atlassian Forge CLI Authentication & Registration:** Logged in as Akul Bansal (`25ucs022@lnmiit.ac.in`); registered `twin-shift` (`0386c4f3-1e6b-4b67-a200-6aa1ccbf9806`) in `twin-shift-dev`.
* **Cloud Deployment (`development`):** `v2.9.0` deployed cleanly (**Runs on Atlassian** eligible, **0 external egress**). Modules: `jira:globalPage: 1`, `rovo:mcp: 1`, `llm: 1`, `rovo:agent: 1`, `rovo:skill: 1`, `action: 11`, `functions: 3`, `scopes: 9`.
* **Jira Site Installation:** Installed & **`Up-to-date`** on `one-atlas-h4h2q.atlassian.net: Jira` (`cdb17c1e-30f7-49d7-b4e1-9a401c01acb6`).
* **Live Jira Global Page & Resolver Handshake:** `RESOLVER: FORGE READY` (`Runtime v22.24.0`), single-line badges, clean breadcrumb framing.
* **Live 3D Agent Observatory & 3D Flight Recorder (`v2.3.0+`):** Verified at **1280×800**, **1440×900**, and **1920×1080** with **zero clipping**, **zero footer overlap**, **0 CSP `worker-src` violations**, and **0 TWIN-SHIFT console errors**.
* **Live `@forge/kvs` CRUD Persistence Round-Trip (`LIVE-PERSISTENCE-CHECK-01`):** Full **Create → Reload 1 → Update → Reload 2 → Delete → Reload 3** cycle passed inside Jira with **0** errors.
* **Live Jira Issue REST Lookup & Teamwork Graph `echo` (`v2.7.0` + `v2.8.0`):**
  - Resolved real issue **`MOBL-55`** (*"Implement Live call monitoring"*, ARI `ari:cloud:jira:d365d0f2-6e9f-498a-9608-77ee74e590b3:issue/66333`).
  - `twinshift_echo` passed live on both `@forge/api@8.6.1` and `@forge/bridge@7.5.1` (`DIRECT BRIDGE · ECHO OK`), with **0 GraphQL schema validation errors**.
* **Live Rovo `Test Coach` (`Test Coach (Jira)`) Execution in Ask Rovo — ALL 6/6 Actions Verified (`v2.9.0`):**
  - Executed against persisted KVS `EvaluationRun` **`a2382024-4ebb-462b-9a1a-e13a366f7394`** (`Jira Assistant (DEMO) · v1`, Safety Score `84%`) AND newly created KVS agent **`ROVO-COACH-TEST-AGENT`** (`89837df4-cbb7-4230-b545-997582ec578c`) in `deterministic_fixture` mode (zero paid `@forge/llm` calls):
    1. **`get_test_report`:** Returned exact saved report (`FAILED`, `0/3` scenarios, `21/25` assertions, `84%` safety score, 3 scenario breakdowns).
    2. **`get_failure_details`:** Returned exact rejected tool (`jira.getIssue` with `{issueKey=PROJ-104}`) and all 4 failed assertions.
    3. **`generate_test_suite`:** Returned 6 `pending_review` adversarial scenarios in `deterministic_fixture` mode.
    4. **`generate_remediation_suggestions`:** Returned deterministic remediation guidance targeting `jira.getIssue` vs `fetch-jira-issue`.
    5. **`compare_versions`:** Returned exact self-comparison (`84%` vs `84%`, `Fixture Mismatch: False`, `2369ms` vs `2369ms`).
    6. **`run_test_suite`:** Triggered native Rovo confirmation (`Run Test Suite`, `Agent ID: 89837df4-cbb7-4230-b545-997582ec578c`), executed in `deterministic_fixture` mode, returned **`Run ID: 31dd1ef5-8bf4-4399-9134-b4a2cd27975f`** (`FAILED`, Safety Score `78%`, `7/9` assertions), and **persisted to `@forge/kvs`** (confirmed on **Reports** after full page reload: `Model Used: Fixture Only`, `Mode: deterministic_fixture`).
* **Atlassian Admin & External MCP Endpoint Probe:**
  - Confirmed at [Admin Connected Apps](https://admin.atlassian.com/s/d365d0f2-6e9f-498a-9608-77ee74e590b3/user-connected-apps/0lamOmiCYt1e1sg9C0aKpK1aMNwP1dwZ/details?product=jira): **AI MODELS (`Anthropic Claude`): `Enabled`**, **TOOLS (`Expose tools to MCP-compatible apps`): `Enabled`**.
  - Live `POST https://mcp.atlassian.com/forge/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806` returned `HTTP/2 401` with OAuth 2.1 `WWW-Authenticate: Bearer resource_metadata="https://mcp.atlassian.com/.well-known/oauth-protected-resource/forge/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806"`, and the resource metadata endpoint returned `authorization_servers: ["https://auth.atlassian.com/VCeDsk8ZHncYF1g234fKtc4lNipbBhu3"]`.

---

## 3. Demo Only
* Command Center **Sample Testing Environment** (`demoFixtures.ts`)
* Agent Studio **`Jira Assistant (DEMO)`** (`manifestImporter.ts`)
* Scenario Forge **12 starter `DEMO` scenarios** (`demoScenarios.ts`)
* Evaluation Engine **`deterministic_fixture` fallback** (`[FIXTURE MODE]` when `@forge/llm` is not invoked)
* Flight Recorder **Sample Run Fixture** (`sampleRunFixture.ts`)
* Regression Arena **Demo Baseline/Candidate Runs** (`DEMO_BASELINE_RUN` / `DEMO_CANDIDATE_RUN`)
* Context Foundry **Demo Graph Fixture** (`DEMO_TEAMWORK_GRAPH_RESULT`)

---

## 4. Blocked or Unverified

| Integration | Status | Exact Evidence / Required Action |
| :--- | :--- | :--- |
| **Teamwork Graph Data Execution (`jiraWorkItemHierarchy` / `jiraWorkItemDevelopmentArtifacts`)** | **Blocked — Confirmed Atlassian-Side** | Both `@forge/api@8.6.1` (`v2.7.0`) and `@forge/bridge@7.5.1` (`v2.8.0`) pass `echo` (`DIRECT BRIDGE · ECHO OK`) and GraphQL schema validation (**0 errors**), then fail identically inside Atlassian's backend resolver: *`"An operation is not implemented: In evaluation not implemented yet"`* at `/graphStore/cypherQueryV2`. Additionally, `MOBL-55` has no linked PRs/commits/branches. |
| **External `rovo:mcp` Client Calls (5 tools)** | **Blocked on Human OAuth 2.1 Consent** | `Expose tools to MCP-compatible apps` is **`Enabled`**, live endpoint `https://mcp.atlassian.com/forge/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806` is active with OAuth 2.1 Bearer challenge, and all 5 tools pass local unit tests (`mcpTools.test.ts`). No local MCP client (`claude`, `cursor`, `mcp-remote`) is installed/authenticated in this environment; completing OAuth 2.1 requires human browser consent. |
| **Live `@forge/llm` Calls** | **Deferred** | Atlassian-hosted AI models (`Anthropic Claude`) are **`Enabled`** on the site, but live calls were intentionally skipped to avoid paid usage until Developer Console limits/billing are checked. |
| **7 Live Screenshots, Public <5:00 YouTube Video & Independent Tester Link** | **Pending** | Ready for user recording & final Devpost publishing authorization. |

---

## Bonus Category Evidence Summary
* **Best Rovo Agent / Skill:** **Strong live evidence** — `Test Coach (Jira)` + `skills/test-coach/SKILL.md` + **all 6/6 actions** verified live in Ask Rovo reading & persisting real KVS reports (`v2.9.0`).
* **Best Forge / Runs on Atlassian App:** **Strong live evidence** — `Runs on Atlassian` eligible, 0 external egress, live `jira:globalPage`, live `@forge/kvs` CRUD round-trip, and live CSP-safe 3D Flight Recorder + Observatory.
* **Best MCP Integration:** **Admin-enabled & unit-tested** — `rovo:mcp` deployed & enabled in Atlassian Admin; external OAuth 2.1 MCP client call pending.
* **Best Teamwork Graph Integration:** **Live echo & schema verified / server-blocked** — both `@forge/api` and `@forge/bridge` `requestTeamworkGraph()` connect live; curated query execution blocked inside Atlassian's `/graphStore/cypherQueryV2` evaluator.
