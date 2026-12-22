---
trigger: always_on
---

# Functional 3D & Animation Rules

1. **React Three Fiber, Three.js & Drei:**
   - The 3D Flight Recorder renders inside the `#191A18` dark 3D environment.
   - **Functional Mandate:** Every 3D node, edge, pulse, and metric must derive directly from actual `SimulationRun` / `TraceSpan[]` application state or clearly labeled demo fixtures. Never render ungrounded or purely decorative 3D geometry.
   - Color-code 3D semantics using the Atelier palette: `#F4F0E8` / `#FBFAF7` (neutral turns), `#8D9A78` (Muted moss for `PASS` / safe `GET`), `#D6C65B` (Pollen for `WARN` / `CREATE` / `UPDATE`), and `#DF6545` (Vermilion for `FAIL` / `DELETE` / safety blocks).
   - Always provide an accessible, keyboard-navigable 2D span table synced to the same selection state.

2. **Interface Animation:**
   - Use **Framer Motion** for layout transitions, drawer reveals, and assertion verdict choreography.
   - Use **GSAP** only when genuinely useful (e.g., complex timeline scrubbing not cleanly expressed in R3F/Framer Motion).
   - Wrap the app in `<MotionConfig reducedMotion="user">` and respect `prefers-reduced-motion`.
