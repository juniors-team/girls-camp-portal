# Day 1 — Ideation
**Stage 1 · Find your spark. Pick your brand idea. Generate your first AI image.**
Plan + slide spec for the content team. Pairs with [`PROJECT_BRIEF.md`](./PROJECT_BRIEF.md) for the submission contract.

---

## What a girl leaves Day 1 with

- ✅ A **brand name** locked in
- ✅ A **one-sentence description** of what she's building and for whom
- ✅ A **world-dump** (what frustrates her / who she wants to help / what she loves)
- ✅ **3 feeling words** that describe her brand's vibe
- ✅ **One AI-generated vibe image** (a feeling, not a logo yet)
- ✅ A practical sense of **how to prompt an AI** — be specific, give context, iterate

What she **doesn't** leave with: logo, colors, full brand voice, tagline. Those are Day 2 (Brand Story).

---

## Time budget (3 hours)

| Phase | Time | What's happening |
|---|---|---|
| Hook | 5 min | Rayda's spark question. Energy up. |
| Context | 15 min | What's a brand? AI as a brainstorm partner. Prompting basics. |
| Build | 90 min | The actual work — 5 submissions land here. |
| Break | 15 min | Real-world break. |
| Share | 15 min | Pick feeling words. Optional pair-share. |
| Reflect | 5 min | Read-back. Lock it in. |

---

## Phase 1 — Hook (5 min, 1 slide)

**Goal:** Set the stakes. Make her want to keep going.

**Rayda's one-liner (camera/animated bubble):**
> *"Welcome, founder. Today you find your spark. Every brand on the planet — Apple, Lego, your favorite snack — started as one idea in one head. Today, the head is yours."*

**Slide content:**
- Rayda's voice line (big, hand-lettered)
- A "today's mission" badge: **Find your spark. Build your first brand idea.**
- One CTA button: "I'm ready →"

**Submission:** none (just continue).

---

## Phase 2 — Context (15 min, 4 slides)

**Goal:** Give her the mental model + the AI prompting skill.

### Slide 2.1 — What's a brand?
- One-sentence definition: *"A brand is a promise people remember."*
- 3 quick examples kids know:
  - **Lego** → "build anything"
  - **Spotify** → "your music, wherever"
  - **A coffee shop near camp** → "the place with the green sofa"
- Point: a brand isn't a logo. It's the *feeling* people remember.

### Slide 2.2 — Brands solve problems
- Every brand exists to fix something. Examples:
  - Netflix → boring nights
  - Uber → can't find a taxi
  - The lunchbox brand → soggy sandwiches
- Question to plant: *"What bugs YOU?"* (No answer yet — comes in Build.)

### Slide 2.3 — AI as a brainstorm partner
- AI is not the founder. AI is your fast helper.
- It can help you:
  - Spit out 10 ideas in 30 seconds (vs you alone with 1)
  - Refine your wording
  - Show you what a vibe could look like
- BUT — *you* pick the idea. *You* know your world. AI doesn't.

### Slide 2.4 — How to prompt an AI
3 rules, in Rayda voice:
1. **Be specific.** "Make me a cat" vs "Make me a sleepy orange cat on a beanbag, watercolor style."
2. **Give context.** Tell it WHO it's for and WHY.
3. **Iterate.** First try is rarely right. Adjust and ask again.

Maybe show a side-by-side: bad prompt → bland result. Good prompt → vibey result.

---

## Phase 3 — Build (90 min, 5 submissions)

**This is where the database fills in.** Every submission below maps to a `Brand.*` column or an `Artifact` row. Slides should set up each prompt and give girls space to think before typing.

### Build #1 — World Dump (15 min)
**Submission #1** — *the foundation for everything else.*

| Field | Spec |
|---|---|
| Day | 1 |
| Phase | Build |
| Prompt | "Before we pick a brand, let's dump your world. Three quick prompts — no wrong answers." |
| Sub-prompts | (a) *"What frustrates you?"* (b) *"Who needs help that no one's helping?"* (c) *"What do you love so much you'd talk about it all day?"* |
| Input type | 3 × `long_text`, each capped at 200 chars |
| Storage slot | `Brand.worldDump` (JSON: `{ frustrates, wantsToHelp, loves }`) |
| Gating | required |

