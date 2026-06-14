# Stage 4 — Marketing · PRD

**Stage:** 4 of 6 · Marketing
**Days:** 6 (The Story) · 7 (The Ad)
**Status:** Spec only — to be built by Claude Code in one continuous arc. Mirrors [`STAGE_3_PRD.md`](./STAGE_3_PRD.md); reuse Stage 3 conventions wherever possible.

This is the single source of truth for Stage 4.

---

## 0. Reference: the Boubyan AI Hackathon

Stage 4 is modeled on a real program CODED ran — the **Boubyan Internal AI Hackathon (Feb 2026)**, theme *"AI Content Creation."* It scales down cleanly to ages 8–13:

| Hackathon (adults) | Stage 4 (girls) |
|---|---|
| **Day 1 — Workshop:** learn the AI tools, set direction | **Day 6 — The Story:** pick the ad idea, let AI plan the ad (keyframes + scenes) |
| **Day 2 — Hackathon:** build a 15–30s AI video ad | **Day 7 — The Ad:** make pictures → make scenes move → join → a 15-second ad |
| Tools: ChatGPT · NanoBanana · Higgsfield · VN | Tools: ChatGPT · Gemini (Nano Banana) · Freepik · CapCut |

The hackathon's thesis is ours: **the objective is not tool mastery — it's a finished thing that proves she can do it.** Outputs are proof of learning, not ad-agency work.

---

## 1. Why Stage 4 exists

Stages 1–3 built the brand and put it online. Stage 4 is where the girl **tells the world about it** — she learns what an ad does, and makes one. By the end she walks out with:

- A clear **ad idea** — who it's for, one feeling, one message, one action (Day 6)
- An **AI-written ad plan** — the keyframe pictures + the scenes between them, written by ChatGPT (Day 6)
- A **picture per keyframe**, generated with Gemini (Day 7)
- A **15-second video ad** built scene-by-scene — or a **poster** if video can't be finished (Day 7)

**Through-line for content / Rayda:**

> *"You built it. Now make people feel it."*

Everything is **pulled from the brand she already built** — name, tagline, audience, colors, tone, brand-kind, live site URL. The ad is the brand in motion, never a blank page.

---

## 2. The keyframe-chain model (read this first — it's the heart of Stage 4)

Stage 4 makes a continuous video out of **still pictures + motion between them.** This is how Freepik (and Kling/Runway-style tools) do image-to-video: you give it a **start frame** and an **end frame**, and it fills in the movement.

The trick that makes the whole ad flow as one shot: **the end frame of each scene is reused as the start frame of the next scene.**

```
 Picture 1 ──[ Scene 1 moves ]──▶ Picture 2 ──[ Scene 2 moves ]──▶ Picture 3
   START              END = START               END = START          END
```

- **N scenes need N+1 pictures.** Default Stage 4 = **3 pictures → 2 scenes** (the simplest real ad). Stretch = 4 pictures → 3 scenes.
- Each **scene** = one Freepik clip, generated from its **start picture + end picture**.
- Because Picture 2 is both the *end* of Scene 1 and the *start* of Scene 2, the cut is invisible — it reads as one moving shot.
- **ChatGPT writes every picture's image prompt + each scene's motion + each caption**, once the ad idea is chosen. The girl never writes a prompt from scratch.

**Why this is kid-simple:** her whole job is *pick the idea → paste one prompt into ChatGPT → make 3 pictures in Gemini → make 2 clips in Freepik → join in CapCut → upload.* Six moves. AI does the writing; she does the making.

---

## 3. The marketing concepts she's introduced to (Day 6, "your ad idea")

The teaching payload, kept tiny and reframed as **"your ad idea in 4 taps."** Each is pre-seeded from her brand so it's a confirm, not a blank. Rayda frames marketing as *"getting one person to feel one thing and do one thing."*

