# Project design system

**Outcome:** Reusable visual/interaction language with actual tokens and representative component/pattern contracts checked against product needs and accessibility criteria.

Read `<pm-setup skill>/references/delivery.md`, existing design system, experience needs and stack. Reuse component libraries/patterns first; no fixed brand, stack or tool. Nonvisual systems use interface conventions.

1. Inventory foundations/components. Establish project-specific visual identity, principles and semantic typography, color, spacing, sizing, radius, elevation, motion, responsive tokens as applicable. Light/dark/high-contrast if required. Prefer DTCG interchange when compatible; authoritative native source generates derivatives, never duplicate values. Check contrast and typography in real contexts.
2. Define reusable component/pattern purpose, semantics, contracts, variants, content, states (focus/error/loading/disabled), keyboard/assistive tech, responsive behavior and composition. Cover forms, navigation, feedback, data, dialogs as journeys require; new component requires unmet use cases and why reuse fails.
3. Produce examples in existing library/docs tool; if implementation authorised build actual components and render representative states. Define ownership, contribution, versioning/deprecation and compatibility. Sketches are not implemented components.
4. Run native token validation and representative state, keyboard, contrast/accessibility, responsive and visual regression checks; inspect renderings. Indexed projects link tokens JSON and design-system artifacts; review current fingerprints against actual files. Bundled checker validates structure/aliases, not full DTCG/WCAG conformance.
5. Use existing acceptance evidence; report actual token/component paths, observed checks and limits. Prefer one coherent project system over screen-by-screen styles.
