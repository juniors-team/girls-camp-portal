# Stage 3 — Production · PRD

**Stage:** 3 of 6 · Production
**Days:** 3 (Foundation) · 4 (Ship It) · 5 (Polish)
**Status:** Spec only — to be built by Claude Code in one continuous arc.

Supersedes earlier day-level PRDs. This is the single source of truth for Stage 3.

---

## 1. Why Stage 3 exists

Stage 3 is where the brand stops being talked about and starts existing on the internet. By the end of Stage 3 each girl walks out with:

- A site format + structured wireframe (Day 3)
- A live URL on Replit + screenshot (Day 4)
- Observation notes from a real person using her site + one specific fix + a locked final URL (Day 5)

The **through-line for content / Rayda**:

> *"A design is a promise. Today you keep it."*

Day 3 makes the promise structural. Day 4 makes it real. Day 5 proves it works.

---

## 2. Stage flow at a glance

| Day | Role | What she leaves with | Tool partner |
|---|---|---|---|
| **3 · Foundation** | Pick site format + brand kind, build wireframe, generate Stitch prompt | A saved wireframe + Stitch prompt copied to clipboard + Stitch tab open with first prototype | Google Stitch |
| **4 · Ship It** | Take the Stitch design → push it live on Replit | A working Replit project · `siteUrlDraft` · screenshot Artifact | Google Stitch → Replit Agent |
| **5 · Polish** | Test on a real human, capture observations, pick ONE fix, re-deploy, lock final `siteUrl` | Observation notes · `oneFix` · final `siteUrl` · Stage 3 closed, Stage 4 unlocked | Replit Agent |

Stage 3 completion is derived from `getStageStatus(3, dayProgress)` — all three days must be `COMPLETED`.

---

## 3. Per-day flow (the girl's experience)

### Day 3 · `/day/3` — Foundation

```
[recap row: brand name · vibe · colors · 2D logo]

  1. PICK YOUR FORMAT
     ▸ Landing page / Multi-page site / App prototype / Social presence
     ▸ Saves to Brand.siteFormat

  2. WHAT KIND OF BRAND IS IT?
     ▸ Product / Community / Service / Event / Creator
     ▸ Saves to Brand.siteStructure.brandKind
     ▸ Unlocks brand-kind-specific blocks in palette
     ▸ First-time pick auto-seeds starter stack: Hero → About → [kind-block] → CTA → Footer
       (skip Footer for "social" format)

  3. BUILD YOUR WIREFRAME (drag-and-drop)
     ▸ LEFT: vertical sortable stack of placed blocks
     ▸ RIGHT: palette filtered to universal + brandKind-conditional blocks
     ▸ Tap palette → append. Drag handle to reorder. Tap title to rename. ✕ to remove.
     ▸ Saves Brand.siteStructure on debounced (400ms) change
     ▸ Needs ≥3 blocks to submit

  4. RUN IT THROUGH GOOGLE STITCH
     ▸ Live-built Stitch prompt below the wireframe
     ▸ "Copy prompt & open Stitch →" copies + opens https://stitch.withgoogle.com

  [Submit Day 3 →]
```

Gate: Day 2 COMPLETED. Lock state: read-only banner "Day 3 done."

### Day 4 · `/day/4` — Ship It

```
[recap row: brand name · vibe · colors · 2D logo · Day 3 Stitch prompt preview (collapsible)]

  STEP 0. RECAP YOUR DESIGN
     ▸ Read-only display of Day 3 wireframe + Stitch prompt
     ▸ "Re-open your Stitch design from yesterday →" CTA

  STEP 1. EXPORT CODE FROM STITCH
     ▸ 3-step instructions: Export → Select All → Code to Clipboard

  STEP 2. OPEN REPLIT
     ▸ "Open Replit →" CTA → replit.com
     ▸ Sign in (Google) — self-attest checkbox unlocks next block

  STEP 3. PROMPT REPLIT AGENT
     ▸ Auto-generated Replit Agent prompt (assembled from brand context + siteStructure)
     ▸ "Copy prompt →" — no auto-open (she's on Replit already)
     ▸ Instruction: "Paste your Stitch code FIRST, then paste this prompt below it."

  STEP 4. PUBLISH + GET YOUR URL
     ▸ Input: "Paste your Replit URL"
     ▸ Saves to Brand.siteUrlDraft (debounced 500ms)
     ▸ Auto-iframe preview below input (with "Open in new tab" fallback)

  STEP 5. CAPTURE SCREENSHOT
     ▸ Upload PNG/JPG/WebP (max 5MB) of homepage
     ▸ Saves as Artifact(day=4, type='site-screenshot', metadata={siteUrl})

  [Submit Day 4 →]
```