| # | Concept | Rayda's question | Pre-seeded from | Constraint |
|---|---|---|---|---|
| 1 | **Audience** | "Who's this ad for? One real person." | `Brand.audience` | One specific person |
| 2 | **Feeling** | "What should she feel?" | `Brand` feeling chips | Pick 1 |
| 3 | **Message** | "If she remembers ONE thing — what?" | `Brand.tagline` | ONE short line |
| 4 | **Action** | "What should she DO after?" | `Brand.brandKind` → verb + `siteUrl` | One action |

**Brand-kind → suggested action:** product→"Shop it" · community→"Join us" · service→"Book a spot" · event→"Get tickets" · creator→"Follow along".

Then **marketing-with-AI** is taught by *doing it*: one ChatGPT paste turns her 4-tap idea into a full ad plan. Rayda: *"That's marketing with AI — you bring the brand and the feeling, AI brings the speed."*

---

## 4. Per-day flow (the girl's experience)

### Day 6 · `/day/6` — The Story

```
[recap row: brand name · tagline · audience · colors · 2D logo · live site URL]

  STEP 1. YOUR AD IDEA  (4 taps — the marketing concepts)
     ▸ Rayda: an ad gets one person to feel one thing and do one thing.
     ▸ 4 pre-seeded inputs:
        A. Who's it for?   (text, seeded from audience)
        B. What feeling?   (chips: her brand feelings + extras, pick 1)
        C. One message     (text, max 120 — seeded from tagline)
        D. The action      (chips by brand kind + custom)
     ▸ Saves Brand.adIdea (debounced 500ms)

  STEP 2. LET AI PLAN YOUR AD  (ChatGPT writes the keyframe prompts)
     ▸ Picture-count picker: ● 3 pictures / 2 scenes (default)   ○ 4 pictures / 3 scenes
     ▸ Live-built ChatGPT prompt below (buildAdPlanPrompt) — tells ChatGPT to output
       a START→END picture chain (each scene's end picture = next scene's start) with,
       for each PICTURE an image prompt, and for each SCENE a caption + a motion line.
     ▸ "Copy plan prompt & open ChatGPT →"  (copies + opens chat.openai.com)
     ▸ Paste-back: "Paste the whole plan ChatGPT gave you" → stored raw as Brand.adPlan
     ▸ Portal parses it into Brand.adStoryboard (keyframes[] + scenes[]); tolerant parser,
       editable fallback (see §7).

  STEP 3. CHECK YOUR STORYBOARD
     ▸ Read-only-ish review of the parsed plan:
        - Pictures (keyframes): title + the image prompt ChatGPT wrote (editable text)
        - Scenes: caption + motion, shown as "Picture 1 → Picture 2", "Picture 2 → Picture 3"
     ▸ Rayda points out the shared frame: "See how Picture 2 ends scene 1 AND starts scene 2?
       That's the magic — it flows."
     ▸ Saves edits to Brand.adStoryboard

  [Submit Day 6 →]   needs all 4 idea fields + a parsed storyboard with ≥3 keyframes & ≥2 scenes
```

Gate: Stage 3 COMPLETED (Day 5 done). Lock state: read-only banner "Day 6 done."

### Day 7 · `/day/7` — The Ad (closes Stage 4)

```
[recap row: brand name · colors · logo · storyboard strip (pictures + scenes)]

  STEP 1. MAKE YOUR PICTURES  (Gemini · Nano Banana)  — one per keyframe
     ▸ For each picture in the chain (3 or 4):
        - read-only image prompt (the one ChatGPT wrote) + "Copy prompt & open Gemini →"
        - upload the picture Gemini made
        - Artifact(day=7, type='ad-keyframe', metadata={keyframeId, order})
     ▸ Need every picture uploaded to unlock Step 2.

  STEP 2. MAKE EACH SCENE MOVE  (Freepik · start frame + end frame)
     ▸ For each scene (2 or 3), portal shows EXACTLY which two pictures to use:
        "Scene 1 → start = Picture 1, end = Picture 2"   (thumbnails shown)
        + the motion line ChatGPT wrote (buildFreepikSceneClip)
     ▸ "Open Freepik →" — she uploads the two pictures as start/end frames, pastes the
       motion line, generates a ~4-5s clip, downloads it.
     ▸ Self-attest toggle: "I made a clip for each scene" (clips live on her device).

  STEP 3. JOIN THEM  (CapCut)
     ▸ Auto-built shot list (buildCapcutShotList): clips in order + the caption for each
       scene + a CTA end card (her action + site link).
     ▸ Micro-instructions: import clips in order → add captions → add music → CTA end card → export.
     ▸ "Open CapCut →"

  STEP 4. UPLOAD YOUR AD
     ▸ Primary: upload final video (mp4/mov/webm, max 50MB)
        → Artifact(day=7, type='ad-video')
     ▸ Fallback (always visible, lower-emphasis): "Couldn't finish the video? Upload your
       favorite picture as your ad poster." → Artifact(day=7, type='ad-poster')
     ▸ Submit needs EITHER an ad-video OR an ad-poster.

  [Submit Day 7 → Stage 4 closes, Stage 5 (Pitch) unlocks]
```

