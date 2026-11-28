# Design Direction — Discord Quiz Feed Bot

## Design Read
Editorial quiz workspace (`/admin`) and math-capable explanation reader (`/q/:id`) for quiz admins and Discord students, in a clean academic-paper style with working light/dark toggle, dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.

## Palette (Verified WCAG AA)
- **Core Neutrals (Light / Dark)**:
  - Paper / Canvas: `#F6F7F9` / `#0B1120`
  - Surface Sheet: `#FFFFFF` / `#131C31`
  - Subtle Surface: `#EEF1F5` / `#1B2742`
  - Primary Ink: `#0F172A` / `#F1F5F9`
  - Muted Ink: `#475569` / `#94A3B8`
  - Control Border (>= 3:1): `#8492A6` / `#64748B`
- **One Deliberate Accent**:
  - Cobalt Ink (`#1D4ED8` light, `#2563EB` solid button / `#60A5FA` link dark) used strictly for primary submit actions, active tab underline, and focus rings.
- **Semantic Status (real states only)**:
  - Correct: `#15803D` on `#ECFDF5` (light), `#4ADE80` on `#131C31` (dark)
  - Wrong / Error: `#B91C1C` on `#FEF2F2` (light), `#FCA5A5` on `#131C31` (dark)

## Typography
- **UI & Reading**: `Plus Jakarta Sans` (clear Indonesian diacritics, crisp numerals) with `system-ui, sans-serif` fallback.
- **Math & Codes**: `KaTeX` for formulas/fractions, `IBM Plex Mono` / `monospace` strictly for option keys, IDs, and LaTeX source input.

## Dial Commitments
- **ENERGY 2 (Balanced)**: Clear top header, unmistakable primary publish CTA, structured editorial cards.
- **RHYTHM 2 (Consistent with breaks)**: Two-column authoring + live preview on `/admin`, single-column focused reading measure (`72ch`) on `/q/:id`, structured table + detail drawer on participant view.
- **MOTION 1 (Calm)**: Instant focus/hover transitions only, zero decorative loops.

