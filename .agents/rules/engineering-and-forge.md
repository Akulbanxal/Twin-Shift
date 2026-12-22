---
trigger: always_on
---

# Engineering, Security & Verification Rules

1. **TypeScript & Architecture:**
   - Strict TypeScript (`"strict": true`, no `any` escape hatches).
   - Modular React components; no monolithic files or god components.
   - Validate all external, resolver, storage, and uploaded inputs with **Zod**.

2. **Product Integrity & Safety:**
   - **No fake buttons** and **no decorative interactions masquerading as functionality**. Every control must be wired to real state or a real Forge resolver.
   - **No fake live data.** Clearly label any starter/demo fixtures as fixtures.
   - **No hardcoded secrets** anywhere in source, tests, or manifest.
   - **No unsafe execution of uploaded files.** Uploaded YAML/JSON/Markdown configs must be parsed as data and validated with Zod—never evaluated or executed.

3. **Platform & Tooling Boundaries:**
   - Use **npm** and Atlassian Forge (`nodejs22.x`).
   - **No Docker.** **No Bun.** **No unnecessary external backend.**
   - Preserve existing files and existing functioning integrations.

4. **Mandatory Post-Phase Verification:**
   - After every phase, run build, lint, type checks, and tests (`npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, and `forge lint` when `manifest.yml` or Forge code changes).
   - Never silently ignore or skip failures.