Gate: Day 6 COMPLETED. Lock state: special "Stage 4 done" banner.

---

## 5. Data model

### Brand columns (new for Stage 4)

| Column | Type | Day | Status |
|---|---|---|---|
| `adIdea` | `Json?` (see shape) | 6 | **NEW** — add migration |
| `adPlan` | `String?` (raw ChatGPT paste — source of truth/backup) | 6 | **NEW** — add migration |
| `adStoryboard` | `Json?` (parsed keyframes + scenes) | 6 | **NEW** — add migration |

(No video URL column — the finished ad is an Artifact, like Stage 3 screenshots.)

### `Brand.adIdea` JSON shape (Day 6)

```ts
type AdIdea = {
  audience: string;     // max 200
  feeling: string;      // max 40
  message: string;      // max 120
  action: string;       // max 60
  decidedAt: string;    // ISO, set on first save
};
```

### `Brand.adStoryboard` JSON shape (Day 6) — the keyframe chain

```ts
type AdStoryboard = {
  keyframes: Array<{
    id: string;            // "kf1".. client/parser-generated
    title: string;         // short human label, e.g. "Opening" (ChatGPT-written)
    imagePrompt: string;   // the Gemini prompt ChatGPT wrote, max 600 (editable)
  }>;
  scenes: Array<{
    id: string;            // "sc1"..
    caption: string;       // words for this beat, max 120
    motion: string;        // Freepik motion line, max 200
  }>;
  // INVARIANT: scenes.length === keyframes.length - 1
  // Scene i is generated from keyframes[i] (start) → keyframes[i+1] (end).
  // keyframes[i+1] is therefore both Scene i's end AND Scene i+1's start.
};
```

The start/end mapping is **implicit by index** — no per-scene keyframe pointers to keep in sync. Scene 1 = keyframes[0]→[1], Scene 2 = keyframes[1]→[2], etc.

### Artifact rows (new types)

| Day | Type | Metadata | Notes |
|---|---|---|---|
| 7 | `ad-keyframe` | `{ keyframeId, order }` | One per picture; re-upload replaces same `keyframeId` |
| 7 | `ad-video` | `{}` | The finished ad. One per girl. |
| 7 | `ad-poster` | `{ keyframeId? }` | Fallback static ad. Submit needs video OR poster |

---

## 6. Server actions

All in `src/app/(app)/day/[6|7]/actions.ts`. Stage 3 conventions: `"use server"`, async, `{ ok } | { error }` (or `{ url }`), Zod, session + `userType === "girl"`, `prisma.brand.upsert`, debounced.

### Day 6
- **`saveAdIdeaAction(payload)`** — validate `{ audience<=200, feeling<=40, message<=120, action<=60 }`; set `decidedAt` on first save; upsert `Brand.adIdea`.
- **`saveAdPlanAction(payload)`** — `{ raw: string<=4000, storyboard: AdStoryboard }`; validate storyboard (3–4 keyframes, scenes = keyframes−1, field caps); upsert `Brand.adPlan` + `Brand.adStoryboard`.
- **`submitDay6Action()`** — reject if any `adIdea` field blank → `"Fill in all 4 — who, feeling, message, action."`; reject if `< 3` keyframes or `< 2` scenes → `"Get your ad plan from ChatGPT first."`; upsert `DayProgress(day=6)` → COMPLETED.