Gate: Day 3 COMPLETED. Lock state: read-only banner "Day 4 done."

### Day 5 · `/day/5` — Polish (closes Stage 3)

```
[recap row: brand name · vibe · colors · 2D logo · Day 4 URL + thumbnail]

  STEP 0. OPEN YOUR LIVE SITE
     ▸ Embedded iframe of siteUrlDraft (read-only display)

  STEP 1. INVITE A REAL HUMAN
     ▸ Rayda: "Get a squad-mate, counselor, or parent. They open your site on THEIR device. You watch silently."
     ▸ Self-attest toggle: "Someone's here, opening my site"

  STEP 2. OBSERVATIONS (3 prompts)
     ▸ A: "What did they tap first?" (max 200)
     ▸ B: "Where did they get stuck or confused?" (max 300)
     ▸ C: "What surprised you about how they used it?" (max 300)
     ▸ Saves to Brand.siteObservations (debounced 500ms)

  STEP 3. PICK ONE FIX
     ▸ "What will you change?" (max 300)
     ▸ Saves to Brand.oneFix
     ▸ Constraint: ONE. Not three.

  STEP 4. MAKE THE FIX IN REPLIT
     ▸ "Open Replit →" CTA
     ▸ Auto-generated fix-prompt: "I want to change one thing: [oneFix]. Update the code. Keep everything else exactly the same."
     ▸ "Copy fix prompt →"

  STEP 5. PASTE YOUR FINAL URL
     ▸ Input pre-filled from siteUrlDraft — she confirms or pastes the new URL
     ▸ Saves to Brand.siteUrl (THE official one)
     ▸ Iframe preview reloads

  STEP 6. (OPTIONAL) UPLOAD A NEW SCREENSHOT
     ▸ Artifact(day=5, type='site-screenshot', metadata={siteUrl, isFinal: true})
     ▸ Coexists with Day 4 screenshot

  [Submit Day 5 → Stage 3 closes, Stage 4 unlocks]
```

Gate: Day 4 COMPLETED. Lock state: special "Stage 3 done" banner (larger than per-day).

---

## 4. Data model

### Brand columns (existing + Stage-3-new)

| Column | Type | Introduced | Status |
|---|---|---|---|
| `siteFormat` | `String?` (enum: `landing` / `multipage` / `app` / `social`) | Day 3 | ✅ already in schema |
| `siteStructure` | `Json?` (see shape below) | Day 3 | ✅ already migrated |
| `siteUrlDraft` | `String?` | Day 4 | **NEW** — add migration |
| `siteObservations` | `Json?` (see shape below) | Day 5 | **NEW** — add migration |
| `oneFix` | `String?` | Day 5 | **NEW** — add migration |
| `siteUrl` | `String?` | Day 5 (populated here for first time) | ✅ already in schema |

### `Brand.siteStructure` JSON shape (Day 3)

```ts
type SiteStructure = {
  brandKind: "product" | "community" | "service" | "event" | "creator" | null;
  blocks: Array<{
    id: string;                  // nanoid-style, client-generated
    type: WireframeBlockType;
    props: { title?: string };   // user-editable section title
  }>;
};
```

### `Brand.siteObservations` JSON shape (Day 5)

```ts
type SiteObservations = {
  tappedFirst: string;    // max 200
  gotStuck: string;       // max 300
  surprise: string;       // max 300
  observedAt: string;     // ISO timestamp, written on first save
};
```

### `WireframeBlockType` palette catalog

**Universal blocks** (always available):

| Type | Label | Default title | Helper |
|---|---|---|---|
| `hero` | Hero | Welcome | Big headline + sub on top of the page. |
| `about` | About | About us | Who you are. Why this brand exists. |
| `image` | Image | — | Big visual — photo, illustration, or moodboard image. |
| `text` | Text | — | A block of words — story, manifesto, mission. |
| `cta` | CTA button | Get started | Big button — 'Shop now', 'Join', 'Book', etc. |
| `testimonials` | Testimonials | What people say | Quotes from people who've tried your thing. |
| `contact` | Contact | Get in touch | Email / form / DMs / location. |
| `footer` | Footer | — | Small links at the very bottom. |

