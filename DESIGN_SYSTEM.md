# DESIGN_SYSTEM.md — TWIN-SHIFT Visual & Interaction System ("The Atelier")

## 1. Design Philosophy: "The Atelier"
TWIN-SHIFT is designed as **The Atelier** — a world-class editorial software laboratory with immersive 3D experiences. Rather than a generic dark-blue SaaS dashboard, it pairs warm architectural paper surfaces (`#F4F0E8`, `#FBFAF7`) and crisp graphite typography (`#242522`) with a focused obsidian 3D Flight Recorder stage (`#191A18`).

---

## 2. Mandatory Color Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-porcelain` | `#F4F0E8` | Warm porcelain canvas & outer frame |
| `--bg-surface` | `#FBFAF7` | Main card, panel & editorial sheet surface |
| `--ink-graphite` | `#242522` | Primary typography, headings & high-contrast ink |
| `--bg-stage-3d` | `#191A18` | Dark 3D environment (Flight Recorder stage) |
| `--accent-vermilion` | `#DF6545` | Primary brand accent, critical alerts, `DELETE` blocks & active focus |
| `--status-pollen` | `#D6C65B` | Caution, latency/token drift, `CREATE`/`UPDATE` warnings |
| `--status-moss` | `#8D9A78` | Pass, verified assertions, safe `GET` actions |
| `--border-warm` | `#D9D3C8` | Fine `1px` structural borders & editorial dividers |

> **Constraint:** Never use generic blue, cyan, or purple as the main brand identity.

---

## 3. Typography (Locally Bundled)
All font files are bundled locally in `static/twin-shift-ui/` (e.g., via `@fontsource` or local `.woff2` assets) to comply with Forge Custom UI CSP and guarantee offline reliability:
* **Editorial Serif Display:** e.g., `Instrument Serif` or `Newsreader` — used for page titles, module mastheads, and hero reliability scores.
* **Refined Sans-Serif Body:** e.g., `Plus Jakarta Sans` or `Inter` — used for UI labels, descriptions, and documentation (`14px` base, `1.55` line-height).
* **Monospaced Developer Data:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` — used for `issueKey`, `actionVerb`, JSON/YAML, `SKILL.md` diffs, token counts, and latencies.

---

## 4. Layout, Craft & Responsive Design
* **Editorial Compositions:** Asymmetric 12-column grids where appropriate (e.g., wide narrative/trace column paired with a compact telemetry margin), generous whitespace, `1px solid #D9D3C8` hairlines, and restrained warm shadows (`0 2px 12px rgba(36, 37, 34, 0.05)`).
* **Navigation Rail (`232px`, collapsible on narrow viewports):** Grouped into *Configure* (Command Center, Agent Studio, Context Foundry, Scenario Forge), *Execute & Inspect* (Test Arena, 3D Flight Recorder), and *Verify & Improve* (Regression Arena, Reports, Rovo Test Coach).
* **Custom Icons & Illustrations:** Bespoke fine-line SVG icons (`1.5px` stroke in `#242522` / `#DF6545`) and editorial empty-state illustrations.

---

## 5. Animation & Choreography
* **Framer Motion:** Used for all interface animations—editorial sheet entrances, staggered assertion verdict reveals, and smooth drawer transitions. Wrapped in `<MotionConfig reducedMotion="user">`.
* **GSAP:** Used only when genuinely needed for complex timeline choreography.
* **Hover & Focus States:** Tactile border shifts (`#D9D3C8` -> `#242522`) and crisp `#DF6545` `:focus-visible` rings (`2px` offset).

---

## 6. Functional 3D Flight Recorder (React Three Fiber + Three.js + Drei)
* **Stage:** `#191A18` dark 3D environment with subtle warm-porcelain/graphite grid references.
* **Data-Driven Geometry:** Every 3D node and connection derives strictly from real `SimulationRun` / `TraceSpan[]` state (or clearly badged demo fixtures):
  * `USER_TURN`: Warm Porcelain Octahedron (`#F4F0E8`)
  * `LLM_REASONING`: Main Surface Sphere (`#FBFAF7`)
  * `SKILL_ACTIVATION`: Warm Border Torus (`#D9D3C8`)
  * `ACTION_CALL`: Muted Moss (`#8D9A78` for `GET`), Pollen (`#D6C65B` for `CREATE`/`UPDATE`), Vermilion (`#DF6545` for `DELETE`)
  * `ASSERTION_GATE`: Diamond Beacon (`#8D9A78` PASS / `#DF6545` FAIL)
* **Accessible Fallback:** Synced 2D structured span table (`view=2d`) sharing the exact same selected span state and keyboard navigation.
