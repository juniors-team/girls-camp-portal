# Day 4 — Ship It · PRD

**Stage:** 3 · Production (Days 3, 4, 5)
**Day role:** Take the Stitch design from Day 3 → push it live on Replit → claim a working URL + screenshot.
**Status:** Spec only — to be built by Claude Code. Parallels [`DAY_3_PRD.md`](./DAY_3_PRD.md) — reuse Day 3 conventions wherever possible.

---

## 1. Why this day exists

Day 3 ended with a Stitch design she could see. Day 4 turns it into a thing the world can open. By end of Day 4 she leaves with:

- A working **Replit project** (her code, deployed)
- A **live URL draft** (saved as `Brand.siteUrlDraft`)
- A **screenshot of her homepage** (saved as Artifact `type='site-screenshot'`)

> **Framing for content/Rayda:** *"A design is a promise. Today you keep it."*

Day 5 will then polish the site based on real human observation + lock the final URL into `Brand.siteUrl`.

---

## 2. The girl's flow on Day 4

Single route: `/day/4` (no sub-pages).

```
[recap row: brand name · vibe · colors · 2D logo · Day 3 Stitch prompt preview (collapsible)]

  STEP 0. RECAP YOUR DESIGN
     ▸ Show her Day 3 wireframe (read-only block stack) + the Stitch prompt she copied yesterday.
     ▸ "Re-open your Stitch design from yesterday →" CTA: opens https://stitch.withgoogle.com in new tab.
     ▸ No data input here — just orientation.

  STEP 1. EXPORT CODE FROM STITCH
     ▸ 3-step micro-instructions (mirror reference deck pattern):
        1. In Stitch, click "Export"
        2. Click "Select All" (selects all screens)
        3. Click "Code to Clipboard" → "Copy"
     ▸ Static visuals — no data binding.

  STEP 2. OPEN REPLIT
     ▸ "Open Replit →" CTA: opens https://replit.com in new tab.
     ▸ Micro-instructions: sign up with Google (no portal account creation in our system).
     ▸ "I'm signed in" checkbox toggles the next block visible.

  STEP 3. PROMPT REPLIT AGENT
     ▸ Auto-generated Replit Agent prompt — assembled from her brand context + Day 3 structure.
     ▸ Live preview on the right. Same pattern as Day 3 Stitch prompt builder.
     ▸ "Copy prompt →" copies to clipboard (no auto-open — she's already on Replit).
     ▸ Instructional aside: "Paste your Stitch code first, THEN paste this prompt below it. Replit Agent reads both."

  STEP 4. PUBLISH + GET YOUR URL
     ▸ Single input: "Paste your Replit URL here" (Brand.siteUrlDraft)
     ▸ Validate http/https + .replit.app or .replit.dev domain (warn if not, don't hard-block — some custom URLs valid)
     ▸ As soon as URL is pasted: auto-iframe preview below the input (responsive, lazy-loaded, ~600px tall)
     ▸ Optional "I can't see it" note: if iframe doesn't load, show "Some sites block embeds. Open in new tab →" link.

  STEP 5. CAPTURE SCREENSHOT
     ▸ File upload: "Upload a screenshot of your homepage"
     ▸ Accepts: png, jpg, webp (max 5MB)
     ▸ Saves as Artifact(day=4, type='site-screenshot', url=storage_path, metadata={siteUrl})
     ▸ Preview thumbnail after upload.

  [Submit Day 4 →]  flips DayProgress(day=4)='COMPLETED', unlocks Day 5.
```

**Gate:** Day 3 must be COMPLETED. If not, redirect to `/day/3`.
**Lock state:** When Day 4 is COMPLETED, page is read-only with "Day 4 done" banner. Step 5 thumbnail + Step 4 URL remain visible.

---

## 3. Data model

### Brand columns (new on Day 4)

| Column | Type | Day | Status |
|---|---|---|---|
| `siteUrlDraft` | `String?` | 4 | NEW — add migration |

(`siteUrl` already exists, populated on Day 5 after polish.)

### Artifact rows

New type: `'site-screenshot'`.

```ts
Artifact {
  girlId: number
  day: 4
  type: "site-screenshot"
  url: string             // storage path
  metadata: {
    siteUrl: string       // mirror of Brand.siteUrlDraft at upload time
  }
}
```