**Brand-kind-conditional blocks** (only show in palette when that kind is picked):

| brandKind | Type | Label | Default title | Helper |
|---|---|---|---|---|
| `product` | `productGrid` | View Products | Shop the collection | Grid of all your products with prices. |
| `product` | `featuredProduct` | Featured product | Featured | One product, big — the hero of the shop. |
| `community` | `eventsList` | View Events | What's happening | Upcoming meetups / gatherings / workshops. |
| `community` | `joinCallout` | Join us | Be part of it | Callout to join the community / Discord / WhatsApp. |
| `service` | `servicesCards` | View Services | What we do | Cards listing the services you offer. |
| `service` | `bookSession` | Book a session | Book your spot | Booking link / form to schedule with you. |
| `event` | `upcomingEvents` | Upcoming events | Coming up | Schedule of upcoming dates / shows / markets. |
| `event` | `getTickets` | Get tickets | Get tickets | Big ticket-buy button. |
| `creator` | `latestWork` | Latest work | Latest work | Grid / feed of your most recent pieces. |
| `creator` | `subscribe` | Subscribe | Stay in the loop | Newsletter signup so fans don't miss anything. |

### Starter stack (auto-seeded when she first picks brandKind on Day 3)

```
Hero → About → [kind-specific block] → CTA → Footer
                                            ↑ skip footer for "social" format
```

Kind → starter block:
- `product` → `productGrid`
- `community` → `eventsList`
- `service` → `servicesCards`
- `event` → `upcomingEvents`
- `creator` → `latestWork`

### Artifact rows

| Day | Type | Metadata | Notes |
|---|---|---|---|
| 4 | `site-screenshot` | `{ siteUrl }` | One per girl per day; re-upload replaces |
| 5 | `site-screenshot` | `{ siteUrl, isFinal: true }` | Coexists with Day 4 row |

No new Artifact types introduced on Day 3.

---

## 5. Server actions

All actions live in `src/app/(app)/day/[3|4|5]/actions.ts`. Conventions across all three days:

- `"use server"`, async, return `{ ok: true } | { error: string }` (or `{ url: string }` for uploads)
- Zod for input validation
- Session check + `userType === "girl"`
- `prisma.brand.upsert` so first save on a new girl creates her brand row
- Debounced from client (400–500ms typical)

### Day 3 actions

#### `saveSiteFormatAction(format: unknown)`
- Validate `format` ∈ `["landing", "multipage", "app", "social"]`
- Upsert `Brand.siteFormat`

#### `saveSiteStructureAction(payload: unknown)`
- Validate `{ brandKind: BrandKind | null, blocks: WireframeBlock[] }`
- Each block: `{ id: string<=40, type: string<=40, props: { title?: string<=60 } }`
- Max 40 blocks (sanity cap)
- Upsert `Brand.siteStructure`

#### `submitDay3Action()`
- Reject if `Brand.siteFormat` is null → `"Pick a site format first."`
- Reject if `Brand.siteStructure.brandKind` is null → `"Pick what kind of brand it is."`
- Reject if `Brand.siteStructure.blocks.length < 3` → `"Place at least 3 blocks on your wireframe."`
- Upsert `DayProgress(girlId, day=3)` to `status: "COMPLETED", completedAt: now`

### Day 4 actions

#### `saveSiteUrlDraftAction(url: unknown)`
- Validate string, max 500, starts with `http://` or `https://`
- Upsert `Brand.siteUrlDraft`