### Day 7
- **`uploadAdKeyframeAction(formData)`** — `keyframeId` in form data; image/* ≤5MB; upsert Artifact(day=7, type='ad-keyframe', metadata={keyframeId, order}) replacing same key; return `{ url }`.
- **`uploadAdVideoAction(formData)`** — video/* (mp4/mov/webm) ≤50MB; upsert Artifact(day=7, type='ad-video'); return `{ url }`.
- **`uploadAdPosterAction(formData)`** — image/* ≤5MB; upsert Artifact(day=7, type='ad-poster'); return `{ url }`.
- **`submitDay7Action()`** — reject if no `ad-video` AND no `ad-poster` → `"Upload your ad — the video, or a picture as your poster."`; upsert `DayProgress(day=7)` → COMPLETED; Stage 4 rolls up via `getStageStatus(4)`.

---

## 7. Prompt builders & the plan parser

Pure functions in `src/lib/day-6-types.ts` / `day-7-types.ts`, composed from `PromptContext` + per-day state.

### `buildAdPlanPrompt(ctx, idea, pictureCount)` · `day-6-types.ts` → ChatGPT

This is the load-bearing one — ChatGPT writes all the keyframe image prompts. The prompt forces a **rigid, parseable output** with the start→end chain made explicit.

Sections:
1. **ROLE** — *"You're helping me plan a 15-second video ad for my brand. I'm a young founder. Keep everything simple and concrete."*
2. **BRAND** — name, tagline, one-line description, brand kind, site URL (from `ctx`) + colors (main/accent1/accent2 hex) + tone/feeling chips.
3. **THE IDEA** — audience, feeling, message, action (from `idea`).
4. **HOW THE AD IS BUILT** — *"The ad is made of PICTURES and SCENES. There are {pictureCount} pictures and {pictureCount−1} scenes. Each scene is the movement from one picture to the next. The last picture of a scene is the FIRST picture of the next scene — so the pictures form one connected chain and the ad flows without cuts."*
5. **OUTPUT FORMAT (exact)** —
   ```
   PICTURE 1 | <title> | <image prompt: one vivid sentence describing the still frame, in my brand colors, 9:16 vertical, no text>
   PICTURE 2 | <title> | <image prompt — must visually continue from Picture 1>
   PICTURE 3 | <title> | <image prompt — continues from Picture 2>
   SCENE 1 | caption: <≤8 words on screen> | motion: <how Picture 1 turns into Picture 2>
   SCENE 2 | caption: <≤8 words> | motion: <how Picture 2 turns into Picture 3>
   ```
6. **RULES** — *"Every picture uses my brand colors. No text inside the pictures (I add words later). Each picture must look like it continues from the one before. Captions ≤ 8 words. Keep the feeling = {feeling} the whole way."*

### Plan parser · `parseAdPlan(raw): AdStoryboard | null` · `day-6-types.ts`

- Split on lines starting `PICTURE n |` and `SCENE n |` (case-insensitive, tolerant of extra whitespace / markdown bullets / bold).
- Build `keyframes[]` from PICTURE lines (id `kf{n}`, title, imagePrompt), `scenes[]` from SCENE lines (id `sc{n}`, caption, motion).
- Validate the invariant `scenes.length === keyframes.length - 1`; if off by formatting noise, trim to the consistent prefix.
- **Fallback:** if parsing yields `< 3` keyframes, return `null` → Step 3 shows an editable empty storyboard scaffold sized to the picture-count picker, with the raw plan displayed alongside so she (or her squad lead) can copy the prompts into the slots. Never hard-block on a parse miss.

### `buildFrameImagePrompt(ctx, keyframe)` · `day-6-types.ts` → Gemini (fallback templater)

Primary image prompts come from ChatGPT (stored in `keyframe.imagePrompt`). This templater only fills a keyframe whose prompt is empty (parse miss / she cleared it): wraps `keyframe.title` with brand colors + 9:16 + "no text" rules.

### `buildFreepikSceneClip(scene, startKeyframe, endKeyframe)` · `day-7-types.ts` → Freepik

Returns `{ startLabel, endLabel, motionPrompt }`. Motion line = `scene.motion` (ChatGPT-written), prefixed with *"Start frame = {startLabel}. End frame = {endLabel}. Motion: …"* + *"~4 seconds, keep the subject and colors exactly as in the pictures."*

### `buildCapcutShotList(storyboard, idea, ctx)` · `day-7-types.ts` → human checklist

```
1. Import your clips in order:  Scene 1 → Scene 2 (→ Scene 3)
2. Add each caption over its clip:
     Scene 1:  "<caption>"
     Scene 2:  "<caption>"
3. Add music that feels [feeling]  (CapCut → Audio).
4. Last frame = your end card:  "<action>"  +  <siteUrl>
5. Trim to ~15 seconds. Export 1080p, vertical (9:16).
```

---

## 8. Components

### New
| Component | Path | Used on |
|---|---|---|
| `<AdIdeaForm>` | `src/components/ad-idea-form/` | Day 6 Step 1 |
| `<StoryboardChain>` | `src/components/storyboard-chain/` | Day 6 Step 3 (editable), Day 7 recap (read-only) |
| `<KeyframeUploader>` | `src/components/keyframe-uploader/` | Day 7 Step 1 (one per picture) |
| `<AdVideoUploader>` | `src/components/ad-video-uploader/` | Day 7 Step 4 (video + poster fallback) |

### `<StoryboardChain>` — visualizes the chain
```ts
type Props = {
  storyboard: AdStoryboard;
  rawPlan?: string;          // shown when parse missed, for manual copy
  disabled?: boolean;
  onChange: (next: AdStoryboard) => void;
};
```
- Renders pictures as a **horizontal filmstrip** with arrows between them; each arrow is a scene (caption + motion shown on the connector).
- Makes the shared-frame idea visual: each picture (except first/last) is tagged *"end of Scene N · start of Scene N+1."*
- Day 6: image-prompt + caption + motion are editable. Day 7: read-only, with uploaded thumbnails dropped into each picture slot.

### Reused (exist from Stage 3)
- `<SiteScreenshotUploader>` pattern → `<KeyframeUploader>` / `<AdVideoUploader>` mirror it
- `<StickerDeco variant="day" | "stage-done">`, `<Celebration variant="stage-done">`, `<StageDoneBanner>` (reuse with `stageNumber={4} nextStageName="Pitch"`), `useRayda()`

---

## 9. Server pages — shared shape

Same as Stage 3. Gates in order: Day 0 done? else `/drop` · `getStageStatus(4) !== "locked"`? else `/journey` · prev day done? else `/day/${N-1}`. Then hydrate + `buildPromptContext(girl)` + `isLocked`.

Hydration deltas:
- **Day 6**: `adIdea`, `adPlan`, `adStoryboard` (defensive parse → empty scaffold), brand recap fields, `siteUrl`, `ctx`
- **Day 7**: `adStoryboard` (picture/scene list), all `ad-keyframe` Artifacts, latest `ad-video` + `ad-poster`, `ctx`

---

## 10. Client views — gating + behavior

Stage 3 machinery (`useTransition`, optimistic state, debounced save, conditional reveal).

### Day 6 gating
- Step 2 reveals once all 4 `adIdea` fields are non-empty
- Step 3 reveals once `adPlan` paste-back produces ≥3 keyframes (or the editable scaffold on parse miss)
- Submit enabled when `adIdea complete && keyframes>=3 && scenes>=2`

### Day 7 gating
- Step 2 reveals once **every** keyframe has an uploaded `ad-keyframe`
- Step 3 reveals once `clipsReady` self-attest is on
- Step 4 always visible from Step 3
- Submit enabled when `hasVideo || hasPoster`; locked banner says **"Stage 4 done"**

---

## 11. Visual language

Stage 4 color is **coral** (STAGES.md). Match V3 tokens + Stage 3 day-page shape:
- Numbered block cards (`d6-block`, `d7-block`, mirror `d3-block-*`), coral-tinted accents
- Idea chips / action chips — chunky cream cards, scale-on-press, coral gradient when picked
- Prompt preview boxes (`d6-preview`, `d7-preview`) — cream, monospace, max-height scroll
- **Storyboard filmstrip** — pictures as cards with arrows (scenes) between; coral dashed border on cream; shared-frame tags
- Keyframe/video thumbnails — 2px charcoal border + 4px offset shadow
- Recap row at top each day; Day 7 adds the filmstrip
- Hand font for helper text, display font for titles

---

## 12. Rayda voice (intro messages)

`useRayda().setPageDefault(...)`. Tone B (Coach). Existing greeting table (RAYDA_VOICE.md §5) keeps the journey/day-header openers (*"Today we tell your story. Frame by frame."* / *"Your ad. 15 seconds. Make people feel something."*).

### Day 6
> "Day 6. You built it — now make people feel it. Pick your idea, let AI plan it, and you've got a storyboard."

### Day 7
> "Day 7. Stage 4 closes today. Make the pictures, make them move, join them. Fifteen seconds that make someone stop scrolling."

The shared-frame reveal (Step 3) is an earned moment:
> "See how each picture ends one scene and starts the next? That's why it flows like one shot."

---

## 13. Celebration copy

### Day 6 — per-day
```
Title:   Day 6 done!
Body:    Idea, plan, storyboard — your ad exists. Tomorrow it moves.
CTA:     See your journey   →  /journey
```

### Day 7 — STAGE-LEVEL (`<StageDoneBanner stageNumber={4} nextStageName="Pitch" />`)
```
Title:   Stage 4 complete.
Body:    You made an ad. People can feel your brand now, not just see it. Next: the pitch.
CTA:     See your journey   →  /journey
```

---

## 14. Out of scope for Stage 4

- ❌ In-portal video editing/trimming — CapCut is the editor; portal stores the result
- ❌ Hosting/streaming beyond a stored file (no transcoding, no player chrome)
- ❌ Storing each Freepik clip — only the final assembled ad returns
- ❌ AI voiceover/music as a required step (CapCut stock music is enough)
- ❌ More than 4 pictures / 3 scenes — kept tiny on purpose
- ❌ Multiple ad variants / A-B versions
- ❌ Posting to real social platforms (Stage 4 makes the ad, doesn't publish it)
- ❌ In-portal judging/scoring (that lens lives in Stages 5–6)

---

## 15. Open questions for Sarah

1. **Tool access + accounts/age** — confirm ChatGPT, Gemini (Nano Banana), Freepik, CapCut are all reachable on camp wifi and decide who's signed in (squad-lead device? shared camp account? her own?). ChatGPT (plan) and Gemini (pictures) are load-bearing; the poster fallback only covers Freepik/CapCut.
2. **Freepik start+end-frame support** — confirm the Freepik plan/tier the camp uses exposes **start frame + end frame** image-to-video (some tiers only do single-image). If not, fallback is single-start-frame clips (lose the seamless chain but Stage 4 still works) — flag before Day 7.
3. **Default picture count** — defaulted to **3 pictures / 2 scenes** for simplicity. Bump default to 4/3 for a fuller ad, or keep 3 as the floor for 8-year-olds?
4. **Parser robustness** — ChatGPT output drift could break `parseAdPlan`. The editable-scaffold fallback covers it, but worth a dry run with the real ChatGPT before camp to tune the format/markers.
5. **Video upload cap** — 50MB enough for a 15s 1080p vertical export (~15–40MB)? Bump if Supabase Storage allows.
6. **Deliverable default** — 15s video + poster fallback. Flip to poster-primary if Freepik+CapCut is too much for the youngest?

---

## 16. Files Claude Code creates / modifies

### Existing context (read-only)
- `src/lib/prompt-builder/types.ts` + `build-context.ts` — `PromptContext`
- `src/lib/stages.ts` — `getStageStatus`, `DAYS_BY_STAGE`
- `src/components/{celebration,stage-done-banner,sticker-deco,rayda-context}/…` — reuse
- `prisma/schema.prisma` — additions below

### Schema additions (one migration)
```prisma
model Brand {
  // ...existing fields
  adIdea        Json?
  adPlan        String?
  adStoryboard  Json?
}
```
`npx prisma migrate dev --name stage4_marketing` then `npx prisma generate`.

### Files to create
| File | Purpose |
|---|---|
| `src/lib/day-6-types.ts` | Types, `EMPTY_AD_IDEA`, CTA-by-kind, `buildAdPlanPrompt`, `parseAdPlan`, `buildFrameImagePrompt` (fallback), `makeEmptyStoryboard(pictureCount)` |
| `src/lib/day-7-types.ts` | Types + `buildFreepikSceneClip`, `buildCapcutShotList` |
| `src/components/ad-idea-form/AdIdeaForm.tsx` + `.css` | 4-tap idea form |
| `src/components/storyboard-chain/StoryboardChain.tsx` + `.css` | Filmstrip of pictures + scenes, shared-frame tags |
| `src/components/keyframe-uploader/KeyframeUploader.tsx` + `.css` | Per-picture upload + thumbnail |
| `src/components/ad-video-uploader/AdVideoUploader.tsx` + `.css` | Final video upload + poster fallback |
| `src/app/(app)/day/6/{page.tsx, view.tsx, actions.ts, day6.css}` | Day 6 route |
| `src/app/(app)/day/7/{page.tsx, view.tsx, actions.ts, day7.css}` | Day 7 route |

### Build order
1. Schema migration + `prisma generate`
2. `day-6-types.ts` (idea/storyboard types + `buildAdPlanPrompt` + `parseAdPlan`)
3. `<AdIdeaForm>` + `<StoryboardChain>`
4. Day 6 route — smoke-test the ChatGPT plan → parse → storyboard round-trip
5. `day-7-types.ts` + `<KeyframeUploader>` + `<AdVideoUploader>`
6. Day 7 route
7. End-to-end: Day 5 done → Day 6 → Day 7 → confirm Stage 5 (Pitch) unlocks via `getStageStatus(4)`
8. Verify a Day 8 (Pitch) route stub exists (redirect `/journey`) so the journey map advances without a 404

### Don't forget
- `getStageStatus(4, dayProgress)` rolls up Days 6+7
- Plan before code if touching >1 file — show plan, wait for approval (Sarah's convention)

---

## 17. What this session keeps in mind when generating Stage 4 content

- **Through-line: "You built it — now make people feel it."**
- **The keyframe chain is the whole idea** (§2): pictures + motion between them, each scene's end picture = next scene's start. Keep it visual and concrete; never explain it abstractly.
- **AI writes the prompts, the girl makes the things** — ChatGPT writes every image prompt + motion + caption after the 4-tap idea. Her six moves: pick idea → ChatGPT → 3 pictures (Gemini) → 2 clips (Freepik) → join (CapCut) → upload.
- **Super simple for kids** — default 3 pictures / 2 scenes, captions ≤ 8 words, one tool at a time, AI does the writing. If a step has more than one decision, cut.
- **Everything pulls from the built brand** — colors, audience, tone, brand-kind, site URL. The ad is the brand in motion; always show the recap.
- **Tool-by-tool partner framing** — ChatGPT (plan) · Gemini/Nano Banana (pictures) · Freepik (motion) · CapCut (cut). Each a partner, not magic — same pattern as Stitch/Replit in Stage 3.
- **The win moment** — her first generated picture in her brand colors, and the first time two pictures "move" into each other in Freepik. Pause and name both.
- **Poster fallback is dignity, not failure.**
- **Brand kinds rotate in examples** — product / community / service / event / creator.
- **Day 7 closes Stage 4** — the final Rayda line lands like a chapter ending. Next is the Pitch.
</content>
