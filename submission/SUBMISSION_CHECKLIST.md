# Codegeist 2026 Submission Checklist — TWIN-SHIFT

## Completed & Verified (Local + Live Jira `development` `v2.9.0`)
- [x] **Product & Architecture Docs:** `PRODUCT.md`, `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `DATA_MODEL.md`, `FORGE_INTEGRATIONS.md`, `ROUTE_MAP.md`, `TESTING_PLAN.md`, `IMPLEMENTATION_PLAN.md`
- [x] **Permanent Design & Engineering Rules:** `GEMINI.md` and `.agents/rules/*.md`
- [x] **TypeScript, Production Build & Tests:** `npm run typecheck`, `npm run build` (`vite build`), and `npm test` (**43/43** — 27 backend + 16 UI) pass with 0 errors
- [x] **Authenticate, Register, Lint, Deploy & Install:** Registered App ID `ari:cloud:ecosystem::app/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806`, `forge lint` passed (`No issues found.`), deployed `v2.9.0` to `development` (`Runs on Atlassian` eligible, `0` external egress), installed & `Up-to-date` on `https://one-atlas-h4h2q.atlassian.net`
- [x] **Live Jira Global Page, 3D Observatory & 3D Flight Recorder:** Verified live at 1280×800, 1440×900, and 1920×1080 with zero CSP `worker-src` violations and zero TWIN-SHIFT console errors
- [x] **Live `@forge/kvs` CRUD Persistence:** Verified Create → Reload → Update → Reload → Delete → Reload round-trip inside Jira
- [x] **Live Rovo `Test Coach` (All 6/6 Actions):** Verified `get_test_report`, `get_failure_details`, `generate_test_suite`, `generate_remediation_suggestions`, `compare_versions`, and `run_test_suite` (`deterministic_fixture` mode, KVS persistence confirmed after reload)
- [x] **Admin `rovo:mcp` Enablement & Endpoint Verification:** `Expose tools to MCP-compatible apps: Enabled` in Atlassian Admin; `https://mcp.atlassian.com/forge/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806` OAuth 2.1 metadata verified
- [x] **Submission Copy, Video Script & Backup Dataset:** `submission/DEVPOST_SUBMISSION.md`, `submission/DEMO_VIDEO_SCRIPT.md`, `submission/backup-demo-dataset.json`, `submission/FINAL_RELEASE_REPORT.md`

## Remaining Human-Only Actions Before Submitting on Devpost
- [ ] **Optional — External MCP OAuth 2.1 Client Test:** Connect an MCP client (e.g., `npx -y mcp-remote https://mcp.atlassian.com/forge/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806`), complete browser OAuth 2.1 consent, and run all 5 `twinshift_*` tools if claiming live external MCP client execution
- [ ] **Optional — Paid `@forge/llm` Live Check:** Review usage/billing in Developer Console before enabling live LLM calls
- [ ] **Verify Independent Installation Link:** Confirm install URL with an independent tester account
- [ ] **Capture Final 7 Submission Screenshots:** Command Center + 3D Observatory, Agent Studio, Scenario Forge, Test Arena, 3D Flight Recorder, Regression Arena, Context Foundry / Test Coach
- [ ] **Record & Upload Demo Video:** Record `< 5:00` video following `submission/DEMO_VIDEO_SCRIPT.md` and set YouTube visibility to **Public**
- [ ] **Submit on Devpost:** Paste `submission/DEVPOST_SUBMISSION.md`, attach screenshots, video URL, and installation link
