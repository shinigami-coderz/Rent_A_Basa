# Frontend and UI rules (apply when editing `apps/web/**`)

Docs: `docs/09-UI-DESIGN-SPEC.md`. Mockups: `docs/reference/design-mockups/`
(`.dc.html` bundles + `index.html` portal, plus PNG screenshots; serve the
folder to inspect exact values). They are
references: replicate values in our own components; do not copy the
generated runtime scripts.

## Design tokens

Background `#f6f3ec` · surface `#ffffff` · surface alt `#efeadd`/`#e8e3d6`
· border `#e1dbc9` · ink `#14231f` · muted `#52625c`/`#3b4a45` · brand
green `#0e6b57` (dark `#0b5a49`) · green tint `#dcebe4`/`#c9d9d1` ·
amber `#e0a030`, amber tint `#f1e4c8`, amber text `#7a4e00`.
Fonts: Fraunces (headings), Inter (UI), monospace (hashes), plus a
Bangla-capable family (verify licence; load only needed weights).
Define tokens once (CSS variables / theme file); no hard-coded hex in
components.

## Behaviour

- Mobile first; verify at 360 px and desktop. Filters become a drawer,
  Agreement summary becomes a sticky bottom bar, grids 3→2→1 columns.
- Low-end devices: route-level code splitting, thumbnails ≈ ≤100 KB,
  lazy-loaded images with fixed aspect ratio, no heavy animation.
- Accessibility: labelled inputs, keyboard operable filters and forms,
  visible focus, contrast, status never by colour alone.
- Bangla and English via i18n files; no hard-coded user strings; digits
  per locale; taka symbol ৳.
- Locked state: disabled inputs with lock icon and explanation; no edit
  affordance anywhere.
- Required components: Button, Chip/Segmented, Card, StepCard, Badge,
  Field, StatTile, Timeline, PhotoGrid, FingerprintTag, AIBanner.
- Copy fixes vs mockups: "Pay now" → "Record payment"; "Deposit held and
  recorded on-chain" → "Deposit status recorded on-chain".
- Screens with no mockup: build in the same style, mark `// design-gap`,
  show the owner before polishing.
- Community is in scope but built last (Phase 8, D7). Only chat and
  notices are designed; "dispute mediation resources" and "landlord peer
  reviews" need OWNER DECISION D14 before any work.
- Nav follows the unified nav in `docs/09-UI-DESIGN-SPEC.md` §2. The
  `.dc.html` files are the source of truth; the `@2x.png` screenshots
  still show the old "Bhara" brand and old nav, so use them for layout
  only. `index.html` is a design-review portal, not an app screen.
- Signed-out nav and the "List a property" entry point are open (D15).

## Verification

Compare each finished screen with its PNG at the same width and note
differences in the phase report.
