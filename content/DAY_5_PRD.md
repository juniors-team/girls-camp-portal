# Day 5 — Polish · PRD

**Stage:** 3 · Production (Days 3, 4, 5) — **closes Stage 3.**
**Day role:** Test the live site on a real person, capture observations, pick ONE fix, re-deploy, lock the final URL into `Brand.siteUrl`.
**Status:** Spec only — to be built by Claude Code. Parallels [`DAY_3_PRD.md`](./DAY_3_PRD.md) and [`DAY_4_PRD.md`](./DAY_4_PRD.md) — reuse those conventions wherever possible.

---

## 1. Why this day exists

Day 4 produced a live URL. But "live" ≠ "good." Day 5 is the only day in Stage 3 where she learns the most important production move: **let someone else use your thing, watch silently, then fix one thing.**

By end of Day 5 she leaves with:

- **Observation notes** from a real squad-mate or family member using her site (saved as `Brand.siteObservations`)
- **One specific fix** she identified and implemented (saved as `Brand.oneFix`)
- A **locked final URL** (`Brand.siteUrl`) — the official link she'll share at Demo Day
- Stage 3 complete · Stage 4 (Marketing) unlocked

> **Framing for content/Rayda:** *"Testing your thing on someone else is not optional. It's how you find out if you actually kept your promise."*

---

## 2. The girl's flow on Day 5

Single route: `/day/5` (no sub-pages).

```
[recap row: brand name · vibe · colors · 2D logo · Day 4 URL + thumbnail]

  STEP 0. OPEN YOUR LIVE SITE
     ▸ Embedded iframe showing her Day 4 URL (reuse <SiteUrlInput> in read-only/display mode).
     ▸ "Open in new tab →" link.
     ▸ No data input. Just orientation.

  STEP 1. INVITE A REAL HUMAN
     ▸ Rayda instruction: "Get a squad-mate, a counselor, or your parent. They need to be next to you. They open your site on THEIR device. You don't help them. You don't explain. You watch."
     ▸ Self-attestation toggle: "Someone's here, opening my site"
     ▸ Next block only unlocks when toggle is on.

  STEP 2. OBSERVATIONS (3 prompts, free text)
     ▸ Field A — "What did they tap first?" (text, max 200)
        Helper: "That's what stands out most. Is it what you intended?"
     ▸ Field B — "Where did they get stuck or confused?" (text, max 300)
        Helper: "That's your next fix. Be specific — which button, which page, which moment."
     ▸ Field C — "What surprised you about how they used it?" (text, max 300)
        Helper: "Surprises are gold. Even small ones."
     ▸ Saves to Brand.siteObservations on debounce (~500ms).
     ▸ All 3 required to advance.

  STEP 3. PICK ONE FIX
     ▸ Rayda instruction: "One. Not three. The biggest thing you noticed — what are you going to change?"
     ▸ Single text field — "What will you change?" (text, max 300)
     ▸ Helper: "Specific. Not 'make it better.' Like 'move the contact button to the top' or 'change the homepage headline.'"
     ▸ Saves to Brand.oneFix on debounce.

  STEP 4. MAKE THE FIX IN REPLIT
     ▸ "Open Replit →" CTA (opens replit.com in new tab).
     ▸ Rayda micro-prompt for fixing in Replit Agent:
        "I want to change one thing: [oneFix]. Update the code so this is fixed. Show me the change. Keep everything else exactly the same. Re-run."
     ▸ "Copy fix prompt →" copies to clipboard.

  STEP 5. PASTE YOUR FINAL URL
     ▸ Input: "Paste your updated live URL"
     ▸ Pre-filled from Brand.siteUrlDraft (Day 4) — she can confirm same or paste a new one if Replit gave her a new URL.
     ▸ Iframe preview reloads on URL change.
     ▸ Saves to Brand.siteUrl (THE official one).

  STEP 6. (OPTIONAL) UPLOAD A NEW SCREENSHOT
     ▸ "Want to update your screenshot? Upload a new one."
     ▸ Saves as Artifact(day=5, type='site-screenshot', metadata={siteUrl, isFinal: true}).
     ▸ Doesn't replace the Day 4 screenshot — coexists.
     ▸ Not required for submit.

  [Submit Day 5 →]  flips DayProgress(day=5)='COMPLETED', flips Stage 3 to done in derived state, unlocks Stage 4 (Marketing).
```

**Gate:** Day 4 must be COMPLETED. If not, redirect to `/day/4`.
**Lock state:** When Day 5 is COMPLETED, page is read-only with "Stage 3 done" banner — special wording because Day 5 closes the whole stage.

