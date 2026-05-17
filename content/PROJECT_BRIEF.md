# Girls Camp Portal — Project Brief
**For content + curriculum collaborators. Last updated 2026-05-15.**

This doc covers (1) the plan, (2) how content needs to be specified so it slots into the portal, and (3) what dev needs from you per day. Read alongside [`STAGES.md`](./STAGES.md), [`RAYDA_VOICE.md`](./RAYDA_VOICE.md), [`DESIGN.md`](./DESIGN.md).

---

## 1. The plan at a glance

**Girls Camp Focus** is a 9-day in-person camp for girls 8-13 in Kuwait. Each girl logs into a personal portal and walks through a structured founder-journey: she comes in with an idea, leaves with a launched brand.

- **9 days**, organized as **6 stages**.
- One persistent character: **Rayda** — the camp's voice. She speaks in the portal, signs the welcome page, reacts when girls tap locked content.
- Tech: Next.js portal at `girls-camp-portal.vercel.app`. SQLite (Turso) DB. Girls log in by squad code + tapping their name (no passwords).

### The 9-day map

| Day | Stage | Stage name | What happens |
|---|---|---|---|
| 0 | 0 | The Drop | Pre-camp: founder photo + meet your squad. Logs the girl in. |
| 1 | 1 | Ideation | Find your spark. Name your brand. |
| 2 | 2 | Brand Story | Colors + voice + brand identity. |
| 3-5 | 3 | Production | Build the thing (website / app / social). |
| 6-7 | 4 | Marketing | Storyboard, content, ads. |
| 8 | 5 | Pitch | Lock the pitch. |
| 9 | 6 | Demo | Launch Day. Live booth. |

---

## 2. The shape of one day

Every day (except Day 0) flows through **5 phases**, in order:

| Phase | Purpose | Typical length |
|---|---|---|
| **Hook** | Rayda's one-liner + the day's question. Sets the stakes. | 30 sec |
| **Context** | Examples, story, real-world references. The "why this matters" piece. | 2–4 min |
| **Build** | The actual work. Girl produces something — text, choices, a file. **Submission lives here.** | 10–20 min |
| **Share** | Show / compare / refine. Often a chip selection or a peer-style reflection. | 3–5 min |
| **Reflect** | Read her own answers back. "Lock it in." Marks the day complete. | 1 min |

A day is **complete** when she taps "Lock it in" at the end of Reflect. Locking a day unlocks the next one. No skipping.

---

## 3. The submission contract — **this is the most important section**

Every time your content asks a girl to **do** something (pick, type, draw, upload, take a photo), the slide brief needs to spec it as a **submission**. Without these fields, dev cannot store it.

### For every submission, specify:

| Field | What to write | Example |
|---|---|---|
| **Day** | Which day (0–9) | Day 1 |
| **Phase** | One of: Hook · Context · Build · Share · Reflect | Build |
| **Prompt** | The exact words Rayda says (RAYDA_VOICE.md tone) | "Name your brand. One word or two — short enough to shout." |
| **Input type** | One of the supported types (see §4) | short_text |
| **Storage slot** | Where it goes in the DB (see §5) | `Brand.name` |
| **Gating?** | Must she answer to finish the day? `required` or `optional` | required |
| **Max length / count** | If text or pickable, the cap | 40 chars |
| **Validation** | Any format rules? | "letters and spaces only" |

### Example submission entry

> **Day 1 · Build · Submission #1**
> - Prompt: *"Name your brand. One word or two — short enough to shout."*
> - Input type: `short_text`
> - Storage slot: `Brand.name`
> - Gating: required
> - Max length: 40 chars
> - Validation: at least 2 chars

### A few rules of thumb

