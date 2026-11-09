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

## Component Architecture & Page Standards (Team Standards)

### A. General Standards (Mandatory for All Developers)

1. **Developer Scope Check**:
   - Before implementing any frontend work, the agent must **confirm the developer's assigned scope / pages** (e.g., asking which pages or features they are responsible for).
   - Once defined, strictly stay within that developer's assigned scope.
   - Never create, modify, or refactor another developer's pages without explicit permission.
2. **Next.js Config Safety (`next.config.ts`)**:
   - `next.config.ts` is not completely locked against additions: developers may add or extend configuration parameters if a package or feature requires it.
   - However, developers must **never remove, alter, or break existing configuration parameters**. All code and assets must build cleanly alongside existing settings.
3. **Component Sourcing & Card Selection**:
   - Component primitives should prioritize [shadcn/ui](https://ui.shadcn.com) and [21st.dev](https://21st.dev).
   - `card-22` is not mandatory for all pages across the project; developers are free to choose the most appropriate card design for their respective features, while maintaining visual harmony with the Rent_A_Basa design tokens.
4. **3 × 3 Grid Standard**:
   - Grid-based catalog and browse pages should follow a 3-column × 3-row layout (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6.5`), displaying 9 items per page for visual balance.
5. **Pagination Standard**:
   - Multi-page navigation standard leverages responsive pagination (such as `WheelPagination` from `src/components/ui/wheel-pagination.tsx` inspired by `ruixen.ui/wheel-pagination`): supports wheel scrolling with throttle, dynamic perspective scaling around the active page, directional controls, and auto-scroll to the top of the grid container upon page changes.
6. **Viewport-Aware Lazy Loading**:
   - Content cards in the visible viewport plus the next buffer row (`rootMargin: '0px 0px 380px 0px'`) are dynamically loaded and animated (`ViewportCard` pattern).
   - Above-the-fold / first-row cards must use priority eager loading (`loading="eager"`, `fetchPriority="high"`, cache detection) and preload tags to prevent reload lag. Off-screen cards render lightweight skeleton placeholders until scrolled into buffer.
7. **Skeleton Loading Screens**:
   - Every page should implement instant streaming skeleton loading screens using the Next.js App Router `loading.tsx` convention (e.g., `src/app/<route>/loading.tsx`).
   - Skeletons must use the Rent_A_Basa brand palette shimmer (`.animate-shimmer`) and mirror exact live component dimensions to guarantee zero cumulative layout shift (CLS = 0).
8. **Decoupled Service Layer**:
   - UI components must never hardcode backend or blockchain fetch logic directly in views.
   - All data fetching and mutations must stay decoupled behind typed service abstractions (`src/services/<domain>Service.ts`) with temporary mock JSON placeholder data. This ensures backend endpoints and smart contracts can be connected later without altering presentation components.
9. **Senior Modular Folder Architecture**:
   - Zero loose component files in `src/components/`. Every component belongs in a dedicated directory:
     - `src/components/layout/` — Global layout components (`Navbar`, `Footer`, etc.) with barrel `index.ts`.
     - `src/components/ui/` — Base UI primitives (shadcn/ui + 21st.dev) with barrel `index.ts`.
     - `src/components/<feature>/` — Feature-specific components (e.g., `src/components/listings/`, `src/components/agreement/`) with barrel `index.ts`.
   - Page files (`src/app/<feature>/page.tsx`) must remain clean orchestrators (aiming under 200 lines).

### B. Feature-Specific Implementations (Property Listings & Rental Agreement)

1. **Assigned Scope for This Track**:
   - Property Listings (`/listings`, `Listings.dc.html`)
   - Rental Agreement (`/agreement`, `Agreement.dc.html`)
2. **Property Listings Card Design**:
   - Uses `card-22` / `PlaceCard` (`src/components/ui/card-22.tsx` inspired by `@ravikatiyar162/card-22`): multi-photo slide carousel with hover arrow controls, dot pagination, verified badge, favorite heart toggle, property tags, star rating, specifications (`beds`, `baths`, `sqft`), BDT monthly rent, and direct link to `/agreement?propertyId=<id>`.
3. **Top Filter Section Architecture**:
   - On `/listings`, the filter panel is positioned horizontally at the **top side** of the search box (`ListingsFilterPanel`), collapsible via Framer Motion, with active filter counter badge and dismissible chips (`ActiveFilterChips`). This layout is specific to this page.

## Verification

Compare each finished screen with its PNG at the same width and note
differences in the phase report.