---

## 3. Data model

### Brand columns (new on Day 5)

| Column | Type | Day | Status |
|---|---|---|---|
| `siteObservations` | `Json?` | 5 | NEW — add migration |
| `oneFix` | `String?` | 5 | NEW — add migration |
| `siteUrl` | `String?` | 5 | ✅ already in schema — populated here for the first time |

### `Brand.siteObservations` JSON shape

```ts
type SiteObservations = {
  tappedFirst: string;    // max 200
  gotStuck: string;       // max 300
  surprise: string;       // max 300
  observedAt: string;     // ISO timestamp, written when first saved
};
```

### Artifact rows

Optional new screenshot saved as `Artifact(day=5, type='site-screenshot', metadata={siteUrl, isFinal: true})`. Coexists with the Day 4 screenshot — admin views show both ("draft" and "final").

---

## 4. Server actions

All in `src/app/(app)/day/5/actions.ts`. Same conventions as Day 3 / Day 4.

### `saveSiteObservationsAction(payload: unknown): Promise<Result>`

- Zod-validate `{ tappedFirst: string<=200, gotStuck: string<=300, surprise: string<=300 }`
- On first save, set `observedAt` to `new Date().toISOString()`. On subsequent saves, preserve existing `observedAt`.
- Upsert `Brand.siteObservations`.
- Called from observation form on debounce ~500ms.

### `saveOneFixAction(fix: unknown): Promise<Result>`

- Zod-validate `fix` as string, max 300 chars.
- Upsert `Brand.oneFix`.
- Called from Step 3 input on debounce ~500ms.

### `saveFinalSiteUrlAction(url: unknown): Promise<Result>`

- Zod-validate `url` as string, max 500, must start with http:// or https://.
- Upsert `Brand.siteUrl` (the official one).
- Called from Step 5 input on debounce ~500ms.

### `uploadFinalScreenshotAction(formData: FormData)`

Same shape as `uploadSiteScreenshotAction` from Day 4 but creates Artifact(day=5, type='site-screenshot', metadata.isFinal=true).

### `submitDay5Action(): Promise<Result>`

Sanity-check then flip DayProgress:
- Reject if `Brand.siteObservations` is null or any of its 3 fields blank → `"Fill in all 3 observations first."`
- Reject if `Brand.oneFix` is null → `"Pick one fix you'll make."`
- Reject if `Brand.siteUrl` is null → `"Paste your final URL."`
- Upsert `DayProgress(girlId, day=5)` to `status: "COMPLETED", completedAt: now`.
- Stage 3 derived-completion check happens automatically via `getStageStatus(3, dayProgress)` (which considers Days 3, 4, 5).

---

## 5. Re-fix Replit prompt builder (`buildFixPrompt`)

Lives in `src/lib/day-5-types.ts` as a pure function:

```ts
buildFixPrompt(ctx: PromptContext, oneFix: string): string
```

Much simpler than Day 3/4 prompts — single-purpose:

```
I want to change one thing on my site: [oneFix].

Update the code so this is fixed. Keep everything else exactly the same — same colors, same structure, same content. Don't redesign anything else.

When you're done, give me:
(1) the live URL
(2) one sentence on exactly what changed
(3) confirmation that nothing else moved
```

Brand context is pulled from `ctx` only as a footer reference (*"For context, this site is for [brand.name] — [brand.description] for [audience]."*) so the agent doesn't accidentally redesign.

---

## 6. Components needed

### `<ObservationForm>` (new)

`src/components/observation-form/ObservationForm.{tsx,css}`

Props:
```ts
type Props = {
  value: SiteObservations | null;
  disabled?: boolean;
  onChange: (next: SiteObservations) => void;
};
```

Behavior:
- 3 stacked text areas with labels (A, B, C) — pink-bordered, hand font for helper text
- Each textarea independent — local state per field
- Calls `onChange` on debounce (500ms)
- Char-count chip in bottom-right of each textarea

### `<StageDoneBanner>` (new)

`src/components/stage-done-banner/StageDoneBanner.{tsx,css}`

Special celebratory banner shown when Day 5 closes and Stage 3 transitions to done. Larger / more prominent than the regular "Day N done" banner.

Props:
```ts
type Props = {
  stageNumber: number;  // 3 for Day 5
  nextStageName: string; // "Marketing" for Stage 4
};
```

### Reused components (already exist)

