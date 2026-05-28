# Day 1 — Ideation · Lesson Plan

**Stage 1 of 6 · The girl finds her spark.**

This file is the *teaching foundation* for Day 1. Slides, Rayda copy, and the `/day/1` code all build from here. Not for girls — for the people designing what girls see.

Pairs with [`../DAY_1_PLAN.md`](../DAY_1_PLAN.md) (submission contract) and [`../RAYDA_VOICE.md`](../RAYDA_VOICE.md) (voice rules).

---

## 1. Header

| | |
|---|---|
| **Age bracket** | 8–10 primary · 11–13 via extension challenges |
| **Duration** | ~3 hours (Hook 15 · Context 20 · Build 90 · Break 15 · Share 15 · Reflect 5) |
| **Prerequisite** | Day 0 complete (logged in, photo captured, met Rayda) |
| **The project today** | One locked brand: name + one-sentence description + audience + 3 feeling words + one AI vibe image |
| **Hook style** | **Time Machine reveal** — meet 3 real women founders across 1,400 years, then place herself as Founder #4. Plants identity *before* any explanation. |
| **Two values planted today** | **Trust** (a brand is a promise you keep) · **Craft** (prompting is a skill you sharpen) |
| **Callback to** | Day 0 — *"yesterday you walked in. today you start building."* |
| **Hook into** | Day 2 (Brand Story) — *"tomorrow your brand gets a face."* |

---

## 2. Learning Outcomes

Three outcomes, one of each required type. Verbs drawn from the 8–10 bracket bank (*Explain · Use · Modify · Create*). Each is observable, measurable, and tied directly to today's project.

🟡 **Concept Understanding**
**The girl can explain what a brand is in her own words and name one problem her brand solves.**
↳ *Measured by:* Reflect read-back; admin-view free-text on `Brand.description`.

🔵 **Technical Skill**
**The girl can use an AI tool to generate 3–5 brand ideas by writing a prompt that includes a problem, an audience, and a vibe.**
↳ *Measured by:* `PromptHistory` for Build #3 — does the prompt she sent name a problem + a who + a feeling?

🟢 **Application / Ownership**
**The girl can create one locked brand identity — name + one-sentence description + 3 feeling words — that's recognizably hers, not the AI's.**
↳ *Measured by:* `Brand.name`, `Brand.description`, `Brand.feelingWords` populated and ≠ verbatim AI output.

🟣 **Extension (optional, 11–13 or fast finishers)**
**The girl can iterate an AI image prompt at least twice to land on a vibe image that feels like her brand.**
↳ *Measured by:* `PromptHistory` for Build #5 shows ≥ 2 attempts before the saved `Artifact`.

---

## 3. Founder Roster (Time Machine cast)

The 3 women Rayda introduces in the Hook. Picked so each one is *recognizably specific* (gender + Arab + Kuwaiti where possible) per the role-model research — the closer the trait match, the bigger the identity lift. All framed culturally/historically, not religiously.

| # | Founder | Era | Wild fact (what Rayda says first, before name reveal) |
|---|---|---|---|
| 1 | **Khadija (RA)** | Mecca, ~600 AD | *"Her camel caravan was bigger than every other man's in Mecca. Combined. She traded with Syria, Yemen, Basra — and hired the man she'd later marry as her employee first."* |
| 2 | **Sara Akbar** | Kuwait, 1991 → today | *"The Gulf War just ended. 42 oil wells are on fire across Kuwait. Out of the smoke, one woman shows up to put them out."* |
| 3 | **[Ever Bakery owner — name TBD, Sarah to confirm]** | Kuwait, today | *"There's a bakery in Kuwait you've probably eaten from. The owner is a woman who started it from one recipe."* |
| 4 | **Her** | The girl's chair, now | *"There's a girl sitting at a desk. She's got something bothering her. She's about to do something about it. That girl is you."* |

**Visual treatment:** simple illustrated portraits for 1–3 (Khadija is illustrated since no photos exist; Sara Akbar real photo; Ever Bakery owner real photo with permission OR illustrated). Number 4 = her own avatar from Day 0 photo capture.

**Pacing:** each founder = ~60–75 sec. Total roster = ~4 min. Plus pivot to *"now you"* = ~5 min for the whole Time Machine sequence.

**Reveal mechanic:** one-tap reveal. Rayda drops the wild fact, "Guess?" button appears, girl taps when ready, name + portrait pop in with a small flourish. No typing.

---

## 4. Concept Ladder

Six concepts in the order they land. Each is a mental move the girl makes today. Rayda introduces each one with a one-liner — the slide title and the bot line come from here. Concepts 2 and 5 are also where the *values* (Trust, Craft) get named explicitly.

