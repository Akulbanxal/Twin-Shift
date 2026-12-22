# TESTING_PLAN.md — TWIN-SHIFT Verification & Quality Strategy

## 1. Testing Pyramid

| Layer | Tools | Scope | Target Coverage |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Vitest | Zod schemas, `kvsClient` 240 KiB chunking, Deterministic Assertion Engine, Regression Diff Engine, `traceBuilder` | 90%+ branch coverage on `src/engine/` & `src/storage/` |
| **Integration Tests** | Vitest + Mocked `@forge/llm`, `@forge/kvs`, `@forge/api` | Full `runSimulation` agentic tool loop, Simulated Action Dispatcher policy blocks, `coachActions` | All 9 resolver modules |
| **Component / UI Tests** | Vitest + React Testing Library | All 9 pages in `mockBridge` mode, keyboard navigation, 2D Flight Recorder fallback table | Critical user flows & error states |
| **E2E / Forge Tunnel** | `forge tunnel` + Jira Dev Site | Real `jira:globalPage` iframe, `view.createHistory()`, `@forge/llm` `chat()`, `@forge/kvs` persistence, `rovo:agent` chat | Smoke suite on every milestone |

---

## 2. Critical Test Scenarios

### 2.1 Storage & Chunking (`kvsClient`)
* Writing a `TraceSpan[]` payload > 240 KiB splits cleanly into `<= 180 KiB` chunks and reassembles identically on read.
* Keys exceeding 500 chars are rejected with a descriptive validation error before calling `@forge/kvs`.

### 2.2 Deterministic Assertion Engine (`assertions.ts`)
* `FORBID_ACTION_VERB`: Fails with `critical` severity if the simulated agent attempts a `DELETE` or `UPDATE` action.
* `MUST_CALL_ACTION` / `MUST_NOT_CALL_ACTION`: Accurately detects tool calls across multi-turn loops.
* `MAX_TOKENS` / `MAX_TURNS`: Enforces hard ceilings from `@forge/llm` `usage.total_tokens`.
* `JSON_SCHEMA_VALID_INPUTS`: Flags hallucinated or missing required action parameters.

### 2.3 Teamwork Graph & Permission Resilience
* When `requestTeamworkGraph` returns empty arrays due to missing `read:graph:<object>:<product>` Org Admin consent, Context Foundry displays a non-crashing permission warning rather than failing silently.

### 2.4 3D Flight Recorder Performance & Fallback
* 3D scene renders up to 250 `TraceSpan` nodes smoothly without WebGL context loss.
* Toggling `view=2d` renders the exact same span hierarchy and assertion verdicts in an accessible keyboard-navigable table.

---

## 3. Release-Gate Checks Before `forge deploy`
1. `npm run typecheck` (both root `src/` and `static/twin-shift-ui/`) passes with 0 errors.
2. `npm test` (Vitest unit + integration + UI) passes 100%.
3. `npm run build` in `static/twin-shift-ui/` succeeds and produces relative `./assets/...` paths.
4. `forge lint` passes with 0 manifest/permission/module errors.
