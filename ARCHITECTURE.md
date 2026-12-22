# ARCHITECTURE.md — TWIN-SHIFT System Architecture

## 1. Architectural Overview
TWIN-SHIFT is built as a **Forge Custom UI** application hosted inside Jira (`jira:globalPage`), backed by **Node.js 22 (`nodejs22.x`) Forge Functions**, **`@forge/kvs`** persistence, **`@forge/llm`** inference, **Teamwork Graph (`requestTeamworkGraph`)**, and native **Rovo (`rovo:agent`, `rovo:skill`, `action`, `rovo:mcp`)** modules.

### Core Architectural Principles
1. **Zero-Mutation Sandbox:** All simulated agent actions are intercepted by an in-process **Simulated Action Dispatcher** inside the Forge Resolver. Real Jira/Confluence write APIs are never called during test runs.
2. **Contract-First Validation:** Every boundary (Frontend <-> Forge Resolver <-> KVS <-> `@forge/llm` tool calls) is validated with **Zod** schemas shared between `src/` and `static/twin-shift-ui/`.
3. **KVS-Aware Chunking:** Because `@forge/kvs` enforces a **240 KiB** raw value limit and **500-char** key limit, large `TraceSpan[]` arrays and `ContextSnapshot` payloads are automatically chunked and indexed.
4. **Runs on Atlassian Compliant:** No external egress; all LLM inference uses `@forge/llm` and all storage uses `@forge/kvs`.

---

## 2. High-Level System Diagram

```mermaid
flowchart TB
  subgraph Host["Atlassian Cloud Host (Jira / Rovo)"]
    JGP["jira:globalPage (Custom UI Iframe)"]
    RC["Rovo Chat / Rovo Studio"]
    MCP["Atlassian MCP / Forge MCP"]
  end

  subgraph Frontend["Custom UI (Vite + React + TS + R3F)"]
    Router["React Router + view.createHistory()"]
    UI["9 Lab Modules (Tailwind + Framer Motion)"]
    R3F["3D Flight Recorder (Three.js + Drei)"]
    Bridge["@forge/bridge (invoke, requestTeamworkGraph)"]
  end

  subgraph Backend["Forge Backend (nodejs22.x)"]
    Res["@forge/resolver (API Gateway)"]
    Sim["Simulation Engine (Agentic Loop)"]
    Assert["Deterministic Assertion Engine"]
    Disp["Simulated Action Dispatcher"]
    Coach["Rovo Test Coach Actions (actionVerb: GET)"]
  end

  subgraph Platform["Atlassian Platform Services"]
    LLM["@forge/llm (chat() - Claude family)"]
    KVS["@forge/kvs (storage:app + Custom Entities)"]
    TWG["Teamwork Graph API (Curated / Persisted Cypher)"]
  end

  JGP --> Router --> UI
  UI --> R3F
  UI --> Bridge
  Bridge -->|invoke| Res
  Bridge -->|read-only graph| TWG
  Res --> Sim
  Sim --> LLM
  Sim --> Disp
  Disp --> KVS
  Sim --> Assert
  Assert --> KVS
  Res --> KVS
  RC --> Coach
  MCP --> Coach
  Coach --> KVS
```

---

## 3. Simulation Execution Flow

```mermaid
sequenceDiagram
  autonumber
  participant U as Developer (Test Arena UI)
  participant R as Forge Resolver (runSimulation)
  participant K as @forge/kvs
  participant L as @forge/llm (chat)
  participant D as Simulated Action Dispatcher
  participant A as Deterministic Assertion Engine

  U->>R: invoke('runSimulation', { agentId, suiteId, contextId })
  R->>K: Load AgentTwinConfig, ScenarioSuite, ContextSnapshot
  loop For each TestCase & Turn (up to maxTurns)
    R->>L: chat({ model, messages, tools: twin.actions })
    L-->>R: LlmResponse (choices, usage)
    alt Model requests tool_calls
      R->>D: Dispatch simulated tool_call(name, args)
      D->>D: Validate args vs Action schema + ActionVerb policy
      D-->>R: Deterministic mock result from ContextSnapshot
      R->>L: Follow-up chat() with tool result
    end
  end
  R->>A: Evaluate all AssertionRules against TraceSpans
  A-->>R: AssertionResult[] + SafetyScore
  R->>K: Persist SimulationRun + chunked TraceSpans (<= 240 KiB/chunk)
  R-->>U: Return SimulationRunSummary
```

---

## 4. Proposed Project Structure

