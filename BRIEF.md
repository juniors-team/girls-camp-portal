# Girls Camp Portal — Build Brief

> Web app for Coded Juniors **Girls Camp**. Each girl logs in, gets day-by-day guided AI prompt builders, generates her brand assets, uploads them back. By Launch Day, her portal is her founder dashboard.

**Deadline:** June 20 (~25 days from kickoff)
**Hosting:** Replit (migrate to dedicated server later if needed)
**Build approach:** Solo with Claude Code

---

## 1. Locked decisions

| Area | Decision |
|---|---|
| **Scope** | Full 9-day portal, end-to-end |
| **Users** | 90 girls total (45 × 2 periods), ages 8–13 |
| **Login** | Squad code + member number (e.g. `STUDIO-PINK-07`) — no emails for girls |
| **Roles** | Admin (you + squad leads share view) + Girl |
| **Account creation** | Pre-generated CSV import before camp |
| **Visual vibe** | Modern Gen-Alpha girls aesthetic — editorial structure + playful color + premium-cute (think Drunk Elephant / Rare Beauty / Olipop). Final colors TBD by brand team. |
| **Founder Bot** | One named character across all 9 days. Name TBD. |
| **AI generation flow** | **Manual paste — NO API costs.** Portal builds perfect prompts → girl pastes into Gemini/Pollinations/Higgsfield → uploads result back. |
| **Physical brand book** | Still exists alongside portal. Portal complements, doesn't replace. |
| **Activities** | Out of scope for portal v1 — managed via Notion |

---

## 2. Recommended tech stack

**Frontend + backend in one codebase (fastest for solo build):**

| Layer | Tool | Why |
|---|---|---|
| Framework | **Next.js 15** (App Router) | Full-stack in one repo, deploys cleanly to Replit |
| Language | TypeScript | Catches bugs Claude Code would otherwise ship |
| Styling | **Tailwind CSS v4** + shadcn/ui components | Fastest path to a polished UI |
| Auth | **Custom code-based auth** (no external service) | Squad codes are simple — bcrypt the codes, sessions in cookies |
| Database | **SQLite via Prisma** (local file) OR **Supabase Postgres** | SQLite is simpler for MVP; Supabase if you want auth/storage bundled |
| File storage | **Local filesystem on Replit volume** OR **Supabase Storage** | Match the database choice |
| Image preview | **next/image** | Built-in optimization |
| Deployment | Replit | Already chosen |

**Why this stack:**
- One repo, one deploy, one developer (you)
- Claude Code knows Next.js deeply
- SQLite + local files = zero external services in MVP
- Easy to migrate to Postgres + S3 later when scaling

**Alternative (even simpler):** Vite + React + tRPC + Prisma + SQLite. Slightly less batteries-included but faster to iterate.

---

## 3. Data model

```prisma
// schema.prisma — initial sketch

model Squad {
  id          String   @id @default(cuid())
  name        String   // "Studio Pink"
  color       String   // "#F4D9E0"
  period      Int      // 1 or 2
  girls       Girl[]
}

model Girl {
  id          String   @id @default(cuid())
  squadId     String
  squad       Squad    @relation(fields: [squadId], references: [id])
  memberCode  String   @unique  // "STUDIO-PINK-07"
  passcode    String   // bcrypted simple PIN (e.g. 4 digits)
  firstName   String
  lastName    String?
  age         Int
  photoUrl    String?  // taken Day 0
  brand       Brand?
  artifacts   Artifact[]
  dayProgress DayProgress[]
  createdAt   DateTime @default(now())
}

model Brand {
  id              String   @id @default(cuid())
  girlId          String   @unique
  girl            Girl     @relation(fields: [girlId], references: [id])
  name            String?  // brand name (filled Day 1, edited until locked)
  tagline         String?
  description     String?  // who it's for, what it does
  feelingWords    String[] // 3 words from Day 2
  brandColors     Json?    // { main: "#...", accent1: "#...", accent2: "#..." }
  brandVoiceUses  String[]
  brandVoiceNever String[]
}

model Artifact {
  id          String   @id @default(cuid())
  girlId      String
  girl        Girl     @relation(fields: [girlId], references: [id])
  day         Int      // 1–9
  type        ArtifactType
  url         String   // file path or external URL
  metadata    Json?    // prompt used, settings, etc.
  createdAt   DateTime @default(now())
}

enum ArtifactType {
  IDEA_NOTE
  MOOD_BOARD_IMAGE
  LOGO
  SITE_URL
  AD_VIDEO
  STORYBOARD_FRAME
  BOOTH_PHOTO
  POLAROID
  PROMPT_HISTORY
}

model DayProgress {
  id         String   @id @default(cuid())
  girlId     String
  girl       Girl     @relation(fields: [girlId], references: [id])
  day        Int      // 1–9
  status     ProgressStatus @default(NOT_STARTED)
  completedAt DateTime?

  @@unique([girlId, day])
}

enum ProgressStatus {
  NOT_STARTED
  IN_PROGRESS
  COMPLETED
}

model Admin {
  id          String   @id @default(cuid())
  email       String   @unique
  passwordHash String
  role        AdminRole @default(SQUAD_LEAD)
}

enum AdminRole {
  ADMIN
  SQUAD_LEAD
}
```

