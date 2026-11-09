# 09 --- UI Design Specification

Reference mockups are in `reference/design-mockups/`: five screens
(Landing, Listings, Agreement, Community, Profile) as exported
`.dc.html` bundles plus an `index.html` portal that links them. They come
from the design repository `Rent_A_Basa_WebDesign` (SDP-4). Serve the
folder with `python3 -m http.server 8000` (or `start_server.bat` on
Windows) and open `index.html` to inspect exact inline values. They are
**reference only, not production code**: replicate the values in the
project's own React components and styling system.

**The `.dc.html` files are the source of truth.** The `@2x.png`
screenshots were exported before the rename and the navigation change:
they still show the old "Bhara" brand text and the old nav links. Use
them for layout only, never for brand text or nav.

## 1. Design tokens (extracted from the mockups)

| Token | Value | Use |
|---|---|---|
| Background | `#f6f3ec` | Page background (warm off-white) |
| Surface | `#ffffff` | Cards |
| Surface alt | `#efeadd`, `#e8e3d6` | Inputs groups, condition rows, chips |
| Border | `#e1dbc9` | Card/input borders |
| Ink (text) | `#14231f` | Headings, dark panel, primary button (dark) |
| Muted text | `#52625c`, `#3b4a45` | Secondary text |
| Brand green | `#0e6b57` | Primary actions, selected chips, links, checkmarks |
| Brand green dark | `#0b5a49` | Hover/pressed |
| Green tint | `#dcebe4`, `#c9d9d1` | Info callouts, step number badge, placeholders |
| Amber | `#e0a030` | Door accent, highlights |
| Amber tint / text | `#f1e4c8` / `#7a4e00` | "Required", "Draft", "Awaiting" badges |

Typography: headings **Fraunces** (serif), body/UI **Inter**; hashes in
monospace. Bangla needs a Bangla-capable fallback (e.g. a Noto Sans
Bengali / Noto Serif Bengali family — verify licence and load only
needed weights for low-end devices). Brand mark: "Rent_A_Basa ভাড়া" in green
Fraunces. Large rounded corners (cards ≈ 20–28 px, pills fully
rounded), soft shadows, generous whitespace. Confirm exact sizes from
the HTML before coding.

Do not rely on colour alone for status; always pair with text/icon
(Verified, Signed, Pending, Paid late, Required, Draft).

## 2. Global layout

-   Top nav: logo left ("Rent_A_Basa ভাড়া"); links right; dark pill
    button. The current mockups use one unified nav across all pages:
    **Landing**: Find a home · Agreement · Community · Profile · Get
    started. **Listings**: Home · Find a home · Agreement · Community ·
    Profile · Sign in. **Agreement / Community / Profile**: Home ·
    Find a home · Agreement · Community · Profile · Sign out. The active
    page link is emphasised. Links between pages are relative in the
    mockups; implement them as real routes.
-   Auth-aware behaviour is not shown in the mockups (every page shows
    the same links). Decide with the owner what a signed-out visitor
    sees for Agreement/Community/Profile (default: redirect to sign-in)
    and how a landlord reaches "List a property", which is no longer in
    the nav (`// design-gap`, default: a "List a property" button on the
    Listings page and in the landlord dashboard).
-   Footer: "© Rent_A_Basa · Rental records for Bangladesh", links Privacy,
    Terms, Contact.
-   Responsive: filters collapse to a drawer on mobile; the Agreement
    summary card becomes a sticky bottom bar; grids go 3→2→1 columns.
-   Language switcher (bn/en) in nav or profile.

## 3. Screens defined by mockups

### 3.1 Landing (`Landing page@2x.png`)