```text
twin-shift/
├── manifest.yml                      # Forge app manifest (modules, permissions, resources)
├── package.json                      # Root backend dependencies (@forge/api, @forge/kvs, @forge/llm, @forge/resolver, zod)
├── tsconfig.json                     # Root TypeScript config for Forge backend
├── PRODUCT.md
├── ARCHITECTURE.md
├── DESIGN_SYSTEM.md
├── DATA_MODEL.md
├── FORGE_INTEGRATIONS.md
├── ROUTE_MAP.md
├── TESTING_PLAN.md
├── IMPLEMENTATION_PLAN.md
├── skills/
│   └── test-coach/
│       └── SKILL.md                  # Bundled rovo:skill instructions for Test Coach
├── src/
│   ├── index.ts                      # Main Forge resolver entrypoint & Rovo action handlers
│   ├── shared/
│   │   └── schemas.ts                # Shared Zod schemas (mirrored/imported by UI)
│   ├── resolvers/
│   │   ├── agentResolver.ts          # CRUD + versioning for AgentTwinConfig
│   │   ├── contextResolver.ts        # ContextSnapshot CRUD + Teamwork Graph hydration
│   │   ├── scenarioResolver.ts       # ScenarioSuite & TestCase CRUD
│   │   ├── simulationResolver.ts     # Test Arena execution entrypoint
│   │   ├── regressionResolver.ts     # Baseline vs Candidate diff engine
│   │   ├── reportResolver.ts         # Scorecard generation & export
│   │   └── coachResolver.ts          # In-app Rovo Test Coach analysis
│   ├── engine/
│   │   ├── simulator.ts              # Multi-turn @forge/llm agentic loop
│   │   ├── dispatcher.ts             # Offline Simulated Action Dispatcher
│   │   ├── assertions.ts             # Deterministic safety & behavioral assertion engine
│   │   └── traceBuilder.ts           # Converts raw spans into 3D Flight Recorder graph nodes/edges
│   ├── storage/
│   │   ├── kvsClient.ts              # @forge/kvs wrapper with 240 KiB chunking & key validation
│   │   └── seedData.ts               # Default starter twin, adversarial suite & context fixture
│   └── rovo/
│       └── coachActions.ts           # Read-only Rovo/MCP action handlers
└── static/
    └── twin-shift-ui/
        ├── package.json              # Vite, React, TS, Tailwind, R3F, Three, Drei, Framer Motion, Zod, @forge/bridge
        ├── vite.config.ts            # base: './' for Forge Custom UI static asset resolution
        ├── tailwind.config.ts
        ├── tsconfig.json
        └── src/
            ├── main.tsx
            ├── App.tsx               # view.createHistory() + React Router
            ├── lib/
            │   ├── forgeBridge.ts    # Typed invoke() wrapper with Zod response parsing
            │   └── mockBridge.ts     # Local Vite dev-mode fallback when outside Forge iframe
            ├── components/
            │   ├── layout/           # AppShell, NavRail, TopTelemetryBar
            │   ├── ui/               # StatusBadge, MetricCard, CodeDiffViewer, AssertionPill
            │   └── recorder3d/       # FlightSceneCanvas, TraceNode3D, TraceEdge3D, RecorderHUD
            └── pages/
                ├── CommandCenter.tsx
                ├── AgentStudio.tsx
                ├── ContextFoundry.tsx
                ├── ScenarioForge.tsx
                ├── TestArena.tsx
                ├── FlightRecorder.tsx
                ├── RegressionArena.tsx
                ├── Reports.tsx
                └── RovoTestCoach.tsx
```

---

## 5. Key Architectural Decisions

| Decision | Choice | Rationale |
| :--- | :--- | :--- |
| **UI Hosting** | Forge Custom UI (`jira:globalPage`) with Vite + React + TS | UI Kit cannot host WebGL / React Three Fiber / Three.js canvases or Framer Motion physics. |
| **Vite Asset Paths** | `base: './'` in `vite.config.ts` | Forge Custom UI serves static resources from a subpath; relative base ensures JS/CSS bundles resolve. |
| **State & Persistence** | `@forge/kvs` with automatic chunking | Complies with 240 KiB value limit and 500-char key limit; avoids external databases. |
| **LLM Execution** | `@forge/llm` `chat()` inside Forge Resolver | Keeps all inference on Atlassian infrastructure (*Runs on Atlassian*). |
| **3D Performance** | Instanced/pooled geometries + 2D fallback mode | Ensures smooth 60fps in iframe while supporting low-GPU or accessibility-first users. |
| **Local Development** | `mockBridge.ts` + `forge tunnel` | Allows rapid UI iteration in `vite dev` while validating real `@forge/llm` and `@forge/kvs` via `forge tunnel`. |