---

## 4. Information architecture

### Public routes

| Route | Purpose |
|---|---|
| `/` | Marketing landing page (optional MVP, can be `/login` redirect) |
| `/login` | Squad code + passcode login |
| `/admin/login` | Admin login (email + password) |

### Girl routes (authenticated)

| Route | Purpose |
|---|---|
| `/dashboard` | Today's mission + brand snapshot + day progress |
| `/day/[n]` | The day's flow — Hook → Context → Build → Share → Reflect |
| `/day/[n]/prompt` | Prompt builder wizard for that day |
| `/brand` | Her full brand kit (name, colors, logo, tagline, voice) |
| `/artifacts` | Gallery of everything she's made |
| `/profile` | Her photo, squad, founder bot greeting |

### Admin routes

| Route | Purpose |
|---|---|
| `/admin` | Camp-wide dashboard (progress, stuck girls, all artifacts) |
| `/admin/squad/[id]` | Single squad view — all 7–8 girls' progress |
| `/admin/girl/[id]` | Single girl's full record |
| `/admin/import` | CSV import for pre-camp account creation |
| `/admin/export` | Day-by-day artifact export (e.g. 3D print queue for Day 2 logos) |

---

## 5. The 9-day flow architecture (reusable pattern)

Every day has the same 5-phase structure based on the pedagogy framework:

```
Day N route flow:
  1. HOOK     — short copy + image/video, "Today's mission" framing
  2. CONTEXT  — the founder concept of the day, 1–2 examples
  3. BUILD    — the prompt builder wizard (the meat)
  4. SHARE    — squad share prompt + brand book reference
  5. REFLECT  — 1–2 questions, mark day complete
```

The **BUILD** phase is the only thing that differs heavily by day. Everything else is templated.

### Day-by-day BUILD specifications

| Day | Build module | Output saved |
|---|---|---|
| Day 1 | **Idea Funnel** — World Dump form → AI prompt builder → paste flow → save idea | `Brand.name`, `Brand.description` |
| Day 2 | **Logo Studio** — Vibe wizard → AI prompt → paste flow → upload logo | `Brand.brandColors`, `Artifact(LOGO)` |
| Day 3 | **Site Foundation** — Format picker + paper-wireframe upload + template choice tracker | `Artifact(SITE_URL)`, `Brand.siteFormat` |
| Day 4 | **Content Builder** — Headline generator wizard + branded image prompt builder | `Artifact(SITE_URL)` updated, brand voice fields |
| Day 5 | **Pitch Lab** — 5-bullet pitch builder + site lock + pitch checklist | `Brand.tagline`, pitch saved |
| Day 6 | **Storyboard Studio** — 5-frame wizard + consistency prompt builder per frame | `Artifact(STORYBOARD_FRAME) × 5–7` |
| Day 7 | **Ad Builder** — Clip pair picker + start/end frame prompts + final upload | `Artifact(AD_VIDEO)` |
| Day 8 | **Booth Builder** — Shadow box checklist + pitch lockdown rehearsal log | Pitch finalized, booth assets tracked |
| Day 9 | **Launch Day** — Live booth view + brand book signing + final reflection | Final reflection saved, all signatures collected |

---

## 6. The reusable Prompt Builder pattern

This is the most important UX component — used on Days 1, 2, 4, 6, 7. Build it once, reuse with different config per day.

### Pattern

```typescript
type PromptStep = {
  id: string;
  question: string;           // Friendly bot question
  helper?: string;            // Sub-text/example
  type: 'chips' | 'text' | 'textarea' | 'color-picker';
  options?: ChipOption[];     // For chips type
  multiple?: boolean;         // For chips: pick one or many
  required?: boolean;
};

type ChipOption = {
  value: string;
  label: string;
  description?: string;       // "Soft & dreamy — like clouds, watercolor"
  emoji?: string;
};

type PromptTemplate = {
  day: number;
  task: string;               // "logo", "ad-frame", etc.
  bot: { name: string; greeting: string };
  steps: PromptStep[];
  buildPrompt: (answers: Record<string, any>) => string;  // The algorithm
  targetTool: 'gemini' | 'pollinations' | 'higgsfield';
  targetUrl: string;          // URL to open with prompt pre-loaded if supported
};
```

