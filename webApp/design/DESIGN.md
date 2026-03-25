# Design System Document: High-Performance Court Interface

## 1. Overview & Creative North Star
**Creative North Star: "The Kinetic Monolith"**

This design system is built to mirror the intensity of a championship point. It rejects the "utility app" aesthetic in favor of a high-end, editorial sports experience. By combining **Space Grotesk’s** aggressive, technical geometry with a deep, nocturnal palette, we create a "Monolith"—a UI that feels solid, authoritative, and unshakable. 

To break the "template" look, the system utilizes **Intentional Asymmetry**. Scores are not just centered; they are scaled to "Display-LG" proportions, often bleeding toward the edges to create a sense of motion. We prioritize "Glance-ability" for outdoor play, ensuring that even under direct sunlight, the relationship between the `primary` (Electric Lime) and `background` (Deep Navy) remains vibrating and sharp.

---

## 2. Colors & Surface Architecture

The palette is engineered for extreme high-contrast environments. We move beyond flat design by utilizing the Material "Surface Container" tiers to create a sense of physical equipment rather than a digital screen.

### Palette Strategy
- **The Core High-Contrast Duo:** `primary` (#f4ffc6) on `background` (#060e20). This is our "Action State."
- **The Warning Layer:** `error` (#ff7351) is reserved strictly for high-stakes actions like "Reset Match" or "End Session."
- **The Informational Layer:** `secondary` (#d8e3fb) provides a cooled-down contrast for non-scoring data (e.g., set history, player names).

### Layout Rules
- **The "No-Line" Rule:** 1px solid borders are strictly prohibited for sectioning. To separate a player’s score from the match stats, transition from `surface-container-low` (#091328) to `surface-container-high` (#141f38).
- **Surface Hierarchy & Nesting:** Use `surface-container-lowest` (#000000) for the main court backdrop to absorb glare. Nest `surface-container` (#0f1930) cards within it for active game modules.
- **The "Glass & Gradient" Rule:** For the "Undo" action or floating score overlays, use a Glassmorphism effect: `surface-variant` (#192540) at 60% opacity with a `backdrop-blur` of 12px.
- **Signature Textures:** Apply a subtle linear gradient from `primary` (#f4ffc6) to `primary-container` (#d1fc00) on the main scoring buttons to give them a "tactile" weight that feels like professional sports gear.

---

## 3. Typography: The Athletic Editorial

We use a dual-font strategy to balance technical precision with high-speed readability.

- **Display & Headlines (Space Grotesk):** This is our "Athletic" voice. Use `display-lg` (3.5rem) for live scores. The wide apertures and technical terminals of Space Grotesk ensure that a "4" and a "1" are never confused at a distance.
- **Body & Titles (Manrope):** Manrope provides a sophisticated, modern balance for settings and player profiles. It is highly legible and scales perfectly in the `body-md` (0.875rem) range for secondary match data.
- **Labels (Inter):** Used for micro-copy and metadata. Inter’s neutral character ensures it doesn't compete with the "Kinetic" energy of the scores.

---

## 4. Elevation & Depth: Tonal Layering

Traditional drop shadows are too "soft" for a high-performance sports app. We achieve depth through the **Layering Principle**.

- **Tonal Stacking:** To lift a "Current Server" indicator, place a `surface-container-highest` (#192540) element onto a `surface-container-low` (#091328) background. The delta in luminance creates "Natural Lift."
- **Ambient Shadows:** For floating action buttons (FABs), use a 12% opacity shadow using the `on-background` color (#dee5ff) rather than black. This mimics the refraction of stadium lighting.
- **The "Ghost Border" Fallback:** If a boundary is required for accessibility in player-vs-player sections, use `outline-variant` (#40485d) at 15% opacity. It should be felt, not seen.

---

## 5. Components

### Scoring Buttons (The Primary Interaction)
- **Visuals:** Massive blocks using `primary` (#f4ffc6) background. 
- **Typography:** `headline-lg` in `on-primary` (#546600).
- **Rounding:** `xl` (0.75rem) to maintain a modern, friendly-yet-technical feel.
- **States:** On `pressed`, shift to `primary-dim` (#c7ef00) with a haptic feedback trigger.

### The "Undo" Action (The Safety Net)
- **Visuals:** Floating `secondary-container` (#3c475a) pill with a glassmorphic blur.
- **Placement:** Positioned at the bottom-center using `spacing-6` (2rem) padding from the edge, ensuring it is reachable but distinct from scoring zones.

### Match Cards & Lists
- **Rule:** Forbid divider lines.
- **Implementation:** Separate sets/matches using `spacing-3` (1rem) of vertical whitespace. Use a background shift to `surface-bright` (#1f2b49) to highlight the "Active Set."

### Pulse Indicators (Live Status)
- Use a `tertiary` (#ffeb9c) small dot for "Service" indicators. The warm yellow cuts through the navy/lime palette to signal "Attention" without "Error."

---

## 6. Do’s and Don’ts

### Do
- **DO** use the `spacing-12` (4rem) and `spacing-16` (5.5rem) tokens for scoring button heights to ensure they are "thumb-perfect" during active play.
- **DO** use `display-lg` for the main game score. It should be the most prominent element on the screen.
- **DO** leverage the `surface-container` tiers to create a nested hierarchy that guides the eye from the match score (highest importance) to the set history (lower importance).

### Don’t
- **DON’T** use 1px lines to separate players. Use a `surface-container-low` (#091328) vs. `surface-container-highest` (#192540) background shift.
- **DON’T** use pure white (#ffffff) for text. Use `on-surface` (#dee5ff) to reduce eye strain in high-brightness outdoor conditions.
- **DON’T** use `rounded-full` (pills) for primary scoring buttons; use `rounded-xl` to maintain the "Kinetic Monolith" architectural feel. Save `rounded-full` for smaller "Chips" or "Undo" buttons.