- `<SiteUrlInput>` (Day 4) — used in Step 0 (read-only display) AND Step 5 (editable for final URL)
- `<SiteScreenshotUploader>` (Day 4) — used in Step 6 (optional)
- `<StickerDeco variant="day" />`
- `<Celebration>` — "Stage 3 done!" overlay (use new prop / variant for stage-level celebration)
- `useRayda()` — page default message

---

## 7. Server page (`page.tsx`)

`src/app/(app)/day/5/page.tsx`:

1. `getSession()` → redirect `/login` if not a girl
2. Fetch girl with `{ brand, dayProgress, artifacts }`
3. Gate checks (in order):
   - Day 0 completed? else `redirect("/drop")`
   - `getStageStatus(3, dayProgress)` !== `"locked"`? else `redirect("/journey")`
   - Day 4 completed? else `redirect("/day/4")`
4. Hydrate from DB:
   - Day 4 fields (siteUrlDraft, day-4 screenshot) for the Step 0 recap
   - All Day 3 fields for the top recap row
   - `siteObservations` from `Brand.siteObservations` (defensive parse)
   - `oneFix` from `Brand.oneFix`
   - `siteUrl` from `Brand.siteUrl` (initially null on first visit)
   - `finalScreenshot` from artifacts where day=5 (latest)
   - `ctx` from `buildPromptContext(girl)`
5. Render `<Day5View>`
6. `isLocked = day5.status === "COMPLETED"`

---

## 8. Client view (`view.tsx`)

`src/app/(app)/day/5/view.tsx`:

State:
```ts
const [observerHere, setObserverHere] = useState(false)  // local-only
const [observations, setObservations] = useState<SiteObservations | null>(initial)
const [oneFix, setOneFix] = useState<string | null>(initial)
const [finalSiteUrl, setFinalSiteUrl] = useState<string | null>(initial ?? siteUrlDraft)
const [finalScreenshot, setFinalScreenshot] = useState<{url: string} | null>(initial)
const [submitting, startSubmit] = useTransition()
const [fixPromptCopied, setFixPromptCopied] = useState(false)
const [error, setError] = useState<string | null>(null)
const [showCelebration, setShowCelebration] = useState(false)
```

Behavior:
- Step 0 renders read-only iframe of `siteUrlDraft` from Day 4
- Step 1 attestation toggle (local-only, not persisted)
- Step 2 `<ObservationForm>` — debounced save to `saveSiteObservationsAction`
- Step 3 oneFix text input — debounced save to `saveOneFixAction`
- Step 4 fix-prompt: `useMemo(() => buildFixPrompt(ctx, oneFix ?? ""), [...])`
- "Copy fix prompt" → `navigator.clipboard.writeText`, sets `fixPromptCopied` true for 3s
- "Open Replit" → `window.open("https://replit.com", "_blank")`
- Step 5 final URL input — debounced save to `saveFinalSiteUrlAction`
- Step 6 (optional) screenshot upload via `uploadFinalScreenshotAction`
- Submit → `submitDay5Action()` → on `ok`, show `<StageDoneBanner>` via `<Celebration>` with stage variant → on close, `router.refresh()`

Gating between steps:
- Step 1 always renders after Step 0
- Step 2 only renders if `observerHere === true`
- Step 3 only renders if all 3 observations filled
- Step 4 always renders after Step 3 (if oneFix has any value)
- Step 5 always renders after Step 4
- Step 6 always renders (optional)
- Submit button only renders if `!isLocked`, only enabled when `submitReady = allObservationsFilled && oneFix && finalSiteUrl`
- Locked banner shows if `isLocked` — uses "Stage 3 done" wording instead of "Day 5 done"

---

## 9. Visual language

Match Day 4 patterns:
- Numbered block cards (`d5-block`, `d5-block-head`, `d5-block-n`, `d5-block-title`)
- Reused tool CTA buttons (`v3-glossy`, `v3-soft-btn`)
- ObservationForm: 3 stacked pink-bordered textareas, hand-font helpers, cream backgrounds
- StageDoneBanner: larger than regular celebration, special copy, sparkle decoration via existing `<StickerDeco>` with a new `variant="stage-done"`
- Recap row at top: vibe + brand name + tone + colors + 2D logo + Day 4 URL preview

---

## 10. New dependencies

None expected.

---

## 11. Rayda voice (intro message)

```
Day 5. Stage 3 closes today. You ship the real thing — and you only ship after a real person has touched it. One fix. Then we lock the URL.
```

Tone B (Coach). Imperative. Mentions the stage-closing weight.

---