### 1 · Problems are seeds 🌱
**Land in:** Hook (right after the Time Machine, into the world-dump setup).
**Definition (kid-version):** Every brand on earth started as one thing that bothered one person, or one thing one person loved too much to stop talking about. The thing in your head is the seed.
**Why it matters today:** The world-dump (Build #1) needs the girl to believe *her* annoyances and obsessions are legit material — not too small, not too weird.
**Rayda one-liner (Tone A):**
> *"Khadija had a thing she went after. Sara Akbar had a thing. Today the thing is yours. What's bugging you out there?"*

### 2 · A brand is a promise → Value: Trust 🤝
**Land in:** Context (after the world-dump setup).
**Definition (kid-version):** A brand isn't a logo. A brand is a promise people remember. Lego promises *build anything*. Spotify promises *your music, wherever*. When you keep your promise over and over, people TRUST you. That's how brands actually work.
**Value named here:** **Trust** — the first of the values that make a brand actually work. *"Trust is the brand. Everything else is decoration."*
**Why it matters today:** Decouples "brand" from "logo" — Day 2 is where the visual lives. Today the work is at the promise/trust layer.
**Rayda one-liner (Tone B):**
> *"A brand isn't the picture. It's the promise. Lego promises 'build anything.' What does yours promise? That promise is your trust account with the world."*

### 3 · Every promise has a who 🎯
**Land in:** Context → Build #2 (Target Audience).
**Definition (kid-version):** A promise meant for everyone reaches nobody. Pick one specific person — your little brother, a grandma, a friend who can't read yet. That person is who you're building for.
**Why it matters today:** Vague audience = vague brand. AI ideation (Build #3) only works if the prompt has a real "who."
**Rayda one-liner (Tone B):**
> *"Who is this for? Not everyone — pick one person. Your sister? A 5-year-old? Someone's grandma?"*

### 4 · AI is your fast partner, not your boss 🤖
**Land in:** Build #3 (Ideation with AI).
**Definition (kid-version):** AI can spit out 10 brand ideas in 30 seconds while you'd come up with 2 alone. That's the *partner* part. But you live in your world. You pick the idea. You name it. AI doesn't know your spark — you do.
**Why it matters today:** Frames the manual-paste flow philosophically. The portal isn't "ask AI to be your founder" — it's "use AI to brainstorm faster, then pick like a founder."
**Rayda one-liner (Tone A → B):**
> *"Watch this. I take your stuff — what bugs you, who it's for — and I hand it to AI. AI gives us 5 ideas. You pick. AI doesn't know your spark. You do."*

### 5 · Prompting is a craft → Value: Craft 📝
**Land in:** Build #3 and Build #5.
**Definition (kid-version):** Talking to AI is a skill. Three rules: **be specific** (not "a cat" — "a sleepy orange cat on a beanbag"); **give context** (tell it WHO it's for and WHY); **iterate** (first try is usually meh — adjust and try again). Doing it well = craft.
**Value named here:** **Craft** — the second of the values that make a brand actually work. *"Craft is doing the thing well, on purpose. Not lazy. Not sloppy. Specific."*
**Why it matters today:** This is the most transferable skill of the whole camp. They'll prompt every day. Today is where it lands.
**Rayda one-liner (Tone B):**
> *"AI is only as good as how you talk to it. Three rules: be specific, say who it's for, and don't quit on the first try. That's craft."*

### 6 · Vibe before logo 🌸
**Land in:** Build #5 (Vibe Image).
**Definition (kid-version):** Before your brand has a logo, it has a *feeling*. A poster of how it should feel. Warm? Sharp? Dreamy? That feeling guides every visual choice you'll make on Day 2 and after.
**Why it matters today:** Manages expectations — they don't leave Day 1 with a finished logo. They leave with a feeling that *unlocks* the logo on Day 2.
**Rayda one-liner (Tone B):**
> *"Not a logo yet. A feeling. If your brand were a poster on someone's wall — what would it look like?"*

---

## 5. Vocabulary

Use these exact definitions in slides and helper text — consistency matters more than cleverness.

### Core terms (used Day 1)

| Term | Definition (kid-version) |
|---|---|
| **Founder** | Someone who turns one idea in her head into a real thing the world can see. |
| **Brand** | A promise people remember. Not the logo — the feeling and the thing it promises. |
| **Audience** | The specific person your brand is for. The more specific, the stronger. |
| **Prompt** | What you tell an AI to make it do something useful. The clearer the prompt, the better the answer. |
| **Iterate** | Try, look at what you got, change it, try again. Iteration is how good things get good. |
| **Vibe** | The feeling something gives off before you read a single word. |
| **Spark** | The thing that bugs you, or the thing you love too much to shut up about — the seed of your brand. |
| **Lock it in** | Save it permanently. After this, it's *yours* and shows up on your brand kit. |

### The 7 values that make a brand actually work

Two get *named* on Day 1 (Trust + Craft). The rest get *planted* — used in Rayda's language but not formally introduced. They'll surface explicitly over Days 2–9 as relevant.

| Value | What it means | Lands explicitly on |
|---|---|---|
| **Trust** | Your brand is a promise. Keep it, over and over. People remember. | **Day 1** (Concept 2) |
| **Craft** | Do the thing well, on purpose. Specific. Not lazy. | **Day 1** (Concept 5) |
| **Honesty** | Don't pretend to be what you're not. Say what's true about your brand. | Day 2 |
| **Care** | Go beyond what people expect. That's how brands get loved, not just used. | Day 4 |
| **Fairness** | Who you serve matters. Who you don't serve matters too. | Day 6 |
| **Discipline** | The daily build. Showing up to the work when it's boring. | Day 7 |
| **Growth** | Your brand grows. You grow. The two are the same thing. | Day 9 |

**Words to use sparingly or avoid in slides** (per RAYDA_VOICE.md): *lesson · activity · assignment · learn · students · users · little · cute*. Use *build · founder · brand · today's work* instead.

---

## 6. Arc Beats

The day in order. Each beat has: time, anchoring problem (what the girl feels), what happens, Rayda's energy/tone, and the concept(s) that land.

---

### 🌅 HOOK — 15 min · WONDER beat

**Anchoring problem (the felt question):** *"Why am I here, and what does this have to do with me?"*

**What happens:**
1. **Time Machine reveal — 5 min.** Three founders, one wild fact each, one-tap reveal. (See §3 Founder Roster.) Ends with "*That girl is you.*"
2. **The provocation — 5 min.** Rayda pivots: *"Khadija had a thing. Sara had a thing. The bakery owner had a thing. What's yours?"* No submission yet — just a question planted, identity claimed.
3. **Setup for the day — 5 min.** Rayda outlines what the next 3 hours look like, in one short paragraph: *"By the end of today you'll have a brand. A name. What it promises. Who it's for. How it feels. That's the work."*

**Rayda energy:** **Tone A — Opener.** High energy. Cinematic. Lots of pauses. This is the only place in Day 1 Rayda gets to be a *performer.* After Hook she shifts to Coach for the rest of the day.

**Concepts landing:** Concept 1 (Problems are seeds) — implicit. The founders all had a thing. So does she.

**Visual moves:**
- Sandstorm/blur transitions between time stops
- One-tap "Guess?" reveal button
- Each founder gets ~60–75 sec of screen time
- Closing frame: her own avatar (from Day 0 photo) appears as Founder #4

---

### 🧠 CONTEXT — 20 min · WONDER beat (rolling into CREATION)

**Anchoring problem:** *"What is a brand actually, and why does it matter?"*

**What happens:**
1. **Concept 2 — A brand is a promise. Trust gets named.** (5 min)
2. **Concept 3 — Every promise has a who.** (5 min)
3. **Examples that land:** Lego (build anything), Spotify (your music wherever), a Kuwait brand the girls know (Sa'sa? Their school's snack lady? Sarah picks). (5 min)
4. **Bridge to the build:** *"Okay. We've met the women. We know what a brand is. Now you build yours."* (5 min)

**Rayda energy:** **Tone B — Coach.** Lower energy, direct, helps her see the mental model without lecturing.

**Concepts landing:** Concept 2 (brand = promise, value: Trust) · Concept 3 (every promise has a who).

**Visual moves:**
- Real brand examples on screen — logos + their promise written out
- One slide per concept, max 12 words of text on each per RAYDA_VOICE.md visual-first rule

---

### 🛠 BUILD — 90 min · CREATION beat

The five submissions. Each one autosaves. Each one feeds the next. See `DAY_1_PLAN.md` for the full submission contract — this section gives the *teaching* layer.

#### Build #1 — World Dump (15 min)
**Concept:** Concept 1 (Problems are seeds) — now active.
**Rayda's frame:** *"Dump your world. Three quick prompts. No wrong answers — honest beats polished."*
- (a) What bugs you?
- (b) Who needs help that no one's helping?
- (c) What do you love so much you'd talk about it all day?
**Energy:** Tone B, sub-prompts come one at a time, never all three on screen at once.

#### Build #2 — Target Audience (15 min)
**Concept:** Concept 3 (Every promise has a who) — now active.
**Rayda's frame:** *"Pick the one from your dump that lights you up most. Now — who are you fixing this for?"*
**Energy:** Tone B. One worked example shown ("For kids 6–10 who can't read yet, by their older siblings"), then her turn.

#### Build #3 — Ideate with AI (25 min) ⭐
**Concept:** Concept 4 (AI is your partner) + Concept 5 (Prompting is craft, value: Craft).
**The teaching climax of the day.**
**Rayda's frame:**
> *"Watch this. I'm going to build a prompt using YOUR stuff. Your dump. Your audience. Then we paste it into AI together, and AI hands us 5 ideas. You pick one. Or you write your own from the ideas. Either works."*

Flow:
1. Rayda shows the prompt being *built* from her Build #1+#2 answers (animation of the prompt assembling word by word).
2. She gets to *tweak* the prompt before sending. *"This is your prompt now. Edit anything that doesn't feel like you."*
3. She copies the prompt, opens Gemini in a new tab, pastes, returns with the 5 ideas.
4. Picks one OR writes her own.

**Energy:** Tone A pivoting to Tone B. The reveal of the assembled prompt is a small Wonder moment. Then back to coaching.

#### Build #4 — Name it (10 min)
**Concept:** Reinforces Concept 2 (the promise needs a name now).
**Rayda's frame:** *"Now give it a name. Short, sayable, ownable."*
Optional helper: *"Stuck? Ask AI for 5 name options — but you pick."*
**Energy:** Tone B. Three named examples shown (*Snail Mail*, *Tinkerbox*, plus one Kuwaiti example) with the WHY behind each name.

#### Build #5 — Vibe Image with AI (25 min)
**Concept:** Concept 6 (Vibe before logo) + Concept 5 (Craft, via iteration).
**Rayda's frame:** *"Not a logo yet. Just a feeling. If your brand were a poster on someone's wall, what would it look like?"*

Flow:
1. She writes a vibe prompt (Rayda gives 2–3 example vibe prompts in the helper).
2. Copies it, opens Pollinations or Higgsfield, pastes, returns with the image.
3. **Iteration is the lesson.** Up to 3 attempts. Each attempt is a chance to push *craft*: "What word would change if this isn't quite right yet?"
4. Picks her favorite, uploads, saves.

Optional skip allowed (per `DAY_1_PLAN.md`). Some girls freeze on image-gen — Rayda accepts skip gracefully and the day still locks.

**Energy:** Tone B. Iteration is celebrated specifically — naming the change she made (*"You added 'sunset' and it shifted everything. That's craft."*).

---

### ☕ BREAK — 15 min

Real-world break. Snacks, bathroom, squad chat. Portal pauses. Rayda says one line: *"Take 15. Drink something. Come back."*

---

### 🎤 SHARE — 15 min · PRIDE beat

**Anchoring problem:** *"Does anyone else see what I built?"*

**What happens:**
1. **Submission #6 — Feeling Words** (5 min). Pick 3 from a chip cloud of ~16. (Per `DAY_1_PLAN.md`.)
2. **Optional pair share** (10 min). Pull your squad in: *"Tell them your brand name, what it does, who it's for."* 60 sec each. Listen to your neighbor's. Notice what's different.

**Rayda energy:** **Tone C — Witness.** Warm. Names what each girl just did out loud. *"You picked 3 words. That's your brand's vibe locked in."*

**Concepts landing:** Reinforces all 6 by getting her to *say* her brand out loud.

**Why Share is non-negotiable:** per CODED Camp pedagogy, Share is sacred. If time gets tight, cut from Build #5 (vibe image is optional). Never cut from Share.

---

### 🪞 REFLECT — 5 min · PRIDE beat

**Anchoring problem:** *"What did I just do?"*

**What happens:** Rayda reads back a dynamically-rendered summary of her submissions:

> *"Okay, founder. Today you said your world bugs you about **{worldDump.frustrates}**. You're building for **{worldDump.wantsToHelp}**. Your brand is **{brand.name}** — **{brand.description}**. It feels **{feelingWords[0]} · {feelingWords[1]} · {feelingWords[2]}**. Lock it in?"*

Big "Lock it in →" button. Triggers `DayProgress(day=1, status='COMPLETED')` → unlocks Day 2.

**Rayda energy:** Tone C. The Day-complete moment (per RAYDA_VOICE.md):
> *"Day 1, done. You picked your spark. Tomorrow your brand gets a face."*

**Concepts landing:** Identity consolidation. She is now a founder *with a brand*, not just a girl at a desk.

---

## 7. Callbacks

**To Day 0:**
> *"Yesterday you walked in. Today you start building."*
Drops in the dashboard greeting when she logs in for Day 1.

**Into Day 2 (Brand Story):**
> *"Day 1, done. You picked your spark. Tomorrow your brand gets a face."*
Drops at the end of Reflect, on the Day-complete moment.

Both lines are Rayda Tone-C (Witness). Specific to *what she did*, not abstract praise.

---

## 8. Build-Rules Check

Confirming Day 1 satisfies the non-negotiables from CODED Camp Spark & Inspire pedagogy + the gamification-five.

**The five gamification rules** (from `coded-pedagogy/juniors-pedagogy-framework.md`):
- ✅ **Clear goals.** "Build one locked brand today" — stated in Hook, reinforced in Setup.
- ✅ **Visible progression.** Brand poster updates live as fields land. Progress bar visible.
- ✅ **Challenge curves.** Build #1 (easy: free-text dump) → Build #5 (hardest: iterate AI image). Difficulty rises.
- ✅ **Win states.** Each submission = a win. Lock-it-in moment = the big win.
- ✅ **Immediate feedback.** Autosave confirmations + Rayda's Tone-C celebrations per submission.

**The camp-specific build rules:**
- ✅ **Hook before instruction.** Time Machine = Wonder. Concepts don't show until Context (after Hook).
- ✅ **Output completability.** 5 submissions, all completable in 90 min Build. Build #5 is optional skip.
- ✅ **Share is sacred.** 15 min reserved, not negotiable. Cut from Build #5 if time tight.
- ✅ **Visual-first slides.** Concepts get one slide each, max 12 words text per slide.
- ✅ **Energy cues.** Tone A/B/C noted per beat in §6.

---

## 9. Common Failure Modes (and the move that catches each)

What to watch for + Rayda's catch.

| Failure mode | The move |
|---|---|
| **Girl types one-word answers in World Dump.** | Rayda Tone B nudge: *"Give me one more sentence. What's the part that actually bugs you?"* — gated soft-required at 5+ words. |
| **Girl picks "everyone" for audience.** | Rayda blocks gently: *"Everyone is nobody. Pick one person you know."* — validation: must include "a [person]" not "everyone." |
| **Girl pastes AI's idea verbatim as her brand description.** | Rayda Tone B: *"That's AI's words. What would YOU say if your sister asked what your brand does?"* Then she types her own. |
| **Girl freezes on the vibe image (Build #5).** | Rayda offers two paths: (a) try one of the 3 example prompts as a starting point, or (b) skip — *"image is optional. Your brand still locks without it."* |
| **Girl finishes all 5 submissions in 45 min and gets bored.** | Extension challenge unlocks (the 🟣 outcome): *"You've got time. Want to do the vibe image iteration challenge? Get to attempt 3, not attempt 1."* |
| **Girl gets stuck on naming (Build #4).** | Helper unlocks: *"Stuck? Ask AI for 5 name options based on your idea."* She picks or riffs. |
| **Share moment is awkward — squad won't talk.** | Rayda gives a template: *"My brand is called ___. It makes ___. It's for ___."* Three sentences each. No improv required. |

---

## 10. What this lesson plan feeds into

- **Slides** — each concept (§4) becomes 1 slide. Founder Roster (§3) becomes the Hook deck (~6 slides). Arc beats (§6) is the *order* the deck follows.
- **Rayda copy** — every Tone-A/B/C one-liner above is verbatim copy for the screen.
- **`/day/1` code** — the submissions (§6 Build) map 1:1 to `DAY_1_PLAN.md`'s contract. Failure-mode catches (§9) become validation rules and helper popups.
- **Admin view** — outcomes (§2) and measurement notes tell us what fields to surface in `/admin/girls/[id]`.

---

## Open items for Sarah to confirm before slides start

- [ ] **Ever Bakery owner name + photo permission.** I left it as `[TBD — Sarah to confirm]` in §3.
- [ ] **Fourth founder?** Right now it's 3 women + her. Adding a fourth (Shaima Bin Hussain? Sheikha Al-Bahar? Sa'sa's founder?) pushes Hook past 5 min. Worth it?
- [ ] **AI provider for Build #3** (text ideation). DAY_1_PLAN.md leaves this open. Recommend Claude (Anthropic, ~$0.005/girl/call) or Gemini (free tier).
- [ ] **AI image provider for Build #5.** Pollinations (free) vs Higgsfield (paid credits, used in your weekend deck). Recommend Pollinations for cost.
- [ ] **Pair share in Share phase** — keep (squad talks) or drop (portal-only)?

---

*Day 1 Lesson Plan v1.0 — Sarah, 2026-05-18. Ready to feed slides.*
