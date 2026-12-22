# TWIN-SHIFT — Project Constitution & Permanent Instructions

**PRODUCT:** TWIN-SHIFT — The Forge Agent Reliability Lab  
**TAGLINE:** *Test the behaviour. Trust the deployment.*

This file and the modular rules in `.agents/rules/` are permanent project constraints active throughout every phase of development.

---

## 1. Design Direction: "The Atelier"
TWIN-SHIFT is crafted as **"The Atelier"** — a world-class editorial software laboratory with immersive 3D experiences.

### Mandatory Color Palette
- **Warm porcelain (canvas / backdrop):** `#F4F0E8`
- **Main surface (cards / panels):** `#FBFAF7`
- **Graphite (primary ink / high-contrast type):** `#242522`
- **Dark 3D environment (3D Flight Recorder stage):** `#191A18`
- **Vermilion (primary accent / critical alerts / active focus):** `#DF6545`
- **Pollen (caution / token & latency drift):** `#D6C65B`
- **Muted moss (pass / safe `GET` actions / verified state):** `#8D9A78`
- **Warm border (hairlines / dividers):** `#D9D3C8`

**Strict Prohibition:** Never use generic blue, cyan, or purple as the main brand identity.

### Typography
- **Display:** An elegant editorial serif display face (bundled locally where possible).
- **Body:** A refined sans-serif body font (bundled locally where possible).
- **Developer Data:** A monospaced developer-data font for keys, `actionVerb` badges, JSON/YAML, token counts, and `SKILL.md` diffs (bundled locally where possible).

---

## 2. Visual, 3D & Animation Mandates
- **Editorial Craft:** Premium editorial compositions, asymmetric layouts where appropriate, generous whitespace, fine `1px` warm borders (`#D9D3C8`), and restrained shadows.
- **Bespoke Assets:** Custom SVG icons and editorial illustrations where appropriate; meaningful microinteractions, crisp hover/focus states, smooth transitions, and responsive layouts.
- **Functional 3D:** Built with **React Three Fiber, Three.js, and Drei** on the `#191A18` stage. Every 3D node and connection must derive from **actual application state** or **clearly identified demo fixtures**—never decorative noise.
- **Animation:** Use **Framer Motion** for interface animations. Use **GSAP** only when genuinely useful. Respect `prefers-reduced-motion`.

---

## 3. Engineering & Forge Constraints
- **Stack:** Strict TypeScript, modular React components, Tailwind CSS, Vite, Zod validation, Atlassian Forge (`nodejs22.x`, `@forge/llm`, `@forge/kvs`, `requestTeamworkGraph`, `rovo:agent`, `rovo:skill`, `action`, `rovo:mcp`).
- **Modularity:** No monolithic components. Keep files focused and single-purpose.
- **Honesty & Safety:**
  - No fake buttons or decorative interactions masquerading as functionality.
  - No fake live data (any demo fixtures must be explicitly labeled as fixtures).
  - No hardcoded secrets.
  - No unsafe execution of uploaded files (parse/validate safely with Zod, never `eval` or execute).
- **Infrastructure:** No Docker. No Bun. No unnecessary external backend—keep runtime on Atlassian Forge.
- **Preservation:** Preserve existing files and existing functioning integrations unless explicitly asked to replace them.

---

## 4. Verification Discipline
After **every phase**, run the relevant:
1. Build (`npm run build` / `vite build`)
2. Lint (`npm run lint` / `forge lint`)
3. Type checks (`npm run typecheck` / `tsc --noEmit`)
4. Tests (`npm test` / `vitest`)

**Never silently ignore failures.** Fix or report every failure before advancing.