**Slide content needed:** the 3 prompts as separate steps + a "you don't have to be polished, just honest" reassurance line.

### Build #2 — Target Audience (15 min)
**Submission #2** — *who is the brand for?*

| Field | Spec |
|---|---|
| Day | 1 |
| Phase | Build |
| Prompt | "Pick the one from your dump that lights you up the most. Now — who are you fixing this for? A friend? A 5-year-old? A grandparent?" |
| Input type | `long_text`, 300 char cap |
| Storage slot | `Brand.worldDump.targetAudience` (extend the JSON object) |
| Gating | required |

**Slide content needed:** example — "For kids 6-10 who can't read yet, by their older siblings." Helps her see the shape.

### Build #3 — Ideate with AI (25 min)
**Submission #3** — *the moment AI enters the room.*

This is the educational climax of the day: girl combines her dump + audience + Rayda's prompt-builder, and AI returns 3-5 brand ideas.

| Field | Spec |
|---|---|
| Day | 1 |
| Phase | Build |
| Rayda step | Rayda builds the AI prompt from her #1 + #2 answers automatically. The girl reviews it ("here's what we're asking — tweak if you want") and hits Send. |
| AI returns | 3-5 short brand ideas, each ~1 sentence (e.g., "Snail Mail — a kid-friendly app that turns voice messages into illustrated postcards for grandparents."). |
| Input type | `choice_single` (girl picks one of the AI options) **OR** `long_text` if she wants to write her own using the options as inspiration. |
| Storage slot | `Brand.description` (the picked idea) |
| Gating | required |

**Slide content needed:**
- Mini-tutorial slide: "Watch Rayda build a prompt." (Animation of the prompt assembling from her answers.)
- "Pick one — you can also write your own" instruction.

**⚠️ Dev question — see open questions below.** Which AI provider + model? Who pays per-girl?

### Build #4 — Name it (10 min)
**Submission #4** — *christen the brand.*

| Field | Spec |
|---|---|
| Day | 1 |
| Phase | Build |
| Prompt | "Now give it a name. Short, sayable, ownable." |
| Input type | `short_text`, 40 char cap, min 2 chars |
| Storage slot | `Brand.name` |
| Gating | required |
| Optional helper | "Stuck? Ask Rayda for 5 name options based on your idea." — second AI call, returns 5 candidate names she can pick from or use as inspo. |

**Slide content needed:** 3 example names with rationale ("Snail Mail" — slow + nostalgic, "Tinkerbox" — playful + open-ended). Shows the WHY behind a name.

### Build #5 — Vibe Image with AI (25 min)
**Submission #5** — *first AI image generation.*

This is the most fun phase. She writes a prompt → AI returns an image → she iterates 2-3 times → saves her favorite.

| Field | Spec |
|---|---|
| Day | 1 |
| Phase | Build |
| Prompt | "Not a logo yet. Just a feeling. If your brand were a poster — what would it look like?" |
| Input type | `ai_generated_image` |
| Storage slot | `Artifact` (day=1, type="vibe-image", url=storage URL, metadata=`{ prompt: "the string she wrote" }`) |
| Gating | optional (some girls might skip — Rayda accepts skip with grace) |
| Iteration UX | 3 attempts max, each gens 2 options, she picks. |

**Slide content needed:**
- Side-by-side: "if you say 'a logo for a kid app'..." (bland) vs "an oil-paint poster of a tiny robot holding a paper plane, sunset background, warm pinks" (vibey). Drives the lesson on prompting.
- A few example vibe prompts she can riff off.

---

## Phase 4 — Share (15 min, 2 slides)

**Goal:** Surface the *feeling* of the brand, not just the facts.

### Submission #6 — Feeling Words

| Field | Spec |
|---|---|
| Day | 1 |
| Phase | Share |
| Prompt | "What does your brand FEEL like? Pick 3." |
| Input type | `chips_pick` (multi-select, exactly 3) |
| Chip cloud | ~16 pre-defined chips: *bold · quiet · playful · soft · fierce · dreamy · sharp · warm · loud · honest · weird · cozy · clever · brave · wild · grounded* |
| Storage slot | `Brand.feelingWords` (string[]) |
| Gating | required |

**Slide content needed:** a slide showing the chip cloud + the rule ("3 only — make them count").

