---
trigger: always_on
---

# The Atelier — Visual & Editorial Design Rules

1. **Color Palette (Strict):**
   - Canvas: `#F4F0E8` (Warm porcelain)
   - Main surface: `#FBFAF7`
   - Ink: `#242522` (Graphite)
   - Dark 3D stage: `#191A18`
   - Primary accent / critical: `#DF6545` (Vermilion)
   - Caution / drift: `#D6C65B` (Pollen)
   - Pass / verified: `#8D9A78` (Muted moss)
   - Hairline borders: `#D9D3C8` (Warm border)
   - **Never** use generic blue, cyan, or purple as the main brand identity or default focus/link color.

2. **Typography (Local Bundling):**
   - Pair an editorial serif display face (headings, module titles, key metrics) with a refined sans-serif body font and a monospaced developer-data font (`tabular-nums` for telemetry).
   - Bundle fonts locally in `static/twin-shift-ui/src/assets/fonts/` (or `@fontsource/*`) rather than relying on external CDNs so Forge Custom UI CSP remains strict and offline-safe.

3. **Editorial Composition & Craft:**
   - Favor asymmetric editorial grids, generous whitespace, `1px` `#D9D3C8` borders, and restrained shadows.
   - Use custom icons and bespoke illustrations where they clarify reliability concepts.
   - Ensure every interactive element has intentional hover/focus-visible states (using `#DF6545` or `#242522` rings, never browser-default blue) and responsive behavior across desktop and narrow Forge viewports.