## 12. Celebration copy (on submit success — STAGE LEVEL)

```
Title:   Stage 3 complete.
Body:    Your brand has a real link in the world. Tomorrow we start telling people about it.
CTA:     See your journey
CTA →:   /journey
```

Larger / more prominent than per-day celebration. Uses `<StageDoneBanner>` rendered inside `<Celebration>`.

---

## 13. Out of scope for Day 5 (handled later)

- ❌ Multiple fixes in one day — design constraint: ONE. (Iterate-many is a Day 8/9 polish move.)
- ❌ A/B testing two versions of the site — way too much for camp.
- ❌ Real analytics on her live site (page views, etc.) — Stage 4 (Marketing) might surface this lightly via the URL embed.
- ❌ Domain customization — same as Day 4.
- ❌ Auto-comparing Day 4 screenshot to Day 5 screenshot — admin view can show both side by side later.

---

## 14. Open questions for Sarah

1. **Who counts as "an observer"?** — squad-mate / counselor / parent. Should the portal track which (radio button)? Helpful for admin view. Currently spec leaves it as self-attestation only.
2. **What if she has no one to test on?** — e.g. solo girl in a low-engagement squad. Fallback: counselor must observe — make that explicit in copy?
3. **`Brand.siteUrl` overwrite semantics** — if she pastes a different URL in Step 5 than her Day 4 draft, do we KEEP the Day 4 draft anywhere? Currently spec lets it be overwritten. Admin view could surface both via Artifact metadata.
4. **Time pressure on the fix** — Day 5 is short relative to Days 3 + 4. If the fix takes too long in Replit, she might submit without re-pasting the new URL. The flow allows that (final URL field is pre-filled from draft). Maybe Rayda nudge if she submits without updating the URL: *"You said you'd fix something — did you re-publish?"*
5. **Stage 3 celebration should feel BIGGER than a day-done celebration** — confetti? sound? Currently spec just changes copy + visual treatment. Worth a richer moment?

---

## 15. Files Claude Code should create/modify

### Already-existing context (read-only)

- `src/lib/day-3-types.ts`, `src/lib/day-4-types.ts`
- `src/lib/prompt-builder/types.ts` + `build-context.ts` — for `PromptContext`
- `src/lib/stages.ts` — `getStageStatus` already considers Days 3+4+5 for Stage 3 completion
- `src/components/celebration/Celebration.tsx` — needs `variant` prop or wrapper for stage-level
- `src/components/site-url-input/SiteUrlInput.tsx` (Day 4 component, reused)
- `src/components/site-screenshot-uploader/SiteScreenshotUploader.tsx` (Day 4, reused)
- `src/components/sticker-deco/StickerDeco.tsx` — may add `variant="stage-done"`
- `src/components/rayda-context.tsx`
- `prisma/schema.prisma` — needs `Brand.siteObservations` and `Brand.oneFix` columns (migration)

### To create

| File | Purpose |
|---|---|
| `src/lib/day-5-types.ts` | Types + `buildFixPrompt` pure function |
| `src/components/observation-form/ObservationForm.tsx` + `.css` | 3-field observation form |
| `src/components/stage-done-banner/StageDoneBanner.tsx` + `.css` | Stage-level celebration banner |
| `src/app/(app)/day/5/page.tsx` | Server component — gates + hydration |
| `src/app/(app)/day/5/view.tsx` | Client view — Steps 0–6 + submit |
| `src/app/(app)/day/5/actions.ts` | All 5 server actions |
| `src/app/(app)/day/5/day5.css` | Page-specific styles (mirror d4-* shape) |

### Don't forget

- `npx prisma migrate dev` for `siteObservations` + `oneFix` columns
- `npx prisma generate`
- Verify `getStageStatus(3, dayProgress)` correctly handles Stage 3 completion (Day 3 + 4 + 5 all COMPLETED → stage done)
- Verify Stage 4 first route exists as a stub (redirect to /journey) so journey map advances correctly

---

## 16. What this session keeps in mind when generating Day 5 content

- **Day 5 framing: "tested + fixed = real"** — Rayda's voice consistently frames the user-test as the credibility moment
- **ONE fix is the discipline lesson** — copy must reinforce: not three. Not "make it better." ONE specific change.
- **Observation comes before fix** — the order matters pedagogically. She watches FIRST, then prescribes.
- **Stage 3 close has weight** — the final Rayda line of Day 5 should land like the end of a chapter. Tomorrow is a new stage (Marketing).
- **Brand kinds rotate in examples** — same rule as Day 3 and Day 4