**Optional moment (no submission):** "Look at your neighbor's 3 words. Different?" — fast pair share, 60 seconds.

---

## Phase 5 — Reflect (5 min, 1 slide)

**Goal:** Compress her work into a moment she remembers.

**Read-back template** (Rayda's voice, dynamically rendered from her submissions):
> *"Okay, founder. Today you said your world bugs you about **{worldDump.frustrates}**. You're building for **{worldDump.wantsToHelp}**. Your brand is **{brand.name}** — **{brand.description}**. It feels **{feelingWords[0]} · {feelingWords[1]} · {feelingWords[2]}**. Lock it in?"*

**Slide content needed:** just the read-back layout. No new content — the data fills in.

**Final action:** big "Lock it in →" button. Triggers `DayProgress(day=1, status='COMPLETED')`. Unlocks Day 2.

---

## What the content team owes to ship Day 1

For each slide above, send a markdown file (`content/days/day-1.md`) or Notion page with:

- [ ] Hook copy (1 line, Rayda voice)
- [ ] Context slides 2.1–2.4: copy + example images you want to use
- [ ] 5 Build prompts, exact wording (including sub-prompts)
- [ ] Build #3 AI ideation flow: the prompt template Rayda builds. *Example placeholder:* `"You are a brand-coach for an 8-13yo founder. Based on these inputs ({frustrates}, {wantsToHelp}, {loves}, {audience}), suggest 5 short brand ideas (1 sentence each)."`
- [ ] Build #5 example vibe prompts to seed the lesson (2-3)
- [ ] Feeling-word chip list (lock the 16 chips)
- [ ] Reflect read-back tone — confirm the template above

---

## What dev (Sarah / Claude) owes back

- [ ] Day 1 route shell at `/day/1` walking through the 5 phases
- [ ] Autosave on each Build submission
- [ ] AI ideation server action (Build #3) — wires to chosen AI provider
- [ ] AI image gen server action (Build #5) — wires to chosen image-gen provider, uploads result to `girlsphotos` bucket
- [ ] "Lock it in" button → `completeDayAction(1)` → updates `DayProgress` → unlocks `/stage/2`
- [ ] `/brand` poster updates automatically as fields land
- [ ] Admin view at `/admin/girls/[id]` shows Day 1 answers + the vibe image

---

## Open questions content/Sarah needs to decide

1. **AI text provider for Build #3** (ideation): OpenAI (`gpt-4o`) vs Anthropic (`claude-sonnet-4`). Either works; ~$0.005 per girl per ideation call. **Recommend: Anthropic claude-sonnet-4** for quality + same vendor as Claude Code so one billing relationship.
2. **AI image provider for Build #5** (vibe image): OpenAI `gpt-image-1` vs Replicate (Flux, SDXL) vs Stability. **Recommend: OpenAI `gpt-image-1`** — ~$0.04 per image, kids will get 3 attempts = ~$0.12/girl, easy to integrate.
3. **API key management** — your OpenAI/Anthropic key in Vercel env vars, you absorb the cost? Or attach to a CODED billing account?
4. **Chip cloud — confirm the 16 words.** Want to add Arabic-flavored ones? (e.g., *halawa* (sweet), *jameel* (beautiful) as bilingual options?)
5. **Rayda's prompt template for Build #3** — do you want me to draft it, or will content draft and you edit?
6. **Pair-share moment in Share** — keep (girls show each other) or drop (portal-only)?
7. **Skip rules** — Build #5 (vibe image) is currently optional. Are you OK with a girl finishing Day 1 without making an image? My take: yes — some kids freeze on image gen; we don't want it to gate the day.
8. **Per-day time budget** — does 3 hours fit the actual camp schedule? If shorter, Build #1 + #5 are the trim candidates.

---

## Suggested slide count for content team

≈ **14-16 slides**:
- 1 Hook
- 4 Context (2.1–2.4)
- 6 Build (intro per submission, can collapse some)
- 1 Share
- 1 Reflect
- 1-2 transition/break slides

---

## Next step

When you have day-1.md drafted (or even half-drafted), tell me. I'll start building the `/day/1` shell in parallel — phase routing + the first 2 submissions (World Dump + Target Audience) which don't need AI keys. We'll connect Build #3 + #5 once you've picked the AI providers.
