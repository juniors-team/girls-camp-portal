# Day 3 — Build the Foundation · PRD

**Stage:** 3 · Production (Days 3, 4, 5)
**Day role:** Foundation — confirm the brand kind, build the wireframe, generate a Google Stitch prompt.
**Status:** ✅ Built — shipped on branch `day-3-builder`. **Sections 1–16 below are the original spec; the build evolved past it. Section 0 records what actually shipped and supersedes anything below it where they conflict.**

---

## 0. Shipped reality (read this first — supersedes the spec below)

The implementation deliberately simplified the original spec. Where §1–§16 disagree with this section, **this section wins.**

### Three changes from the original spec

1. **No "pick your format" step.** The original Step 1 (Landing / Multi-page / App / Social) is **gone**. Every girl now gets the **same fixed 3-page landing site**: Page 1 **Home** (vision + mission), Page 2 **Brand Story** (about/origin), Page 3 **kind-specific** (Products / Services / App Demo / Events). Consequences:
   - `Brand.siteFormat` is no longer written by Day 3. There is **no `saveSiteFormatAction`**.
   - `buildStitchPrompt` takes **2 args** — `buildStitchPrompt(ctx, structure)` — not 3. It always emits a 3-page brief.

2. **Brand kind is 4 options, auto-filled from Day 1 — not re-picked.** The set is **`product · service · app · community`** (the original `event` + `creator` were dropped; `app` was added) — these match Day 1's `worldDump.brandKind`. Day 3 reads it from Day 1 and **only shows a picker if Day 1 left it blank** (or the girl taps "Change"). The wireframe builder's palette and the auto-seeded starter stack key off this kind. Third-page name derives from it (`product → Products`, `service → Services`, `app → App Demo`, `community → Events`).

3. **Two new actions for the locked state** (not in the original spec):
   - `editDay3Action()` — flips `DayProgress` back to `IN_PROGRESS`, keeps all data, re-opens the builder.
   - `redoDay3Action()` — clears `Brand.siteStructure` and reverts to `IN_PROGRESS` (brand name + earlier work kept). Behind a confirm dialog.

### What the live flow actually is

```
[recap: vibe image · brand name · tone · colors · 2D logo]

  1. YOUR SITE — 3 pages, one brand   (explainer; shows the fixed Home / Brand Story / [kind] pages)
     ▸ Brand kind auto-confirmed from Day 1 → shows "[kind] brand — from Day 1 · your third page is '[name]'"
     ▸ "1b. What kind of brand is it?" picker ONLY if Day 1 was blank, or she taps Change.

  2. BUILD YOUR WIREFRAME (drag-and-drop)    — these are the Home page sections
     ▸ First brand-kind confirm on an empty stack auto-seeds a starter stack.
     ▸ Saves Brand.siteStructure on every change (debounced ~400ms). Needs ≥3 blocks to submit.

  3. RUN IT THROUGH GOOGLE STITCH
     ▸ Live 3-page Stitch prompt. "Copy prompt & open Stitch →" copies + opens stitch.withgoogle.com.

  [Submit Day 3 →]  requires brandKind set + ≥3 blocks → flips DayProgress, unlocks Day 4.
  Locked state shows a "Day 3 done" banner with ✎ Edit / ↺ Start over.
```

### Palette catalog as shipped (replaces the §3 catalog)

Universal (always): `hero · about · image · text · cta · testimonials · contact · footer`.
Kind-conditional: `product → productGrid, featuredProduct` · `service → servicesCards, bookSession` · `app → appConcept, appFeatures, appDemo` · `community → communityDescription, eventsList, joinCallout`.

### Health (this branch)
`npx tsc --noEmit` → clean ✅ · `npm run build` → clean, all routes incl. `/day/3` ✅. Browser end-to-end run still pending.

---

## 1. Why this day exists

Girls (8–13) spend 9 days building a real brand at camp. They've already done:

- **Day 0** — kit pickup + photo + meet squad
- **Day 1** (Ideation) — name the brand, pick the idea, lock the audience
- **Day 2** (Brand Story) — colors, tone, feelings, vibe image, 2D logo, 3D-printable logo, 3D-printable extra brand object

Day 3 is where she stops talking about the brand and **starts building the thing**. Stage 3 spans Days 3–5:

| Day | Role | What happens |
|---|---|---|
| **3 · Foundation** | Pick site format, pick brand kind, wireframe it, generate Google Stitch prompt | she sketched the wireframe on her physical brandbook → now stacks it digitally → Stitch gives her a first-pass design |
| **4 · Ship it** | Take the Stitch design → push it live via Replit | finalize, deploy, get a real URL |
| **5 · Polish** | Final review, fixes, lock the live URL into `Brand.siteUrl` | locks Stage 3 done, unlocks Stage 4 (Marketing) |