### Day 2 (Logo) example config

```typescript
const day2Logo: PromptTemplate = {
  day: 2,
  task: "logo",
  bot: {
    name: "Nova",  // TBD
    greeting: "Let's design your logo! Answer a few quick questions and I'll build the perfect prompt for you."
  },
  steps: [
    {
      id: "vibe",
      question: "What's your brand's vibe?",
      helper: "Pick the one that feels most like YOU.",
      type: "chips",
      options: [
        { value: "soft-dreamy", label: "Soft & Dreamy", description: "Clouds, watercolor, soft pinks", emoji: "☁️" },
        { value: "bold-loud", label: "Bold & Loud", description: "Big shapes, bright colors, energy", emoji: "⚡" },
        { value: "elegant-chic", label: "Elegant & Chic", description: "Clean lines, neutrals, sophisticated", emoji: "🤍" },
        { value: "playful-fun", label: "Playful & Fun", description: "Cartoon-y, bouncy, full of personality", emoji: "🎀" },
        // ... 4–6 total
      ],
      required: true
    },
    {
      id: "style",
      question: "What style should your logo have?",
      type: "chips",
      options: [
        { value: "illustrated", label: "Illustrated", emoji: "🎨" },
        { value: "geometric", label: "Geometric", emoji: "◆" },
        { value: "handwritten", label: "Handwritten", emoji: "✍️" },
        { value: "minimal", label: "Super Simple", emoji: "○" },
      ],
      required: true
    },
    {
      id: "colorMood",
      question: "What colors does your brand live in?",
      type: "chips",
      options: [
        { value: "pastel", label: "Soft Pastels", emoji: "🌸" },
        { value: "neon", label: "Bright & Bold", emoji: "💥" },
        { value: "earthy", label: "Earthy & Natural", emoji: "🌿" },
        { value: "jewel", label: "Rich & Jewel-toned", emoji: "💎" },
        { value: "mono", label: "Black & White", emoji: "⚫" },
      ],
      required: true
    },
    {
      id: "brandName",
      question: "What's your brand called?",
      type: "text",
      required: true
    },
    {
      id: "description",
      question: "What does your brand make or do? Tell me in one sentence.",
      helper: "Example: 'A skincare brand for girls with sensitive skin.'",
      type: "textarea",
      required: true
    }
  ],
  buildPrompt: (a) => `
A clean, minimal logo for a brand called "${a.brandName}".
${a.description}

Style: ${describeStyle(a.style)}, ${describeVibe(a.vibe)}.
Colors: ${describeColorMood(a.colorMood)}.

The logo should:
- Be recognizable in 1 second
- Work in one or two colors
- Look good big AND small
- Match the feeling of: ${a.vibe.split('-').join(' and ')}

Generate the logo as a clean vector-style design on a plain background.
  `.trim(),
  targetTool: "gemini",
  targetUrl: "https://gemini.google.com/app"
};
```

### UX flow for any prompt builder

1. **Bot greeting** — friendly intro for the day's task
2. **Wizard steps** — one question per screen, chunky chip buttons + text inputs
3. **Prompt preview** — show the built prompt in a nice card, let her edit if she wants
4. **"Copy & Open [Tool]" button** — copies to clipboard, opens tool in new tab
5. **"I'm back, here's what I made" upload screen** — drag-drop her result
6. **Save to brand kit** — confirms and marks day progress

---

## 7. Founder Bot — character spec

**One bot, one personality, named.** Used in greetings, step questions, transitions, encouragement, and reflection prompts.

### Personality direction
- Warm older-sister vibe (not babyish, not authoritative)
- Uses founder language naturally
- Celebrates small wins out loud
- Asks questions, doesn't just instruct
- Mild humor, never sarcastic
- Reads as 18–22 years old to the girls

### Name shortlist
- **Nova** — energetic, bright, modern
- **Iris** — creative, soft, artistic
- **Lumi** — warm, glowing
- **Sage** — wise but young
- **Echo** — playful, tech-friendly
- **Coco** — chic, brand-y
- **Juno** — founder-coded

### Visual representation
- Option A: Simple illustrated avatar (consistent across all touchpoints)
- Option B: No avatar, just name and personality in copy
- Option C: AI-generated mascot illustration (one image, used everywhere)

**Decision needed before Day 1 of build.**

### Sample bot copy

| Moment | Bot voice |
|---|---|
| Day 1 greeting | "Hey founder! Today's the day we find your spark. Let's go." |
| Mid-wizard encouragement | "Loving this. Keep going." |
| Empty input nudge | "Take your time. This one matters." |
| Prompt preview | "Here's your prompt. Looks good? Let's send it to Gemini." |
| Upload success | "That's IT. Saving to your brand kit." |
| Day complete | "Day 1, done. Tomorrow your brand gets a face." |