Hero "One shared record for the whole tenancy." with CTAs "I'm a
tenant" and "I'm a landlord", sub-note "Bangla and English. No coding
or legal jargon needed.", and a hero card showing a move-in condition
log (rooms with Signed/Pending badges and "Record fingerprint · 0x9f3a…c71e
· anchored on-chain"). Then: problem section (Tenants lose deposits /
Landlords can't prove damage / Terms get forgotten), 4-step flow
(Find · Agree · Live · Move out), AI contracts section (plain-words
preview card), Deposit settlement section, Trust section (On-chain /
Off-chain / You review first), closing CTA (Find a home / List a
property). The "Get started" nav link scrolls/links to registration.

### 3.2 Listings (`Listings@2x.png`)

Title "Homes for rent", count, search box ("Search by area or keyword"),
sort dropdown. Left filter card: Location, Monthly rent slider + Min/Max,
Property type chips (Any, Flat, Room, Duplex, Sublet), Bedrooms
(Any,1,2,3,4+), Bathrooms (Any,1,2,3+), Amenities checkboxes (Lift,
Parking, Generator, Gas supply, Furnished), Available from date,
Verified-only checkbox, "Show N homes" button, Reset. Cards: image with
Verified badge and save heart, title, area, beds/baths/sqft, rent
"৳ 28,000 / month", "View". Pagination 1,2,3,Next. The mockup uses
illustrated placeholders; use real listing photos with lazy loading and
fixed aspect ratio.

### 3.3 Agreement (`Agreement@2x.png`)

Title "Rental agreement", sub "Fill in the terms together. Everything
locks when you finalize." Six numbered cards (Parties, Property, Term
and rent, Rent increment with Never/Fixed amount/Percentage segmented
control and live explanation sentence, Utilities and house rules,
Conditions with Before move-in and During the tenancy groups, Required
badges and "+ Add a condition"). Right column: dark Summary card with
Draft badge and key values; "Finalize and lock" card with Landlord /
Tenant signature state (Signed / Awaiting), acknowledgement checkbox
"I have read every term and understand it is final", primary "Finalize
agreement", secondary "Save draft".
Additions needed (not in mockup): AI upload-and-extract entry point with
per-field confidence highlighting; plain-language contract preview and
simulation step before signing; blockchain status line after locking.

### 3.4 Profile (`Profile@2x.png`)

Avatar initials, name, role, Verified badge, phone, email, current
address, landlord, community, "Edit profile". Stat tiles (Time in this
home, Joined the community, On-time payments 15 of 16 with next due).
Payment history strip (Paid / Paid late / Upcoming month dots with
Dec…Nov), list of month rows with amount, status and "Receipt". Side
card "Current tenancy" with rent, agreement dates, "Deposit held and
recorded on-chain", buttons "View agreement" and "Condition log".
The mockup's Profile page now also links to Agreement in the nav.
**Wording fixes required** (the platform does not hold money):
"Pay now" → "Record payment"; "Deposit held and recorded on-chain" →
"Deposit status recorded on-chain".

### 3.5 Community (`Community@2x.png`)

Header with building name, member avatars, "42 neighbors"; left channel
list (Notices with unread count, General, Maintenance, Events) and
building rules; center chat with role chips (Admin, Landlord) and
message input; right Notice board with category chips (Urgent, General,
Pinned), "Post a notice" form (Admin only; General/Urgent/Event;
"Post to all residents"). The portal page describes Community as
"discussions, neighbourhood insights, tenant advice, dispute mediation
resources, and landlord peer reviews"; only chat and notices are
designed. Mediation resources and peer reviews are `// design-gap` and
OWNER DECISION D14 (see `12-AGENT-EXECUTION-PLAN.md`). Build Community
after the core tenancy flow (Phase 8).

### 3.6 Portal (`index.html`)

A design-review hub with five cards (Landing, Listings, Agreement,
Community, Profile) and a "Design Workspace Active" badge. It is a
tool for reviewing the mockups, **not** an application screen; do not
ship it.

## 4. Screens NOT in the mockups (to be designed in the same style)

Listing detail; create/edit listing; tenant request creation; applicants
list with shortlist; registration/login and onboarding disclaimer;
verification submission; AI extraction review (highlighted fields);
contract preview + simulation + sign; move-in condition log (rooms,
photo upload, item ratings, two-party confirm); rent & utility ledger
with bill-split; maintenance list/detail; move-out comparison
(side-by-side photos with AI suggestions); deduction workflow (item
list, tenant accept/dispute); settlement sign-off; dispute-export
screen with integrity status; notifications inbox; admin consoles.
Mark these `// design-gap` in code and reuse existing components. Show
the result to the owner before polishing.

## 5. Component rules

-   Reusable: Button (primary green, dark, ghost), Chip/segmented
    control, Card, StepCard (numbered), Badge (Verified, Signed,
    Pending, Draft, Required, Paid, Paid late, Upcoming, Overdue,
    Disputed), Field (label + helper + error), StatTile, Timeline,
    PhotoGrid (hash + time caption), FingerprintTag (shortened hash +
    copy + verify), AIBanner ("AI suggestion — review before
    confirming").
-   Forms: inline validation, taka formatting with Bangla/English digits
    per locale, native date inputs acceptable.
-   Locked state: inputs disabled with a lock icon and tooltip; no edit
    affordance.
-   Currency symbol "৳", thousands grouping per locale.
-   All AI output displays inside AIBanner; all chain status uses
    FingerprintTag + status text.
-   Low-end mobile: no heavy animation, code-split by route, image
    thumbnails ≤ ~100 KB, system font fallback while webfonts load.