One per girl per day (max). Re-upload replaces the previous row.

---

## 4. Server actions

All in `src/app/(app)/day/4/actions.ts`. Follow Day 3 conventions:
- `"use server"`, async, return `{ ok: true } | { error: string }`
- Zod for input validation
- Session check + `userType === "girl"`
- `prisma.brand.upsert`

### `saveSiteUrlDraftAction(url: unknown): Promise<Result>`

- Zod-validate `url` as string, max 500 chars, must start with `http://` or `https://`
- Upsert `Brand.siteUrlDraft`
- Called when she pastes URL in Step 4 (debounced ~500ms client-side)

### `uploadSiteScreenshotAction(formData: FormData): Promise<{url: string} | {error: string}>`

- Accepts file from FormData
- Validate: image/* MIME, max 5MB
- Save to local volume (existing storage helper)
- Upsert Artifact row (girlId, day=4, type='site-screenshot') — replaces existing row of same key
- Return `{ url: storage_path }`

### `submitDay4Action(): Promise<Result>`

Sanity-check then flip DayProgress:
- Reject if `Brand.siteUrlDraft` is null → `"Paste your Replit URL first."`
- Reject if no Artifact(day=4, type='site-screenshot') for this girl → `"Upload a screenshot before you submit."`
- Upsert `DayProgress(girlId, day=4)` to `status: "COMPLETED", completedAt: now`.

---

## 5. Replit Agent prompt builder (`buildReplitPrompt`)

Lives in `src/lib/day-4-types.ts` as a pure function:

```ts
buildReplitPrompt(ctx: PromptContext, structure: SiteStructure): string
```

The prompt assumes she's already pasted the Stitch-exported code into Replit. This prompt is the SECOND paste — she paste it BELOW her code so Replit Agent reads them together.

Structure of the assembled prompt:

1. **CONTEXT** — *"I just pasted code from Google Stitch above. It's a first-pass design for my brand. I need you to make it run as a real, deployable site on Replit."*
2. **BRAND** — name, tagline, one-line description, audience, brand kind (same fields used in Day 3 Stitch prompt — pull from `ctx`)
3. **VISUAL GUARDRAILS** — colors (main + accent1 + accent2), tone chips, feeling chips — *"Don't change these — they ARE the brand."*
4. **WHAT THE SITE NEEDS TO DO** — list her placed blocks from `structure.blocks` as functional requirements, e.g.:
   - *"Hero section titled 'Welcome to Soft Bloom'"*
   - *"About section titled 'About us' — copy I'll edit later"*
   - *"Product grid titled 'Shop the collection' — placeholder products OK"*
5. **DEPLOY TARGET** — *"Make it run with `Run`. Give me a single public URL I can share. Use Replit's web hosting — no custom domain needed."*
6. **DO NOT** — *don't add fake reviews, don't invent contact info, don't use Lorem ipsum, don't change my color palette, don't add tracking scripts.*
7. **WHEN YOU'RE DONE** — *"Reply with: (1) the live URL, (2) one sentence on what you changed from the Stitch code, (3) one thing I should test first."*

Composed from `PromptContext` + `SiteStructure` (both already exist after Day 3).

---

## 6. Components needed

### `<SiteUrlInput>` (new)

`src/components/site-url-input/SiteUrlInput.{tsx,css}`

Props:
```ts
type Props = {
  value: string | null;
  disabled?: boolean;
  onChange: (next: string) => void;
};
```

Behavior:
- Single text input with `http://` placeholder
- Debounced onChange (500ms) → triggers `saveSiteUrlDraftAction` via parent callback
- Validates http/https on blur (gentle inline error message, not blocking)
- Below the input: a 600px-tall iframe with the URL loaded (lazy mount after URL passes validation)
- Fallback link "Open in new tab" rendered always (some sites block embedding)

### `<SiteScreenshotUploader>` (new)

`src/components/site-screenshot-uploader/SiteScreenshotUploader.{tsx,css}`

Props:
```ts
type Props = {
  current: { url: string } | null;
  disabled?: boolean;
  onUploaded: (url: string) => void;
};
```

Behavior:
- File input restricted to image/*, max 5MB client-side
- Calls `uploadSiteScreenshotAction(formData)`
- Shows thumbnail of current upload (if any) — replaces on re-upload
- Loading + error states

### Reused components (already exist)

- `<StickerDeco variant="day" />`
- `<Celebration>` — "Day 4 done!" overlay
- `useRayda()` — page default message
- `<WireframeBuilder>` (in disabled/read-only mode for Step 0 recap)

---

## 7. Server page (`page.tsx`)

`src/app/(app)/day/4/page.tsx`:

1. `getSession()` → redirect `/login` if not a girl
2. Fetch girl with `{ brand, dayProgress, artifacts }`
3. Gate checks (in order):
   - Day 0 completed? else `redirect("/drop")`
   - `getStageStatus(3, dayProgress)` !== `"locked"`? else `redirect("/journey")`
   - Day 3 completed? else `redirect("/day/3")`
4. Hydrate from DB:
   - All Day 3 fields (siteFormat, siteStructure, brandColors, tone, etc.) for the recap
   - `siteUrlDraft` from `Brand.siteUrlDraft`
   - `siteScreenshot` from artifacts where day=4 && type='site-screenshot' (latest)
   - `ctx` from `buildPromptContext(girl)`
5. Render `<Day4View>` with all hydrated props
6. `isLocked = day4.status === "COMPLETED"`

---

## 8. Client view (`view.tsx`)

`src/app/(app)/day/4/view.tsx`:

State:
```ts
const [signedIntoReplit, setSignedIntoReplit] = useState(false)  // local-only, not persisted
const [siteUrlDraft, setSiteUrlDraft] = useState<string | null>(initial)
const [siteScreenshot, setSiteScreenshot] = useState<{url: string} | null>(initial)
const [savingUrl, startSaveUrl] = useTransition()
const [uploading, startUpload] = useTransition()
const [submitting, startSubmit] = useTransition()
const [replitPromptCopied, setReplitPromptCopied] = useState(false)
const [error, setError] = useState<string | null>(null)
const [showCelebration, setShowCelebration] = useState(false)
```

Behavior:
- Step 0 recap renders disabled `<WireframeBuilder>` showing Day 3 blocks (read-only)
- "Re-open Stitch design" CTA → `window.open("https://stitch.withgoogle.com", "_blank")`
- "Open Replit" CTA → `window.open("https://replit.com", "_blank")`
- Replit prompt built via `useMemo(() => buildReplitPrompt(ctx, siteStructure), [...])`
- "Copy Replit Agent prompt" → `navigator.clipboard.writeText(replitPrompt)`, sets `replitPromptCopied` true for 3s
- URL input debounced 500ms → `saveSiteUrlDraftAction`
- Screenshot uploader calls `uploadSiteScreenshotAction`, updates local state on success
- Submit → `submitDay4Action()` → on `ok`, show `<Celebration>` → on close, `router.refresh()`

Gating between steps:
- Step 1 always rendered after Step 0
- Step 2 always rendered after Step 1
- Step 3 only renders if `signedIntoReplit === true`
- Step 4 always rendered after Step 3
- Step 5 only renders if `siteUrlDraft` is a valid URL
- Submit button only renders if `!isLocked`, only enabled when `submitReady = siteUrlDraft && siteScreenshot`
- Locked banner shows if `isLocked`

---

## 9. Visual language

Match Day 3 patterns:
- Numbered block cards (`d4-block`, `d4-block-head`, `d4-block-n`, `d4-block-title`) — same shape as `d3-block-*`
- Tool-CTA buttons (`v3-glossy` primary for "Copy prompt", `v3-soft-btn` secondary for tool-open)
- Iframe preview — pink dashed border, cream background scaffold while loading
- Screenshot thumbnail — chunky 2px charcoal border + 4px offset shadow per design system
- Recap row at top: vibe image + brand name + tone + 3 color swatches + 2D logo thumbnail + collapsible Day 3 Stitch prompt
- Hand font for helper text
- Display font for titles

---

## 10. New dependencies

None expected. Iframe is native HTML. File upload uses existing `<form>` + server action pattern. Clipboard API is native.

If iframe blocking ends up being a problem, may add `react-frame-component` later — but start without it.

---

## 11. Rayda voice (intro message)

```
Day 4. A design is a promise. Today you keep it. Stitch gave you the look — now Replit gives you the URL.
```

Tone B (Coach). Imperative. Short. No exclamations.

---

## 12. Celebration copy (on submit success)

```
Title:   Day 4 done!
Body:    You shipped. Real URL. Anyone can open it.
CTA:     See your journey
CTA →:   /journey
```

---

## 13. Out of scope for Day 4 (handled later)

- ❌ Real-time iframe interaction tracking (clicks, time on site) — too much for Day 4 MVP
- ❌ Mobile preview toggle on iframe — Day 5 polish if time
- ❌ Auto-screenshot capture via headless browser — manual upload only
- ❌ Custom domain (CNAME / brand.com) — out of scope for camp
- ❌ Saving the Replit project URL separately from the live URL — just the live URL matters

---

## 14. Open questions for Sarah

1. **iframe domain CSP** — Replit-hosted sites: do they allow embedding by default? Test before camp. Plan B is the "Open in new tab" link, which we render anyway.
2. **Screenshot upload size** — 5MB cap reasonable? Phone screenshots run ~2–4MB typically. Bump to 10MB if needed.
3. **Replit Agent reliability** — does Replit Agent always produce a working deploy? If it stalls / fails, what's the recovery flow? Maybe Step 4 needs a "I'm stuck, help" button that shows a fallback (manual code edit + a counselor escalation).
4. **"Sign into Replit" gate** — is the self-attestation checkbox enough, or do we need a Replit OAuth check? OAuth is heavier; checkbox is faster and probably fine for the camp context.
5. **Replit free-tier limits** — Replit limits free deploys; verify ~50 simultaneous girls don't blow the limit. If they do, may need a shared org account.

---

## 15. Files Claude Code should create/modify

### Already-existing context (read-only)

- `src/lib/day-3-types.ts` — for `SiteStructure`, `WireframeBlock`, `WireframeBlockType`
- `src/lib/prompt-builder/types.ts` + `build-context.ts` — for `PromptContext`
- `src/lib/stages.ts` — for `getStageStatus`
- `src/components/celebration/Celebration.tsx`
- `src/components/sticker-deco/StickerDeco.tsx`
- `src/components/rayda-context.tsx`
- `src/components/wireframe-builder/WireframeBuilder.tsx` (used in read-only mode for Step 0)
- `prisma/schema.prisma` — needs `Brand.siteUrlDraft` column added (migration)

### To create

| File | Purpose |
|---|---|
| `src/lib/day-4-types.ts` | Types + `buildReplitPrompt` pure function |
| `src/components/site-url-input/SiteUrlInput.tsx` + `.css` | URL input + iframe preview |
| `src/components/site-screenshot-uploader/SiteScreenshotUploader.tsx` + `.css` | Screenshot upload + thumbnail |
| `src/app/(app)/day/4/page.tsx` | Server component — gates + hydration |
| `src/app/(app)/day/4/view.tsx` | Client view — Steps 0–5 + submit |
| `src/app/(app)/day/4/actions.ts` | `saveSiteUrlDraftAction`, `uploadSiteScreenshotAction`, `submitDay4Action` |
| `src/app/(app)/day/4/day4.css` | Page-specific styles (mirror d3-* shape) |

### Don't forget

- `npx prisma migrate dev` for `siteUrlDraft` column
- `npx prisma generate`
- Verify Day 5 route stub exists (redirect to /journey) so journey map doesn't 404

---

## 16. What this session keeps in mind when generating Day 4 content

- **Day 4 framing: "promise → kept"** — Rayda's voice references Day 3's design as the promise and Day 4 as fulfillment
- **Replit Agent is the AI partner on Day 4** — same pattern as Stitch on Day 3
- **Stitch-export → Replit-paste is a 2-step copy** — content must make this very explicit. Most failure mode = girl forgets to paste her Stitch code FIRST, then pastes the Replit prompt and gets nothing
- **The live URL moment is the WIN** — content should pause and name it: *"That's a real link. Anyone in Kuwait can open it right now."*
- **Day 5 = polish + lock** — Day 4 closing copy foreshadows Day 5 ("tomorrow we test it on a real person and pick one fix") without leaking Day 5's specifics
- **Brand kinds rotate in examples** — same rule as Day 3