---

## 8. Visual direction

### Aesthetic anchor
**Modern Gen-Alpha girls brand aesthetic** — what Drunk Elephant, Rare Beauty, Olipop, Glossier, and Stanley all share:
- Editorial structure (clean grid, generous whitespace, elegant typography)
- Playful saturated color (not pastel-only — saturated brights mixed with soft tones)
- Chunky sticker-pack moments (badges, fun shapes — used as accents, not the foundation)
- Premium cute (cute but never babyish — must read as cool to a 13-year-old)

### Typography
- **Display font:** Something with personality but not gimmicky. Candidates: Fraunces, Recoleta, Söhne Breit, GT Maru
- **Body font:** Clean sans-serif. Candidates: Inter, GT America, Söhne

### Color system (placeholder until brand team locks)
- Primary: deep brand pink or coral
- Accent 1: soft lavender or sky
- Accent 2: warm gold or peach
- Neutrals: warm cream + soft charcoal (avoid pure black/white)

### Component patterns
- **Big chunky chip buttons** for wizard choices (60px+ tall, satisfying tap targets)
- **Card-based layouts** — every section is a soft-shadowed card with rounded corners (16px+)
- **Generous whitespace** — never crowd
- **Hand-drawn or sticker-style icons** alongside system icons
- **Soft micro-animations** — hover states, success states, page transitions
- **Photography style:** real girls in soft natural light, never stock-stiff

### What to AVOID
- Generic SaaS look (boring blue, Roboto, flat cards)
- Babyish (no rainbow gradients, no Comic Sans, no overly-childish illustrations)
- Corporate "kids learning code" look (no Scratch-vibe blocks)
- Cluttered (overdesigned headers, too many CTAs)

---

## 9. Build order (25-day plan)

**Week 1: Foundation (Days 1–6)**
- Day 1–2: Project setup (Next.js, Prisma, Tailwind, shadcn, Replit deploy)
- Day 3–4: Auth (squad code login + admin auth)
- Day 5: Data model + CSV import for accounts
- Day 6: Layout shell (nav, dashboard skeleton, Founder Bot avatar component)

**Week 2: Day 1 + reusable prompt builder (Days 7–13)**
- Day 7–9: Build the reusable Prompt Builder pattern (wizard, prompt preview, paste flow, upload)
- Day 10–11: Day 1 (Idea Funnel) flow end-to-end
- Day 12: Brand kit page (where saved data shows up)
- Day 13: Test Day 1 with a real 10-year-old, iterate

**Week 3: Days 2–5 (Days 14–20)**
- Day 14–15: Day 2 (Logo Studio) — reuses prompt builder
- Day 16: Day 3 (Site Foundation)
- Day 17: Day 4 (Content Builder) — reuses prompt builder
- Day 18: Day 5 (Pitch Lab)
- Day 19: Admin dashboard (camp-wide progress view)
- Day 20: 3D print queue export (Day 2 logos to CSV/zip for printing)

**Week 4: Days 6–9 + polish (Days 21–25)**
- Day 21: Day 6 (Storyboard Studio)
- Day 22: Day 7 (Ad Builder)
- Day 23: Day 8 (Booth Builder) + Day 9 (Launch Day view)
- Day 24: Polish, mobile responsiveness, bug fixes
- Day 25: Final deploy + test with full mock camp data (90 fake girls)

---

## 10. Open decisions (parking lot — handle as we go)

- **Founder Bot name** — pick before Day 1 of build
- **Founder Bot visual** — avatar / no avatar / illustration?
- **Final brand colors** — brand team decision
- **Camp name** — still in ideation (Founders Club is internal codename)
- **CSV import schema** — confirm columns (firstName, lastName, age, squad, period)
- **Squad code format** — `STUDIO-PINK-07` confirmed, or simpler?
- **Photo upload** — Day 0 photo capture: from phone, from laptop webcam, or upload?
- **3D print queue export** — what format does the 3D print operator need? (PNG zip + CSV manifest?)
- **Brand book digital mirror** — phase 2? Or partial in v1?

---

## 11. Reference docs

- **Pedagogy Framework:** `coded_juniors_pedagogy_framework.docx` (in project files)
- **Camp lesson plan:** `founders_club_camp_v1.docx` (full 9-day plan with phase tables)
- **Activities Hub:** Notion page (separate)
- **Main Girls Camp Notion page:** https://www.notion.so/codedhome/Girls-Camp-358021af4a1880e89577f22604da9adc

---

*Brief v1 — created May 13, 2026 · for handoff to Cowork build session*