#### `uploadSiteScreenshotAction(formData: FormData)`
- Accept image/* MIME, max 5MB
- Save to local volume (existing storage helper)
- Upsert Artifact (girlId, day=4, type='site-screenshot') — replaces existing of same key
- Returns `{ url: storage_path }`

#### `submitDay4Action()`
- Reject if `Brand.siteUrlDraft` is null → `"Paste your Replit URL first."`
- Reject if no Artifact(day=4, type='site-screenshot') → `"Upload a screenshot before you submit."`
- Upsert `DayProgress(girlId, day=4)` to `status: "COMPLETED"`

### Day 5 actions

#### `saveSiteObservationsAction(payload: unknown)`
- Validate `{ tappedFirst: string<=200, gotStuck: string<=300, surprise: string<=300 }`
- On first save, set `observedAt` to `new Date().toISOString()`. Preserve on subsequent saves.
- Upsert `Brand.siteObservations`

#### `saveOneFixAction(fix: unknown)`
- Validate string, max 300
- Upsert `Brand.oneFix`

#### `saveFinalSiteUrlAction(url: unknown)`
- Validate string, max 500, starts with `http://` or `https://`
- Upsert `Brand.siteUrl` (the official one)

#### `uploadFinalScreenshotAction(formData: FormData)`
- Same shape as Day 4's screenshot upload but with `day=5` and `metadata.isFinal=true`

#### `submitDay5Action()`
- Reject if `Brand.siteObservations` null or any of its 3 fields blank → `"Fill in all 3 observations first."`
- Reject if `Brand.oneFix` is null → `"Pick one fix you'll make."`
- Reject if `Brand.siteUrl` is null → `"Paste your final URL."`
- Upsert `DayProgress(girlId, day=5)` to `status: "COMPLETED"`
- Stage 3 derived-completion handled by `getStageStatus(3, dayProgress)`

---

## 6. Prompt builders

All three prompt builders are **pure functions**. They compose from `PromptContext` (the cross-day context object already populated by `buildPromptContext(girl)`) plus per-day state.

### `buildStitchPrompt(ctx, format, structure)` · `src/lib/day-3-types.ts`

Sections produced:

1. **BRAND** — name, tagline (if any), one-line description, audience, brand kind, why-it-exists story
2. **TONE & FEEL** — 3 tone chips + 3 feeling chips from Day 2
3. **COLOR PALETTE** — main + accent1 + accent2 hex, with instruction to use these AS the actual brand colors
4. **FORMAT** — one-liner based on `siteFormat`:
   - `landing` → "Build a single-page landing site — everything on one scrollable page."
   - `multipage` → "Build a multi-page website. The blocks below are SECTIONS of the home page; create matching dedicated pages for any block titled like a page (About, Products, Events, etc.)."
   - `app` → "Build an app prototype with 3–5 screens. Treat each block as a separate screen."
   - `social` → "Build a social media profile mockup — bio area on top, then content pillars as feed sections."
5. **STRUCTURE** — numbered list of her placed blocks: `N. [Label] — titled "[user title]": [helper]`
6. **VISUAL DIRECTION** — tone match, real placeholder copy (no Lorem ipsum), placeholder imagery for a `[kind]` brand, mobile-first responsive, clean uncluttered
7. **DO NOT INCLUDE** — no Lorem ipsum, no off-brand colors, no generic SaaS hero unless tech-tool, no competing CTAs, no footer if `social`
8. **GOAL** — "Output a first-pass prototype I can iterate on in Stitch. Match the brand vibe, follow the structure exactly, use the listed colors."

### `buildReplitPrompt(ctx, structure)` · `src/lib/day-4-types.ts`

Composed assuming her Stitch-exported code is pasted ABOVE this prompt in Replit. Sections:

1. **CONTEXT** — *"I just pasted code from Google Stitch above. It's a first-pass design for my brand. Make it run as a real, deployable site on Replit."*
2. **BRAND** — pull from `ctx` (name, tagline, description, audience, brand kind)
3. **VISUAL GUARDRAILS** — colors + tone chips + feeling chips — *"Don't change these — they ARE the brand."*
4. **WHAT THE SITE NEEDS TO DO** — `structure.blocks` listed as functional requirements (e.g., *"Product grid titled 'Shop the collection' — placeholder products OK"*)
5. **DEPLOY TARGET** — *"Make it run with `Run`. Give me a single public URL I can share. Use Replit's web hosting — no custom domain needed."*
6. **DO NOT** — *"don't add fake reviews, don't invent contact info, don't use Lorem ipsum, don't change my color palette, don't add tracking scripts"*
7. **WHEN YOU'RE DONE** — *"Reply with: (1) the live URL, (2) one sentence on what you changed from the Stitch code, (3) one thing I should test first."*

### `buildFixPrompt(ctx, oneFix)` · `src/lib/day-5-types.ts`

Single-purpose, deliberately narrow:

```
I want to change one thing on my site: [oneFix].

Update the code so this is fixed. Keep everything else exactly the same — same colors, same structure, same content. Don't redesign anything else.

When you're done, give me:
(1) the live URL
(2) one sentence on exactly what changed
(3) confirmation that nothing else moved

For context, this site is for [brand.name] — [brand.description] for [audience].
```

---

## 7. Components

### New components

| Component | Path | Used on |
|---|---|---|
| `<WireframeBuilder>` | `src/components/wireframe-builder/` | Day 3 (editable), Day 4 (read-only) |
| `<SiteUrlInput>` | `src/components/site-url-input/` | Day 4 (editable), Day 5 (read-only + Step 5 editable) |
| `<SiteScreenshotUploader>` | `src/components/site-screenshot-uploader/` | Day 4 (required), Day 5 (optional) |
| `<ObservationForm>` | `src/components/observation-form/` | Day 5 |
| `<StageDoneBanner>` | `src/components/stage-done-banner/` | Day 5 (on stage close) |

### `<WireframeBuilder>` (Day 3 core)

```ts
type Props = {
  blocks: WireframeBlock[];
  brandKind: BrandKind | null;
  disabled?: boolean;
  onChange: (next: WireframeBlock[]) => void;
};
```

- Desktop layout: 2-col grid — canvas (1fr) + palette (280px sticky)
- Mobile: stacked vertically
- DnD via `@dnd-kit/core` + `@dnd-kit/sortable` (keyboard reorder OOTB via `sortableKeyboardCoordinates`)
- Each stack item: index badge, drag handle, emoji, type label (small caps eyebrow), editable title (tap to edit), ✕ remove
- Palette filtered to universal + brandKind-matching items
- Tapping palette item appends to stack via `makeBlock(type)`
- All controls have `aria-label`

### `<SiteUrlInput>` (Day 4 + 5)

```ts
type Props = {
  value: string | null;
  disabled?: boolean;
  onChange: (next: string) => void;
};
```

- Single text input, `http://` placeholder
- Debounced onChange (500ms) → parent callback
- Validates http/https on blur (inline gentle error, not blocking)
- Below input: 600px-tall iframe lazy-mounted after URL passes validation
- Always renders "Open in new tab" fallback link

### `<SiteScreenshotUploader>` (Day 4 + 5)

```ts
type Props = {
  current: { url: string } | null;
  disabled?: boolean;
  onUploaded: (url: string) => void;
};
```

- File input restricted to image/*, max 5MB client-side
- Calls upload action, shows thumbnail of current upload, replaces on re-upload, loading + error states

### `<ObservationForm>` (Day 5)

```ts
type Props = {
  value: SiteObservations | null;
  disabled?: boolean;
  onChange: (next: SiteObservations) => void;
};
```

- 3 stacked textareas (A, B, C) — pink-bordered, hand font for helper text
- Local state per field
- Debounced onChange (500ms)
- Char-count chip in bottom-right of each textarea

### `<StageDoneBanner>` (Day 5)

```ts
type Props = {
  stageNumber: number;   // 3
  nextStageName: string; // "Marketing"
};
```

- Larger, more celebratory than per-day banner
- Used inside `<Celebration>` with a `variant="stage-done"` (Celebration may need to accept a variant prop)

### Reused (already exist)

- `<StickerDeco variant="day" />` — page decoration. New variant `"stage-done"` for Day 5 close.
- `<Celebration>` — overlay (may need variant prop for stage-level)
- `useRayda()` — sets page default message

---

## 8. Server pages — shared shape

All three pages follow this shape:

```ts
// src/app/(app)/day/[N]/page.tsx
export default async function DayNPage() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { brand: true, dayProgress: true, artifacts: true },
  });

  // Gates (in order)
  if (!day0Completed(girl.dayProgress)) redirect("/drop");
  if (getStageStatus(3, girl.dayProgress) === "locked") redirect("/journey");
  if (!dayPrevCompleted(girl.dayProgress)) redirect(`/day/${N-1}`);

  // Hydrate
  const ctx = buildPromptContext(girl);
  // ...day-specific hydration

  return <DayNView {...hydratedProps} isLocked={dayN.status === "COMPLETED"} />;
}
```

Day-specific hydration deltas:

- **Day 3**: `siteFormat`, `siteStructure` (defensive parse, fall back to `EMPTY_SITE_STRUCTURE`), `colors`, `tone`, `brandName`, `vibeImage`, `logo2D`
- **Day 4**: all Day 3 fields for recap + `siteUrlDraft` + latest Day 4 screenshot Artifact + `ctx`
- **Day 5**: Day 4 fields for recap + `siteObservations` (defensive parse) + `oneFix` + `siteUrl` + latest Day 5 screenshot Artifact + `ctx`

---

## 9. Client views — gating + behavior

All three views use `useTransition` for action calls, optimistic local state, debounced auto-save effects, and conditional rendering of subsequent blocks.

### Day 3 gating
- Block 2 only renders if `siteFormat`
- Block 3 only renders if `siteFormat && brandKind`
- Block 4 only renders if `siteFormat && brandKind && blocks.length > 0`
- Submit enabled when `siteFormat && brandKind && blocks.length >= 3`

### Day 4 gating
- Step 3 only renders if `signedIntoReplit === true` (local-only attestation)
- Step 5 only renders if `siteUrlDraft` is valid
- Submit enabled when `siteUrlDraft && siteScreenshot`

### Day 5 gating
- Step 2 only renders if `observerHere === true` (local-only attestation)
- Step 3 only renders if all 3 observations filled
- Submit enabled when `allObservationsFilled && oneFix && siteUrl`

Locked banner shows if `isLocked` — Day 5's banner says **"Stage 3 done"** instead of "Day 5 done."

---

## 10. Visual language

Match V3 design tokens, pink moodboard palette (consistent across Stage 3):

- Numbered block cards (`d3-block`, `d4-block`, `d5-block` etc., shape mirrors `d2-block-*`)
- Format / brand-kind picker grids (`d3-card-grid`, `d3-card`) — chunky cream cards, scale-on-press, pink gradient when picked
- Prompt preview boxes (`d3-preview`, `d4-preview`, `d5-preview`) — cream box, monospace, max-height scroll
- `v3-glossy` primary CTAs, `v3-soft-btn` secondary
- Recap row at top of each day's page — vibe image + brand name + tone + 3 color swatches + 2D logo thumbnail (Days 4 and 5 also include the previous day's key artifact)
- Hand font (`var(--font-hand)`) for helper text in Rayda's voice
- Display font (`var(--font-display)`) for titles

Day-specific visual notes:

- **Day 3** wireframe builder: canvas with dashed pink border on cream "scratch pad" background. Palette: white card with pink-tinted items for brand-kind-conditional blocks.
- **Day 4** iframe preview: pink dashed border, cream scaffold while loading. Screenshot thumbnail: chunky 2px charcoal border + 4px offset shadow.
- **Day 5** observation textareas: 3 stacked, pink-bordered, hand-font helpers, cream backgrounds. Stage-done banner: larger than regular celebration, sparkle decoration via `<StickerDeco variant="stage-done">`.

---

## 11. New dependencies

| Package | Purpose | Size | Status |
|---|---|---|---|
| `@dnd-kit/core` | DnD primitives | ~10kb gzip | Sarah approved (Day 3) |
| `@dnd-kit/sortable` | Sortable list helpers (keyboard reorder OOTB) | ~6kb gzip | Sarah approved (Day 3) |

Both MIT-licensed, accessibility-first, no native bindings. Already installed.

Days 4 + 5 introduce no new dependencies — iframe is native HTML, file upload uses existing `<form>` + server action pattern, clipboard API is native.

---

## 12. Rayda voice (intro messages per day)

Each page sets a default Rayda message via `useRayda().setPageDefault(...)`.

### Day 3
> "Day 3. You're building the real thing now. Pick a format, pick a brand kind, stack your blocks — then Stitch turns it into a first draft."

### Day 4
> "Day 4. A design is a promise. Today you keep it. Stitch gave you the look — now Replit gives you the URL."

### Day 5
> "Day 5. Stage 3 closes today. You ship the real thing — and you only ship after a real person has touched it. One fix. Then we lock the URL."

All Tone B (Coach). Imperative. Short. No exclamations.

---

## 13. Celebration copy (on submit success)

### Day 3 — per-day celebration
```
Title:   Day 3 done!
Body:    The foundation is real. Tomorrow we push it live on Replit.
CTA:     See your journey
CTA →:   /journey
```

### Day 4 — per-day celebration
```
Title:   Day 4 done!
Body:    You shipped. Real URL. Anyone can open it.
CTA:     See your journey
CTA →:   /journey
```

### Day 5 — STAGE-LEVEL celebration (use `<StageDoneBanner>` inside `<Celebration>`)
```
Title:   Stage 3 complete.
Body:    Your brand has a real link in the world. Tomorrow we start telling people about it.
CTA:     See your journey
CTA →:   /journey
```

---

## 14. Out of scope for Stage 3

- ❌ Saving the Stitch design URL into the portal (Stitch is external, no link-back)
- ❌ Per-block copy / imagery editing inside the wireframe (deferred to Day 4 Replit content arc)
- ❌ Live preview of the wireframe rendered as a real page (Phase 6 polish)
- ❌ Real-time multi-girl collaboration on a squad's wireframe (solo per girl)
- ❌ Real-time iframe interaction tracking (clicks, time on site)
- ❌ Mobile preview toggle on iframe (Day 5 polish if time)
- ❌ Auto-screenshot capture via headless browser (manual upload only)
- ❌ Custom domain (CNAME / brand.com)
- ❌ Multiple fixes per Day 5 — the constraint is ONE
- ❌ A/B testing two versions of the site
- ❌ Real analytics on live sites (Stage 4 might surface lightly via URL embed)
- ❌ Auto-comparing Day 4 vs Day 5 screenshots (admin view can show both later)

---

## 15. Open questions for Sarah

### Day 3
1. **Stitch link timing** — should "Copy prompt & open Stitch" require ≥3 blocks (same gate as Submit)? Or let her preview prompt + open Stitch with whatever's placed?
2. **Starter stack on/off** — auto-seed (Hero/About/kind-block/CTA/Footer) when she first picks brandKind, OR empty canvas she fills from scratch? Currently auto-seed.
3. **"Social" format edge case** — does the wireframe builder still apply to "social presence"? Maybe social skips wireframe → "profile bio + 3 content pillars" form? Currently spec uses same builder for all 4 formats.
4. **Stitch availability in Kuwait** — Google Stitch is invite-only in some regions. Test camp WiFi reaches `stitch.withgoogle.com` before Day 3.
5. **Off-line fallback for Stitch** — if Stitch is down, is there a Plan B (Lovable, v0.dev, manual code)? Currently spec assumes Stitch works.

### Day 4
6. **iframe domain CSP** — do Replit-hosted sites allow embedding? Test before camp. Plan B is the "Open in new tab" link (already rendered).
7. **Screenshot upload size** — 5MB cap reasonable? Phone screenshots run 2–4MB typically. Bump to 10MB if needed.
8. **Replit Agent reliability** — what's the recovery flow if Replit Agent stalls/fails? Maybe Step 4 needs a "I'm stuck, help" button with a fallback / counselor escalation.
9. **"Sign into Replit" gate** — is the self-attestation checkbox enough, or do we need a Replit OAuth check? OAuth is heavier; checkbox is probably fine.
10. **Replit free-tier limits** — verify ~50 simultaneous girls don't blow the limit. If they do, may need a shared org account.

### Day 5
11. **Who counts as "an observer"?** — squad-mate / counselor / parent. Track which (radio button)?
12. **What if she has no one to test on?** — Fallback: counselor must observe. Make explicit in copy.
13. **`Brand.siteUrl` overwrite semantics** — if she pastes a different URL in Step 5 than her Day 4 draft, do we keep the draft anywhere? Currently overwritten — admin view could surface both via Artifact metadata.
14. **Time pressure on the fix** — Day 5 is short. Maybe Rayda nudge if she submits without updating the URL: *"You said you'd fix something — did you re-publish?"*
15. **Stage 3 celebration richness** — confetti / sound / bigger moment? Currently just copy + visual treatment.

---

## 16. Files Claude Code creates / modifies

### Already-existing context (read-only)

- `src/lib/prompt-builder/types.ts` + `build-context.ts` — for `PromptContext`
- `src/lib/stages.ts` — for `getStageStatus`
- `src/components/celebration/Celebration.tsx` — may need `variant` prop
- `src/components/sticker-deco/StickerDeco.tsx` — may add `variant="stage-done"`
- `src/components/rayda-context.tsx`
- `prisma/schema.prisma` — additions needed (see below)

### Schema additions (one migration)

```prisma
model Brand {
  // ...existing fields
  siteUrlDraft       String?
  siteObservations   Json?
  oneFix             String?
}
```

Run `npx prisma migrate dev --name stage3_polish` then `npx prisma generate`.

### Files to create

| File | Purpose |
|---|---|
| `src/lib/day-3-types.ts` | Types, palette catalog, `availablePalette`, `starterBlocks`, `buildStitchPrompt`, `EMPTY_SITE_STRUCTURE`, `makeBlock`, `paletteItemFor` |
| `src/lib/day-4-types.ts` | Types + `buildReplitPrompt` |
| `src/lib/day-5-types.ts` | Types + `buildFixPrompt` |
| `src/components/wireframe-builder/WireframeBuilder.tsx` + `.css` | DnD wireframe builder |
| `src/components/site-url-input/SiteUrlInput.tsx` + `.css` | URL input + iframe preview |
| `src/components/site-screenshot-uploader/SiteScreenshotUploader.tsx` + `.css` | Screenshot upload + thumbnail |
| `src/components/observation-form/ObservationForm.tsx` + `.css` | 3-field observation form |
| `src/components/stage-done-banner/StageDoneBanner.tsx` + `.css` | Stage-level celebration banner |
| `src/app/(app)/day/3/{page.tsx, view.tsx, actions.ts, day3.css}` | Day 3 route |
| `src/app/(app)/day/4/{page.tsx, view.tsx, actions.ts, day4.css}` | Day 4 route |
| `src/app/(app)/day/5/{page.tsx, view.tsx, actions.ts, day5.css}` | Day 5 route |

### Build order (recommended)

1. **Schema migration + `prisma generate`** — unblocks everything
2. **`src/lib/day-3-types.ts`** (palette catalog, `buildStitchPrompt`, helpers) — needed by Day 3 view AND Day 4's wireframe-recap
3. **`<WireframeBuilder>`** — used in Day 3 (editable) and Day 4 (read-only)
4. **Day 3 page / view / actions / css** — first complete day, smoke-test the pattern
5. **`src/lib/day-4-types.ts`** + `<SiteUrlInput>` + `<SiteScreenshotUploader>`
6. **Day 4 page / view / actions / css**
7. **`src/lib/day-5-types.ts`** + `<ObservationForm>` + `<StageDoneBanner>`
8. **Day 5 page / view / actions / css**
9. **Smoke-test the whole stage** end to end: complete Day 2 → Day 3 → Day 4 → Day 5 → confirm Stage 4 unlocks via `getStageStatus`

### Don't forget

- Verify `getStageStatus(3, dayProgress)` correctly handles Days 3+4+5 → stage done
- Verify Stage 4 first route exists as a stub (redirect to `/journey`) so journey map advances correctly
- Plan before code if touching >1 file — show plan, wait for approval (per Sarah's working convention)

---

## 17. What this session keeps in mind when generating Stage 3 content

When asked to generate Stage 3 content (lesson copy, Rayda lines, slide briefs, instructor notes, evaluation rubrics, etc.), align with this PRD:

- **The through-line: "A design is a promise. Today you keep it."** — Day 3 makes it structural, Day 4 makes it real, Day 5 proves it works.
- **Format pick first, brand kind second** — that's the conceptual order on Day 3.
- **Wireframe sketch happens on the physical brandbook BEFORE the portal** — content should remind girls to flip to their brandbook for that step.
- **Stitch is the AI partner on Day 3 · Replit Agent is the partner on Days 4 + 5** — Rayda voice references each tool by name and frames it as a partner, not magic.
- **Day 3 ends with a first-pass design she can SEE, even if rough** — "ugly first" expectation.
- **The live URL on Day 4 is the WIN moment** — content should pause and name it: *"That's a real link. Anyone in Kuwait can open it right now."*
- **Day 5's user-test is non-negotiable** — copy must reinforce: she watches silently, doesn't help, doesn't explain.
- **ONE fix is the Day 5 discipline lesson** — not three. Not "make it better." ONE specific change.
- **5 brand kinds: product / community / service / event / creator** — content examples should rotate across these so no girl feels left out.
- **Day 5 closes Stage 3** — the final Rayda line should land like the end of a chapter. Tomorrow is a new stage (Marketing).