1. **Group submissions by day.** A single day can have many submissions (e.g., Day 1 might have 4: name, description, world-dump, feeling words).
2. **Number them.** Submission #1, #2, #3 inside a day — so dev can wire them in order.
3. **Phase matters.** If a submission is in Hook (no), Context (no), it's misplaced — submissions live in **Build** primarily and occasionally **Share** (chip picks). **Reflect is read-only** (the girl reviews, doesn't input).
4. **If it's not a submission, don't spec it as one.** Static slides ("here's an example brand") don't need this treatment — just send the copy.

---

## 4. Input types dev supports

These are the input controls the portal can render today. **Pick from this list when speccing submissions** — if you need something not on this list, flag it and dev will scope it.

| Input type | What it looks like | Best for |
|---|---|---|
| `short_text` | One-line text field | Name, tagline, one-word answers |
| `long_text` | Multi-line text area | Description, story, "why" answers |
| `chips_pick` | Tappable word chips, multi-select with a max | "Pick 3 feeling words", voice do/don't lists |
| `chips_pick_single` | Same as above, single-select | "Pick the one that fits best" |
| `color_picker` | 3 color swatch slots with palette + custom hex | Brand colors (main / accent1 / accent2) |
| `choice_single` | Radio cards with labels | "Pick a format: landing / multipage / app / social" |
| `ranked_list` | Drag-to-reorder list | "Rank your 5 pitch bullets by punch" |
| `photo_capture` | Live webcam + file fallback | Founder photo (Day 0 — already shipped) |
| `file_upload` | Upload image or video, auto-resize | Logo, storyboard frame, ad video |
| `ai_generated_image` | Prompt → generated image (slot still TBD with dev) | Logo gen, ad still frames |
| `ai_generated_video` | Prompt → generated short video (TBD) | Ad video |

If your slide says "draw your logo" — pick `file_upload` or `ai_generated_image`. Don't say "draw" without specifying which one.

---

## 5. Storage slots already in the database

The DB has **named slots** for the things we expect to capture. Use these names verbatim when speccing a submission's storage slot. Anything that doesn't fit a named slot goes to the generic `Artifact` table.

### Brand fields (one per girl)

| Slot | Type | Day | Notes |
|---|---|---|---|
| `Brand.name` | string | 1 | Brand name |
| `Brand.description` | string | 1 | 1-sentence description |
| `Brand.feelingWords` | string[] (JSON) | 1 | 3 chip picks |
| `Brand.worldDump` | object (JSON) | 1 | `{ loves, frustrates, wantsToHelp }` — 3 sub-prompts |
| `Brand.brandColors` | object (JSON) | 2 | `{ main, accent1, accent2 }` hex strings |
| `Brand.brandVoiceUses` | string[] (JSON) | 2 | "We say…" chip picks |
| `Brand.brandVoiceNever` | string[] (JSON) | 2 | "We never say…" chip picks |
| `Brand.siteFormat` | enum | 3 | "landing" / "multipage" / "app" / "social" |
| `Brand.siteUrl` | string | 5 | Final URL |
| `Brand.tagline` | string | 8 | One-line pitch hook |
| `Brand.pitchBullets` | string[] (JSON) | 8 | 5 bullets |

### Artifact table (anything she uploads)

For uploads (logo image, storyboard frames, ad video, screenshots), the portal stores a row in `Artifact` with:
- `day` (1–9)
- `type` (a string label you choose: "logo", "storyboard-frame", "ad-video", "site-screenshot", etc.)
- `url` (the file — base64 data URL for now, can move to cloud later)
- `metadata` (optional JSON: prompt, dimensions, etc.)

If your spec says "girls upload their logo on Day 2", that's an Artifact with `type: "logo"`. **Decide on the type label and put it in the spec.**

### Day completion

`DayProgress` tracks per-day status (NOT_STARTED / IN_PROGRESS / COMPLETED). Dev handles this — content doesn't need to spec it. Just remember: the **last submission in Reflect's "lock it in"** is what marks a day complete.

---

## 6. Rayda voice — the non-negotiable