By end of Day 3 she leaves with: a saved wireframe + a Stitch prompt copied to her clipboard + the Stitch tab open with her first prototype.

---

## 2. The girl's flow on Day 3

Single route: `/day/3` (no sub-pages — Day 3 is one connected page).

```
[recap row: brand name · vibe · colors · 2D logo]

  1. PICK YOUR FORMAT
     ▸ Landing page  /  Multi-page site  /  App prototype  /  Social presence
     ▸ One pick. Saves to Brand.siteFormat.

  2. WHAT KIND OF BRAND IS IT?
     ▸ Product  /  Community  /  Service  /  Event  /  Creator
     ▸ One pick. Saves to Brand.siteStructure.brandKind.
     ▸ Unlocks the right conditional blocks in the palette below.
     ▸ First-time pick auto-seeds a starter block stack (Hero → About → kind-specific block → CTA → Footer).

  3. BUILD YOUR WIREFRAME (drag-and-drop)
     ▸ LEFT: vertical stack of placed blocks (sortable via @dnd-kit).
     ▸ RIGHT: palette of available block types (universal + brand-kind-specific).
     ▸ Tap palette → appends to stack. Drag handle to reorder. Tap title to rename. ✕ to remove.
     ▸ Saves Brand.siteStructure on every change (debounced ~400ms).
     ▸ Needs ≥3 blocks to submit Day 3.

  4. RUN IT THROUGH GOOGLE STITCH
     ▸ Live-built Stitch prompt below the wireframe.
     ▸ "Copy prompt & open Stitch →" → copies + opens https://stitch.withgoogle.com in a new tab.
     ▸ She designs in Stitch externally (no link-back-and-save on Day 3).

  [Submit Day 3 →]  flips DayProgress, unlocks Day 4.
```

**Gate:** Day 2 must be COMPLETED. If not, redirect to `/day/2`.
**Lock state:** When Day 3 is COMPLETED, everything is read-only. The page shows a "Day 3 done" banner.

---

## 3. Data model

### Brand columns (existing + new)

| Column | Type | Day | Status |
|---|---|---|---|
| `siteFormat` | `String?` (enum: `"landing" \| "multipage" \| "app" \| "social"`) | 3 | ✅ already in schema |
| `siteStructure` | `Json?` | 3 | ✅ already migrated (this turn) — shape below |
| `siteUrl` | `String?` | 5 | ✅ already in schema — populated on Day 5 |

### `Brand.siteStructure` JSON shape

