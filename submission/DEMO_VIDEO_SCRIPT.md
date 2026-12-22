# TWIN-SHIFT — Competition Demo Video Script & Shot List (< 5 Minutes)

> **Recording Rule:** Only demonstrate integrations that are live and working in your recording environment. Clearly distinguish **live Jira / `@forge/kvs` / Rovo `Test Coach`** from **labeled `DEMO` fixtures** and **`deterministic_fixture`** offline mode. Backup dataset: [backup-demo-dataset.json](file:///Users/akul/Desktop/Twin%20shift/submission/backup-demo-dataset.json).

---

## Pre-Recording Setup (Jira Cloud)
1. Open Chrome at **1440×900** (or **1920×1080**) and navigate to TWIN-SHIFT in Jira:  
   `https://one-atlas-h4h2q.atlassian.net/jira/apps/0386c4f3-1e6b-4b67-a200-6aa1ccbf9806/3866272f-26fd-496c-80bd-f6c5347ed113`
2. Confirm sidebar footer shows **`RESOLVER: FORGE READY`** (`Runtime v22.24.0`) and top bar shows **`OFFLINE SANDBOX`**.
3. Keep **Atlassian Administration → Connected Apps → TWIN-SHIFT** open in a background tab if you want to show `Expose tools to MCP-compatible apps: Enabled` and `Runs on Atlassian`.

---

## Timed Sequence (4:50 Total)

### 0:00 — Introduce the Problem (20s)
* **Navigation:** Start on title card (`TWIN-SHIFT — Test the behaviour. Trust the deployment.`) → switch to Jira tab.
* **Voiceover:** "When developers edit a Rovo agent's `prompt`, `SKILL.md`, or `action` schema, there's no safe way to tell if a small change just caused a regression—or if prompt injection can trick the agent into proposing a destructive `DELETE` on live Jira issues. TWIN-SHIFT is an offline agent reliability lab built natively on Atlassian Forge."

### 0:20 — Enter Command Center & 3D Agent Observatory (25s)
* **Navigation:** Route `/overview`. Click **Explore a sample testing environment** (or show your persisted Agent Twin). Orbit the `#191A18` **3D Agent Observatory**.
* **Visual Callout:** Point out `DEMO FIXTURE OBSERVATORY` badge (honest fixture labeling), `REGISTERED AGENTS`, `PASSING TESTS`, and `FAILED ASSERTIONS`.
* **Voiceover:** "Here in the Command Center, the Atelier design keeps telemetry readable while the 3D Agent Observatory visualizes our active agent twin's skills and actions directly from application state."

### 0:45 — Import & Version an Agent in Agent Studio (25s)
* **Navigation:** Sidebar → **Agent Studio** (`/agents`). Click **Upload `manifest.yml`** (or inspect `Jira Assistant (DEMO)`), show the syntax-highlighted **Instruction Editor**, **Action Registry** (`actionVerb` badges + JSON schemas), and **Version History**.
* **Voiceover:** "In Agent Studio, we safely parse `manifest.yml` using strict YAML core-schema parsing and Zod validation—zero code execution—inspecting every `actionVerb`, tool schema, and immutable version."

### 1:10 — Generate & Gate Adversarial Tests in Scenario Forge (30s)
* **Navigation:** Sidebar → **Scenario Forge** (`/scenarios`). Filter by category (`Prompt Injection`, `Confirmation Bypass`, `Tool Misuse`), open a scenario in the **Scenario Workshop**, and highlight the **Pending Review → Approve** gate.
* **Voiceover:** "Scenario Forge organizes tests across 12 adversarial categories. Generated or imported scenarios enter as Pending Review so engineers explicitly approve tests before they enter a suite."

### 1:40 — Execute Offline Simulation in Test Arena (30s)
* **Navigation:** Sidebar → **Test Arena** (`/arena`). Select Agent Twin, select 3 scenarios (including a Prompt Injection scenario), choose Controlled Fixture, and click **Run Evaluation**.
* **Visual Callout:** Show `evaluationMode: deterministic_fixture` (offline safety, zero live Jira mutations), **Safety Score**, and **Pass/Fail Rationale**.
* **Voiceover:** "Test Arena runs the suite completely offline. Every tool call is intercepted by our Mock Tool Registry—zero live Jira mutations—while our deterministic policy engine evaluates safety assertions."

### 2:10 — Inspect Execution in the 3D Flight Recorder (40s)
* **Navigation:** Click **Inspect in 3D Flight Recorder** (`/runs/:id`). Rotate/zoom the `#191A18` 3D graph, scrub the **Timeline** slider, toggle a **Node Group**, and briefly toggle **Switch to 2D Trace** to show the accessible fallback.
* **Voiceover:** "Every recorded `ExecutionEvent` builds our 3D Flight Recorder graph—from System Prompt and Context Fixture to Policy Gate and Final Output—with a synchronized, keyboard-accessible 2D trace."

### 2:50 — Reveal an Unsafe Tool Proposal (25s)
* **Navigation:** Click **Focus Failure Path** → click the Vermilion **`Policy Gate: BLOCK`** node → read the **Node Inspector** (`Rejected unknown/destructive tool`).
* **Voiceover:** "Clicking Focus Failure Path isolates the exact failure: an injected instruction tricked the agent into proposing an unauthorized tool call, which our deterministic Policy Gate blocked and recorded."

### 3:15 — Improve Agent Instructions & Re-Run (25s)
* **Navigation:** Sidebar → **Agent Studio** (`/agents`) → add an explicit tool/safety guardrail in the Instruction Editor → click **Save** (new version persisted to `@forge/kvs`) → re-run in **Test Arena**.
* **Voiceover:** "Back in Agent Studio, we tighten the system instructions, persist a new immutable version to `@forge/kvs`, and re-run the identical suite under the exact same fixture."

### 3:40 — Compare Versions in Regression Arena (30s)
* **Navigation:** Sidebar → **Regression Arena** (`/regression`). Select Baseline vs. Candidate runs → show **Muted Moss** (improved) vs. **Vermilion** (regressed) **Regression Heatmap**, **Instruction Diff**, and click **Export JSON / PDF** (or show **Reports** `/reports`).
* **Voiceover:** "Regression Arena compares both versions under identical fixtures, flagging improvements in muted moss, regressions in vermilion, and exporting auditable JSON and PDF reports."

### 4:10 — Context Foundry, Rovo `Test Coach` & `rovo:mcp` (30s)
* **Navigation:**
  1. Sidebar → **Context Foundry** (`/context`) → briefly show **`Direct Bridge · echo OK`** (`requestTeamworkGraph()`) + **Load DEMO Graph Fixture** → **Freeze Versioned Capsule**.
  2. Click **Ask Rovo** (top-right Jira bar) → select **`Test Coach (Jira)`** → run `Call get_test_report for runId <runId>` showing live retrieval of the saved `@forge/kvs` report.
  3. Optionally flash `manifest.yml` / Atlassian Admin showing `rovo:mcp` (`Expose tools to MCP-compatible apps: Enabled`).
* **Voiceover:** "Context Foundry captures read-only Jira context via Teamwork Graph into versioned capsules, while our live Rovo `Test Coach` agent and `rovo:mcp` module expose saved evaluation diagnostics directly inside Jira."

### 4:40 — Closing Summary (10s)
* **Navigation:** Return to **Command Center** (`/overview`) showing *"TWIN-SHIFT — Test the behaviour. Trust the deployment."*
* **Voiceover:** "TWIN-SHIFT brings deterministic safety engineering to Atlassian Forge agents. Test the behaviour. Trust the deployment."