Every prompt, every Hook one-liner, every error message is in Rayda's voice. See [`RAYDA_VOICE.md`](./RAYDA_VOICE.md) for the full spec, but the short version:

- Tight. Second person. Imperative when she's nudging.
- Some Arabic warmth at the edges ("Khalas", "Ahlan").
- No emoji-spam, no exclamation-overload, no corporate cheerleader voice.
- She **never** says "amazing", "incredible", or "you got this!".
- She **does** say things like "Big smile.", "Lock it in.", "Khalas — that's a brand."

If your prompt copy doesn't sound like her, dev will flag it.

---

## 7. What content needs to deliver, per day

For each day (1–9), the brief from content should include:

- [ ] **Hook copy** — Rayda's one-liner (1–2 sentences).
- [ ] **Context copy / slides** — the teaching moment. Plain text + any images.
- [ ] **Build submissions** — the list of submissions (see §3 contract).
- [ ] **Share copy + submissions** — usually 0–1 chip picks or quick reflections.
- [ ] **Reflect summary template** — how to display her answers back (which slot maps to which line). Example: "Your brand is **{name}**. It feels **{feelingWords}**. It exists because **{description}**."
- [ ] **Visual assets** — any icons, illustrations, example brand references. Send as files or descriptions.
- [ ] **Time estimate** — total minutes the day should take a girl.

Format: one markdown file per day (`day-1.md`, `day-2.md`, ...) in the `content/days/` folder. Dev will create that folder when the first one lands.

---

## 8. What dev (Claude / Sarah) sends back

For each day, once content lands:

- A working day route at `/day/[n]` that walks through the 5 phases.
- All submissions wired to their storage slots.
- "Lock it in" working — day marks complete, next day unlocks.
- `/brand` poster auto-updates with the newly saved fields.
- Admin view at `/admin/girls/[id]` shows the girl's answers for that day.

If content needs a **new input type** or a **new storage slot**, flag it in the brief and dev adds it before that day's content lands.

---

## 9. Open questions content needs to answer

1. **Day 0 (The Drop)** is done — photo + meet-your-team. Anything else content wants in there?
2. **Per-day time budgets** — what's the target minutes for Day 1? Day 2? Etc.
3. **AI generation flows** (logo, ad image, ad video) — which model / provider? Need API access lined up before Stage 3 days ship.
4. **Pitch deck format** — text bullets only, or slides too?
5. **Demo Day (Day 9)** — is the portal involved live, or is it a celebration screen only?
6. **Multi-girl moments** — anywhere in the curriculum where girls share with their squad? If so, content needs to spec how (read-only feed? live show-and-tell with no portal?).

---

## 10. The flow girls actually see today

So content has a concrete picture of what the portal already does:

1. **Login** — squad code → tap your name → in.
2. **`/drop`** (Day 0) — take founder photo, meet squad lead. Lock in. ✅ Done.
3. **`/dashboard`** (Welcome) — coral hero. "Back at it, founder. Day 2. Brand Story — your brand gets a face." Photo on the right, 9-dot day tracker, "SEE YOUR JOURNEY →" CTA. ✅ Done.
4. **`/journey`** — 6-stage grid. Locked stages shake + Rayda's bubble fires the lock message. ✅ Done.
5. **`/stage/[s]`** — opens the stage. Single-day stages forward to the day page. ✅ Done.
6. **`/day/[n]`** — currently a placeholder. **This is what content unblocks.** Waiting on §7 deliverables to wire Day 1.
7. **`/brand`** — cumulative poster. Empty cards say "✦ Unlocks on Day X" until those days save data. ✅ Done.

---

## 11. Single contact point for "is this spec ready?"

Send completed day briefs to Sarah. She forwards to dev (Claude Code agent). Turnaround on a fully-spec'd day brief is usually same-day for the build, longer if it introduces new input types or storage slots.

If content is blocked on a dev question, ping Sarah — don't wait.