```ts
type SiteStructure = {
  brandKind: "product" | "community" | "service" | "event" | "creator" | null;
  blocks: Array<{
    id: string;                  // nanoid-style, client-generated
    type: WireframeBlockType;    // see palette catalog below
    props: { title?: string };   // user-editable section title
  }>;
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

### Starter stack (auto-seeded when she first picks brandKind)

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

She can edit / remove / reorder freely after.

### No new Artifact types on Day 3

Day 3 produces no uploaded files. The Stitch design lives in her Stitch tab externally. Day 4 will introduce artifacts for screenshots / deployed-site previews; Day 5 will store the final `Brand.siteUrl`.

---

## 4. Server actions

> ⚠️ **Superseded — see §0.** As shipped: there is **no `saveSiteFormatAction`**. The live actions are `saveSiteStructureAction`, `submitDay3Action`, plus `editDay3Action` and `redoDay3Action` (locked-state edit / start-over). `submitDay3Action` checks `brandKind` set + `blocks.length >= 3` only — it does **not** check `siteFormat`. The original spec below is kept for history.

All in `src/app/(app)/day/3/actions.ts`. Existing app conventions:
- All actions are `"use server"`, async, return `{ ok: true } | { error: string }` (or `{ url: string } | { error: string }` for uploads).
- All use Zod for input validation.
- All check session + `userType === "girl"`.
- All use `prisma.brand.upsert` so the first save on a new girl creates her brand row.

### `saveSiteFormatAction(format: unknown): Promise<Result>`

- Zod-validate `format` ∈ `["landing", "multipage", "app", "social"]`.
- Upsert `Brand.siteFormat`.
- Called when she taps a format card.

### `saveSiteStructureAction(payload: unknown): Promise<Result>`

- Zod-validate full structure: `{ brandKind: BrandKind | null, blocks: WireframeBlock[] }`.
- Each block: `{ id: string<=40, type: string<=40, props: { title?: string<=60 } }`.
- Max 40 blocks (sanity cap).
- Upsert `Brand.siteStructure`.
- Called from the wireframe builder on every change (debounced ~400ms client-side).

### `submitDay3Action(): Promise<Result>`

Sanity-check then flip DayProgress:
- Reject if `Brand.siteFormat` is null → `"Pick a site format first."`
- Reject if `Brand.siteStructure.brandKind` is null → `"Pick what kind of brand it is."`
- Reject if `Brand.siteStructure.blocks.length < 3` → `"Place at least 3 blocks on your wireframe."`
- Upsert `DayProgress(girlId, day=3)` to `status: "COMPLETED", completedAt: now`.

No Day 4 unlock logic needed — `getStageStatus(3, dayProgress)` already derives availability from Day 2 completion.

---

## 5. Google Stitch prompt builder (`buildStitchPrompt`)

Lives in `src/lib/day-3-types.ts` as a pure function:

```ts
// As shipped (see §0): no format arg — always emits a 3-page landing brief.
buildStitchPrompt(ctx: PromptContext, structure: SiteStructure): string
```

The prompt is a structured brief Google Stitch turns into a first-pass site mockup. Sections:

1. **BRAND** — name, tagline (if any), one-line description, audience, brand kind, why-it-exists story
2. **TONE & FEEL** — 3 tone chips + 3 feeling chips from Day 2
3. **COLOR PALETTE** — main + accent1 + accent2 hex, with instruction to use these AS the actual brand colors
4. **FORMAT** — one-liner explaining what to build based on `siteFormat`:
   - `landing` → "Build a single-page landing site — everything on one scrollable page."
   - `multipage` → "Build a multi-page website. The blocks below are SECTIONS of the home page; create matching dedicated pages for any block titled like a page (About, Products, Events, etc.)."
   - `app` → "Build an app prototype with 3–5 screens. Treat each block as a separate screen."
   - `social` → "Build a social media profile mockup — bio area on top, then content pillars as feed sections."
5. **STRUCTURE** — numbered list of her placed blocks, each as `N. [Label] — titled "[user title]": [helper]`
6. **VISUAL DIRECTION** — tone match, real placeholder copy (no Lorem ipsum), placeholder imagery that reads like a `[kind]` brand, mobile-first responsive, clean uncluttered
7. **DO NOT INCLUDE** — no Lorem ipsum, no off-brand colors, no generic SaaS hero unless tech-tool, no competing CTAs, no footer if `social`
8. **GOAL** — "Output a first-pass prototype I can iterate on in Stitch. Match the brand vibe, follow the structure exactly, use the listed colors."

Composed from `PromptContext` (the cross-day context object — already exists in `src/lib/prompt-builder/types.ts` and is populated by `buildPromptContext(girl)`).

---

## 6. Components needed

### `<WireframeBuilder>` (new)

`src/components/wireframe-builder/WireframeBuilder.{tsx,css}`

Props:
```ts
type Props = {
  blocks: WireframeBlock[];
  brandKind: BrandKind | null;
  disabled?: boolean;
  onChange: (next: WireframeBlock[]) => void;
};
```

Layout:
- Desktop: 2-col grid — canvas (1fr) + palette (280px sticky)
- Mobile: stacked vertically

Behavior:
- DnD via `@dnd-kit/core` (`DndContext`, `PointerSensor`, `KeyboardSensor`) + `@dnd-kit/sortable` (`SortableContext`, `useSortable`, `arrayMove`, `verticalListSortingStrategy`)
- Each stack item shows: index badge, drag handle, emoji, type label (small caps eyebrow), editable title (tap to edit), ✕ remove
- Palette filtered to `universal + brandKind`-matching items
- Tapping a palette item calls `onChange([...blocks, makeBlock(type)])`

Accessibility:
- `@dnd-kit/sortable` ships with `sortableKeyboardCoordinates` — keyboard reorder via space + arrows works out of the box
- Each control has an `aria-label`

### Reused components (already exist)

- `<StickerDeco variant="day" />` — page decoration
- `<Celebration>` — "Day 3 done!" overlay on submit success
- `useRayda()` — for setting the page's default Rayda message

---

## 7. Server page (`page.tsx`)

`src/app/(app)/day/3/page.tsx`:

1. `getSession()` → redirect `/login` if not a girl
2. Fetch girl with `{ brand, dayProgress, artifacts }`
3. Gate checks (in order):
   - `Day 0` completed? else `redirect("/drop")`
   - `getStageStatus(3, dayProgress)` !== `"locked"`? else `redirect("/journey")`
   - `Day 2` completed? else `redirect("/day/2")`
4. Hydrate from DB:
   - `colors` from `Brand.brandColors`
   - `tone` from `Brand.tone` (top 3)
   - `brandName` via `deriveBrandName({ name, description })`
   - `vibeImage`, `logo2D` from artifacts
   - `siteFormat` from `Brand.siteFormat`
   - `siteStructure` from `Brand.siteStructure` — defensive parse, fall back to `EMPTY_SITE_STRUCTURE`
   - `ctx` from `buildPromptContext(girl)`
5. Render `<Day3View>` with all hydrated props
6. `isLocked = day3.status === "COMPLETED"`

---

## 8. Client view (`view.tsx`)

`src/app/(app)/day/3/view.tsx`:

State:
```ts
const [siteFormat, setSiteFormat] = useState<SiteFormat | null>(initial)
const [brandKind, setBrandKind] = useState<BrandKind | null>(initial)
const [blocks, setBlocks] = useState<WireframeBlock[]>(initial)
const [savingFormat, startSaveFormat] = useTransition()
const [savingStructure, startSaveStructure] = useTransition()
const [submitting, startSubmit] = useTransition()
const [stitchCopied, setStitchCopied] = useState(false)
const [error, setError] = useState<string | null>(null)
const [showCelebration, setShowCelebration] = useState(false)
```

Behavior:
- Format pick → immediate `saveSiteFormatAction`, state update is optimistic
- BrandKind pick → state update, debounced save (covered by structure save effect)
- First brandKind pick on empty stack → seed `starterBlocks(format, kind)` into state
- Effect on `[brandKind, blocks]` change: debounce 400ms → `saveSiteStructureAction({brandKind, blocks})`
- Stitch prompt: `useMemo(() => buildStitchPrompt(ctx, format, {brandKind, blocks}), [...])`
- "Copy prompt & open Stitch" → `navigator.clipboard.writeText(stitchPrompt)` + `window.open("https://stitch.withgoogle.com", "_blank")`
- Submit → `submitDay3Action()` → on `ok`, show `<Celebration>` → on close, `router.refresh()`

Gating between blocks:
- Block 2 only renders if `siteFormat`
- Block 3 only renders if `siteFormat && brandKind`
- Block 4 only renders if `siteFormat && brandKind && blocks.length > 0`
- Submit button only renders if `!isLocked`, only enabled when `submitReady = siteFormat && brandKind && blocks.length >= 3`
- Locked banner shows if `isLocked`

---

## 9. Visual language

Match Day 2's pattern exactly — Sarah's V3 design tokens, pink moodboard palette:

- Numbered block cards (`d3-block`, `d3-block-head`, `d3-block-n`, `d3-block-title`) — same shape as `d2-block-*`
- Card grid for format / brand kind picks (`d3-card-grid`, `d3-card`) — chunky cream cards, scale-on-press, pink gradient when picked
- Prompt preview (`d3-preview`, `d3-preview-body`) — cream box, monospace, max-height scroll
- `v3-glossy` primary CTA, `v3-soft-btn` secondary
- Recap row at top: vibe image + brand name + tone + 3 color swatches + 2D logo thumbnail
- Hand font (`var(--font-hand)`) for helper text in Rayda's voice
- Display font (`var(--font-display)`) for titles

Wireframe builder visuals:
- Canvas: dashed pink border, cream background — reads as a "scratch pad"
- Palette: white card with pink-tinted items for brand-kind-conditional blocks (subtle visual distinction from universal)
- Stack item: white card, pink index badge, grab cursor on drag handle, small emoji + uppercase eyebrow + editable title

---

## 10. New dependencies

Already installed this session:

- `@dnd-kit/core` — DnD primitives (~10kb gzip)
- `@dnd-kit/sortable` — sortable list helpers (~6kb gzip)

Both MIT, accessibility-first (keyboard reorder out of the box), no native bindings. Sarah approved.

---

## 11. Rayda voice (intro message)

The page sets a default Rayda message via `useRayda().setPageDefault(...)`:

> "Day 3. You're building the real thing now. Pick a format, pick a brand kind, stack your blocks — then Stitch turns it into a first draft."

Matches her established voice — tight, second person, imperative, no exclamations, no "amazing".

---

## 12. Celebration copy (on submit success)

```
Title:   Day 3 done!
Body:    The foundation is real. Tomorrow we push it live on Replit.
CTA:     See your journey
CTA →:   /journey
```

---

## 13. Out of scope for Day 3 (handled later)

- ❌ Saving the Stitch design URL back into the portal — Stitch is external, no automatic link-back. Day 4 covers the Replit deploy.
- ❌ Per-block copy / imagery editing — that's Day 4 (Replit content arc).
- ❌ Live preview of the wireframe rendered as a real page — too much for Day 3 MVP. Maybe Phase 6 polish.
- ❌ Reordering by typing block numbers (keyboard shortcut) — `@dnd-kit` already handles keyboard reorder, no extra UI needed.
- ❌ Real-time multi-girl collaboration on a squad's wireframe — solo per girl.

---

## 14. Open questions for Sarah

1. **Stitch link timing** — should the "Copy prompt & open Stitch" CTA also require she's placed ≥3 blocks (same gate as Submit)? Or let her preview the prompt + open Stitch with whatever's there?
2. **Starter stack on/off** — auto-seed (Hero/About/kind-block/CTA/Footer) when she first picks brandKind, OR empty canvas she fills from scratch? Currently spec says auto-seed.
3. **"Social" format edge case** — does the wireframe builder still apply to "social presence" choice? Maybe social skips the wireframe and goes straight to a "profile bio + 3 content pillars" form? Currently spec uses the same builder for all 4 formats.
4. **Stitch availability in Kuwait** — Google Stitch is invite-only in some regions. Test that camp WiFi can reach `stitch.withgoogle.com` before Day 3.
5. **Off-line fallback** — if Stitch is down / unavailable, is there a Plan B (Lovable, v0.dev, manual code)? Currently spec assumes Stitch works.

---

## 15. Files Claude Code should create/modify

### Already-existing context (read-only)

- `src/lib/day-2-types.ts` — for `ColorPalette`, `deriveBrandName`
- `src/lib/prompt-builder/types.ts` + `build-context.ts` — for `PromptContext` (already updated this turn to know about `siteStructure`)
- `src/lib/stages.ts` — for `getStageStatus`
- `src/components/celebration/Celebration.tsx`
- `src/components/sticker-deco/StickerDeco.tsx`
- `src/components/rayda-context.tsx` (`useRayda`)
- `prisma/schema.prisma` — `Brand.siteStructure` column already added

### To create

| File | Purpose |
|---|---|
| `src/lib/day-3-types.ts` | Types, palette catalog, `availablePalette`, `starterBlocks`, `buildStitchPrompt`, `EMPTY_SITE_STRUCTURE`, `makeBlock`, `paletteItemFor` |
| `src/components/wireframe-builder/WireframeBuilder.tsx` | DnD builder component |
| `src/components/wireframe-builder/WireframeBuilder.css` | DnD styles |
| `src/app/(app)/day/3/page.tsx` | Server component — gates + hydration |
| `src/app/(app)/day/3/view.tsx` | Client view — Blocks 1–4 + submit |
| `src/app/(app)/day/3/actions.ts` | `saveSiteFormatAction`, `saveSiteStructureAction`, `submitDay3Action` |
| `src/app/(app)/day/3/day3.css` | Page-specific styles (mirror d2-* shape) |

(All of these were also drafted in this session before the pivot — Claude Code can use them as a starting point or rewrite from this PRD.)

### Don't forget

- `npm install` if `@dnd-kit/*` aren't already in `node_modules`
- `npx prisma generate` if the Prisma client doesn't know about `siteStructure`
- Verify Day 4 + Day 5 routes exist as stubs (redirect to `/journey`) so the journey map doesn't 404

---

## 16. What this session (Sarah's content collaborator) will keep in mind

When asked to generate Day 3 content (lesson copy, Rayda lines, slide briefs, instructor notes, evaluation rubrics, etc.) I'll align with this PRD:

- **Format pick first, brand kind second** — that's the conceptual order
- **Wireframe sketch happens on the physical brandbook BEFORE the portal** — content should remind girls to flip to their brandbook for that step
- **Stitch is the AI partner on Day 3** — same pattern as Day 2's Gemini for the logo. Rayda voice references the tool by name and frames it as a partner, not magic.
- **Day 3 ends with a first-pass design she can SEE, even if rough** — content should set that expectation (no perfectionism, "ugly first")
- **Day 4 = push live on Replit, Day 5 = polish** — Day 3 closing copy should foreshadow Day 4 ("tomorrow we push it live") without leaking Day 4's specifics
- **5 brand kinds: product / community / service / event / creator** — content examples should rotate across these so no girl feels left out
