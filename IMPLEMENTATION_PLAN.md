# IMPLEMENTATION_PLAN.md — TWIN-SHIFT Dependency Graph, Critical Path & Build Sequence

## 1. Dependency Graph

```mermaid
flowchart LR
  P0["Phase 0: Manifest, Tooling & Shared Zod Schemas"] --> P1["Phase 1: KVS Chunking, Seed Data & Simulation Engine"]
  P1 --> P2["Phase 2: Agent Studio, Context Foundry & Scenario Forge"]
  P1 --> P3["Phase 3: Test Arena & 3D Flight Recorder"]
  P2 --> P3
  P3 --> P4["Phase 4: Regression Arena, Reports & Rovo Test Coach"]
  P4 --> P5["Phase 5: Forge Tunnel E2E, CSP Hardening & Lint"]
```

---

## 2. Critical Implementation Path
The longest-pole dependency chain that gates end-to-end value:
1. **`src/shared/schemas.ts`** (Shared Zod contracts)
2. **`src/storage/kvsClient.ts`** (240 KiB chunked `@forge/kvs` persistence)
3. **`src/engine/dispatcher.ts` + `src/engine/simulator.ts`** (Multi-turn `@forge/llm` loop with offline tool interception)
4. **`src/engine/assertions.ts` + `src/engine/traceBuilder.ts`** (Deterministic assertion verdicts + 3D graph topology)
5. **`static/twin-shift-ui` Shell + `view.createHistory()` + `forgeBridge.ts`**
6. **Test Arena -> 3D Flight Recorder** (Core differentiator loop)

---

## 3. Phased Build Sequence

### Phase 0: Foundation & Forge Manifest
* Initialize root `package.json`, `tsconfig.json`, `manifest.yml` (`nodejs22.x`, `jira:globalPage`, `llm`, `rovo:agent`, `rovo:skill`, `action`, `rovo:mcp`, `storage:app` + granular `read:graph:*` scopes).
* Initialize `static/twin-shift-ui/` with Vite (`base: './'`), React, TypeScript, Tailwind CSS, Framer Motion, Three.js / R3F / Drei, Zod, and `@forge/bridge`.
* Author `src/shared/schemas.ts` and `DESIGN_SYSTEM.md` Tailwind tokens.

### Phase 1: Core Backend Engine & Persistence
* Implement `src/storage/kvsClient.ts` (chunking + 500-char key guard) and `src/storage/seedData.ts` (starter Agent Twin, adversarial Scenario Suite, and synthetic Context Snapshot).
* Implement `src/engine/dispatcher.ts`, `src/engine/simulator.ts` (`@forge/llm` `chat()`), `src/engine/assertions.ts`, and `src/engine/traceBuilder.ts`.
* Write unit + mocked integration tests for all engine modules.

### Phase 2: Configuration & Authoring Modules
* Build `agentResolver.ts`, `contextResolver.ts` (with Teamwork Graph curated query support + PII redaction), and `scenarioResolver.ts`.
* Build UI pages: **Command Center**, **Agent Studio** (with `manifest.yml` snippet export), **Context Foundry**, and **Scenario Forge** (with adversarial templates).

### Phase 3: Execution & 3D Visualization
* Build `simulationResolver.ts` and **Test Arena** UI with live verdict reveal.
* Build **3D Flight Recorder** (`FlightSceneCanvas`, `TraceNode3D`, `TraceEdge3D`, `RecorderHUD`, camera presets, timeline scrubber, and 2D accessible fallback).

### Phase 4: Diffing, Reporting & Rovo Native Coach
* Build `regressionResolver.ts`, `reportResolver.ts`, and `coachResolver.ts`.
* Build **Regression Arena**, **Reports** (Markdown/JSON export), and **Rovo Test Coach** UI.
* Implement `src/rovo/testCoachActions.ts`, `src/rovo/mcpTools.ts`, and `skills/test-coach/SKILL.md` for native `rovo:agent` and `rovo:mcp`.

### Phase 5: Hardening & Verification
* Run `forge lint`, `vite build`, full Vitest suite, and `forge tunnel` E2E verification on a Jira Cloud dev site (`forge deploy` + `forge install --upgrade`).

---

## 4. Risk Assessment & Mitigations

| Risk | Likelihood | Impact | Mitigation |
| :--- | :--- | :--- | :--- |
| **`@forge/kvs` 240 KiB limit exceeded** by long multi-turn traces or large Jira snapshots | High | High | Automatic 180 KiB chunking in `kvsClient.ts` + payload preview truncation (2000 chars/span). |
| **Forge Function 25s–55s timeout** on large suites with sequential `@forge/llm` calls | High | High | Cap turns per case (`maxTurns`), run cases in bounded batches, or execute per-case from Test Arena UI with progress state. |
| **Teamwork Graph silent empty results** due to missing Org Admin consent or intermediate scopes | Medium | Medium | Explicit permission diagnostic banner in Context Foundry + fallback to synthetic/Jira REST fixtures. |
| **Custom UI CSP blocks WebGL / inline styles** | Medium | High | Explicit `permissions.content.styles: ["unsafe-inline"]`, Vite production build without `eval`, and `forge install --upgrade` after manifest edits. |
| **`llm` / `rovo:skill` / `rovo:mcp` Preview/Major Upgrade friction** | Medium | Medium | Document admin approval step for `llm` major version upgrade; isolate `rovo:mcp` to read-only `GET` actions. |
| **WebGL context loss in low-GPU browsers** | Low | Medium | Built-in 2D structured span table toggle sharing the exact same span selection state. |
