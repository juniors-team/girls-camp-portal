# Girls Camp Portal — BUILD INSTRUCTIONS

> Step-by-step runbook for building the portal. Designed to be followed in order by Claude Code (or any developer) in a Replit/Cowork session. Each step has a command, an expected output, and a "what to verify" check.

**Companion doc:** `BRIEF.md` — the project's design source of truth.
**Target deadline:** June 20 (25 days).
**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Prisma + SQLite · shadcn/ui · Replit hosting.

---

## How to use this document

1. Work through Phases 0 → 8 in order. Don't skip ahead.
2. Each phase has a **goal**, **tasks**, **verification step**, and **commit message**.
3. Commit after every phase. If something breaks, you can roll back to a known-good state.
4. When stuck, read the **decision points** sections — they explain why we chose what we chose.
5. The **deferred** section at the end lists everything intentionally NOT built in v1.

---

## Phase 0 — Replit project setup (Day 1, ~2 hours)

### Goal
Empty Replit project becomes a running Next.js 15 app with TypeScript, Tailwind, and shadcn/ui installed and visible at the Replit URL.

### Tasks

#### 0.1 Create the Replit project

- Create a new Repl: choose **Node.js** template (we'll configure manually)
- Name it `girls-camp-portal`
- Enable "Always On" if available (prevents sleep during camp)

#### 0.2 Initialize Next.js

Run in the Replit shell:

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-turbopack
```

When prompted "directory not empty," confirm overwrite. This creates the Next.js 15 scaffold with App Router, TypeScript, Tailwind v4, and the `src/` folder structure.

#### 0.3 Verify dev server runs

```bash
npm run dev
```

Open the Replit web preview. You should see the default Next.js welcome page.

#### 0.4 Install core dependencies

```bash
npm install prisma @prisma/client bcryptjs jose zod
npm install -D @types/bcryptjs tsx
```

| Package | Why |
|---|---|
| `prisma` + `@prisma/client` | Database ORM |
| `bcryptjs` | Hash squad passcodes |
| `jose` | JWT session tokens (lighter than next-auth for our use case) |
| `zod` | Input validation on all forms and API routes |
| `tsx` | Run TS scripts directly (for seed scripts) |

#### 0.5 Install shadcn/ui

```bash
npx shadcn@latest init
```

Answer prompts:
- Style: **Default**
- Base color: **Stone** (neutral starting point — brand colors get layered on top later)
- CSS variables: **Yes**

Then install the first batch of components we'll need:

```bash
npx shadcn@latest add button card input label dialog form
```

#### 0.6 Set up `.env`

Create `.env` in project root:

```env
DATABASE_URL="file:./dev.db"
SESSION_SECRET="REPLACE-WITH-LONG-RANDOM-STRING"
ADMIN_EMAIL="you@coded.kw"
ADMIN_PASSWORD_DEFAULT="ChangeMeAfterFirstLogin123!"
```

Generate `SESSION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Paste output into `.env`.

#### 0.7 Add `.env` to `.gitignore`

Confirm `.env` is in `.gitignore` (Next.js adds it by default). If not, add it.

### Verification

- `npm run dev` runs without errors
- Replit preview shows default Next.js page
- `package.json` lists all dependencies above
- `.env` exists and is gitignored

### Commit

```bash
git add . && git commit -m "Phase 0: Next.js + Tailwind + shadcn + Prisma deps installed"
```

---

## Phase 1 — Database setup (Day 2, ~3 hours)

### Goal
SQLite database with full schema, seeded with test squads and admin user.

### Tasks

#### 1.1 Initialize Prisma

```bash
npx prisma init --datasource-provider sqlite
```

This creates `prisma/schema.prisma`.

#### 1.2 Write the schema

Replace contents of `prisma/schema.prisma` with:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Squad {
  id        String  @id @default(cuid())
  name      String  // "Studio Pink"
  color     String  // "#F4D9E0"
  period    Int     // 1 or 2
  girls     Girl[]
  createdAt DateTime @default(now())
}

model Girl {
  id          String   @id @default(cuid())
  squadId     String
  squad       Squad    @relation(fields: [squadId], references: [id])
  memberCode  String   @unique  // "STUDIO-PINK-07"
  passcodeHash String  // bcrypted 4-digit PIN
  firstName   String
  lastName    String?
  age         Int
  photoUrl    String?
  brand       Brand?
  artifacts   Artifact[]
  dayProgress DayProgress[]
  createdAt   DateTime @default(now())
}

model Brand {
  id              String   @id @default(cuid())
  girlId          String   @unique
  girl            Girl     @relation(fields: [girlId], references: [id])
  name            String?
  tagline         String?
  description     String?
  feelingWords    String?  // JSON array as string (SQLite limitation)
  brandColors     String?  // JSON: { main, accent1, accent2 }
  brandVoiceUses  String?  // JSON array
  brandVoiceNever String?  // JSON array
  pitchBullets    String?  // JSON array of 5 strings
  siteUrl         String?
  siteFormat      String?  // "landing" | "multipage" | "app" | "social"
  updatedAt       DateTime @updatedAt
}

model Artifact {
  id         String   @id @default(cuid())
  girlId     String
  girl       Girl     @relation(fields: [girlId], references: [id])
  day        Int
  type       String   // ArtifactType enum as string
  url        String   // file path or external URL
  metadata   String?  // JSON: prompt used, settings, etc.
  createdAt  DateTime @default(now())
}

model DayProgress {
  id          String   @id @default(cuid())
  girlId      String
  girl        Girl     @relation(fields: [girlId], references: [id])
  day         Int
  status      String   @default("NOT_STARTED")  // NOT_STARTED | IN_PROGRESS | COMPLETED
  completedAt DateTime?

  @@unique([girlId, day])
}

model Admin {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  role         String   @default("SQUAD_LEAD")  // ADMIN | SQUAD_LEAD
  squadId      String?  // Squad leads are scoped to a squad
  createdAt    DateTime @default(now())
}

model PromptHistory {
  id         String   @id @default(cuid())
  girlId     String
  day        Int
  task       String   // "logo", "ad-frame", etc.
  answers    String   // JSON: form inputs
  prompt     String   // built prompt
  createdAt  DateTime @default(now())
}
```

**Note on JSON in SQLite:** SQLite doesn't have native JSON arrays, so we store them as stringified JSON. Parse on read, stringify on write. Helper utilities go in `src/lib/json-helpers.ts`.

#### 1.3 Generate Prisma client + create database

```bash
npx prisma migrate dev --name init
npx prisma generate
```

This creates `prisma/dev.db` (SQLite file) and generates the typed client.

#### 1.4 Build the seed script

Create `prisma/seed.ts`:

```typescript
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SQUAD_CONFIGS = [
  { name: "Studio Pink",     color: "#F4D9E0" },
  { name: "Studio Lavender", color: "#E6DCEC" },
  { name: "Studio Mint",     color: "#DCEDDC" },
  { name: "Studio Coral",    color: "#FFB5A7" },
  { name: "Studio Sky",      color: "#DCE6F1" },
  { name: "Studio Gold",     color: "#F5E6C8" },
];

function squadCodePrefix(squadName: string) {
  return squadName.toUpperCase().replace("STUDIO ", "STUDIO-");
}

async function main() {
  // Wipe existing data (dev only)
  await prisma.dayProgress.deleteMany();
  await prisma.artifact.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.girl.deleteMany();
  await prisma.squad.deleteMany();
  await prisma.admin.deleteMany();

  // Create admin
  const adminPasswordHash = await bcrypt.hash(
    process.env.ADMIN_PASSWORD_DEFAULT || "ChangeMe123!",
    10
  );
  await prisma.admin.create({
    data: {
      email: process.env.ADMIN_EMAIL || "admin@coded.kw",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  // Create both periods' squads
  for (const period of [1, 2]) {
    for (const config of SQUAD_CONFIGS) {
      const squad = await prisma.squad.create({
        data: { ...config, period },
      });

      // Create 8 test girls per squad
      for (let i = 1; i <= 8; i++) {
        const memberCode = `${squadCodePrefix(squad.name)}-${String(i).padStart(2, "0")}`;
        const passcode = String(1000 + i); // Test PINs: 1001, 1002, ...
        const passcodeHash = await bcrypt.hash(passcode, 10);

        await prisma.girl.create({
          data: {
            squadId: squad.id,
            memberCode,
            passcodeHash,
            firstName: `TestGirl${i}`,
            age: 8 + (i % 6), // ages 8–13
            brand: { create: {} },
          },
        });
      }
    }
  }

  console.log("Seeded: 1 admin, 12 squads (6 × 2 periods), 96 test girls.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
```

#### 1.5 Add seed command to `package.json`

In `package.json`, add:

```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

Run the seed:

```bash
npx prisma db seed
```

#### 1.6 Verify with Prisma Studio

```bash
npx prisma studio
```

Open the URL it provides. You should see 12 squads, 96 girls, 1 admin.

### Verification

- `prisma/dev.db` exists
- Prisma Studio shows all seeded data
- Test login codes work: `STUDIO-PINK-01` with PIN `1001` (we'll wire login next)

### Commit

```bash
git add . && git commit -m "Phase 1: Database schema + seed (96 test girls, 12 squads, 1 admin)"
```

---

## Phase 2 — Authentication (Days 3–4, ~6 hours)

### Goal
Girls log in with squad code + 4-digit PIN. Admins log in with email + password. Both flows produce session cookies. Protected routes redirect to login.

### Tasks

#### 2.1 Build the session library

Create `src/lib/session.ts`:

```typescript
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const secret = new TextEncoder().encode(process.env.SESSION_SECRET!);
const COOKIE_NAME = "gcp-session";

type SessionPayload = {
  userType: "girl" | "admin";
  userId: string;
  role?: string;
};

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d")
    .setIssuedAt()
    .sign(secret);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
```

#### 2.2 Build the auth actions

Create `src/app/(auth)/login/actions.ts`:

```typescript
"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { z } from "zod";

const girlLoginSchema = z.object({
  memberCode: z.string().min(5).toUpperCase(),
  passcode: z.string().regex(/^\d{4}$/),
});

const adminLoginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8),
});

export async function loginGirl(formData: FormData) {
  const parsed = girlLoginSchema.safeParse({
    memberCode: formData.get("memberCode"),
    passcode: formData.get("passcode"),
  });
  if (!parsed.success) return { error: "Invalid input" };

  const girl = await prisma.girl.findUnique({
    where: { memberCode: parsed.data.memberCode },
  });
  if (!girl) return { error: "Code not found" };

  const valid = await bcrypt.compare(parsed.data.passcode, girl.passcodeHash);
  if (!valid) return { error: "Wrong PIN" };

  await createSession({ userType: "girl", userId: girl.id });
  redirect("/dashboard");
}

export async function loginAdmin(formData: FormData) {
  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Invalid input" };

  const admin = await prisma.admin.findUnique({
    where: { email: parsed.data.email },
  });
  if (!admin) return { error: "Account not found" };

  const valid = await bcrypt.compare(parsed.data.password, admin.passwordHash);
  if (!valid) return { error: "Wrong password" };

  await createSession({
    userType: "admin",
    userId: admin.id,
    role: admin.role,
  });
  redirect("/admin");
}

export async function logout() {
  const { destroySession } = await import("@/lib/session");
  await destroySession();
  redirect("/login");
}
```

#### 2.3 Create the Prisma singleton

Create `src/lib/prisma.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

#### 2.4 Build the login pages

Create `src/app/(auth)/login/page.tsx` — girl login (simple, friendly UI).
Create `src/app/(auth)/admin/login/page.tsx` — admin login (boring corporate UI).

Both use the server actions from 2.2. Keep them minimal for now — visual polish comes in Phase 6.

#### 2.5 Build the middleware for protected routes

Create `src/middleware.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.SESSION_SECRET!);

const PROTECTED_GIRL = ["/dashboard", "/day", "/brand", "/artifacts", "/profile"];
const PROTECTED_ADMIN = ["/admin"];
const PUBLIC = ["/login", "/admin/login", "/", "/_next", "/favicon.ico"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const token = req.cookies.get("gcp-session")?.value;

  if (!token) {
    if (pathname.startsWith("/admin")) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const { payload } = await jwtVerify(token, secret);
    if (PROTECTED_ADMIN.some((p) => pathname.startsWith(p)) && payload.userType !== "admin") {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (PROTECTED_GIRL.some((p) => pathname.startsWith(p)) && payload.userType !== "girl") {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
```

#### 2.6 Build placeholder dashboard pages

Create `src/app/dashboard/page.tsx`:

```tsx
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export default async function Dashboard() {
  const session = await getSession();
  if (!session) return null;
  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: { squad: true },
  });
  return (
    <div className="p-8">
      <h1>Welcome, {girl?.firstName}!</h1>
      <p>Squad: {girl?.squad.name}</p>
    </div>
  );
}
```

Create `src/app/admin/page.tsx` similarly.

### Verification

- Visit `/dashboard` while logged out → redirected to `/login`
- Log in with `STUDIO-PINK-01` + `1001` → land on `/dashboard`, see "Welcome, TestGirl1!"
- Visit `/admin` while logged in as a girl → redirected appropriately
- Log out → cookie destroyed, redirected to login

### Commit

```bash
git add . && git commit -m "Phase 2: Auth (girl + admin login, sessions, middleware)"
```

---

## Phase 3 — Layout shell + Founder Bot (Day 5, ~4 hours)

### Goal
Every authenticated girl sees a consistent shell: top nav with brand identity, sidebar with day navigation, Founder Bot avatar present, footer with logout. Mobile-responsive.

### Tasks

#### 3.1 Pick Founder Bot name + visual

**Decision required before this step.** Default placeholder: `Nova`.

For the avatar, the easiest MVP path: a single character emoji or simple SVG. For richer flavor later, generate a mascot illustration with AI and use it consistently.

#### 3.2 Build the layout components

Create `src/components/layout/app-shell.tsx` — the main authenticated shell.
Create `src/components/layout/day-nav.tsx` — sidebar with Days 0–9.
Create `src/components/layout/bot-avatar.tsx` — the Founder Bot greeting block.

#### 3.3 Build the layout wrapper

Create `src/app/(app)/layout.tsx` to wrap all authenticated pages with the shell.

#### 3.4 Mobile-responsive

Test on Replit mobile preview. Day-nav becomes a slide-over drawer on small screens.

### Verification

- Log in as a girl → see app shell with bot greeting, day nav, content area
- Navigate Day 0 through Day 9 (placeholders OK for now)
- Resize browser → layout adapts cleanly down to 375px wide

### Commit

```bash
git add . && git commit -m "Phase 3: App shell + Founder Bot + day navigation"
```

---

## Phase 4 — The Prompt Builder pattern (Days 6–9, ~10 hours)

### Goal
The reusable Prompt Builder component that powers Days 1, 2, 4, 6, 7. Once built, configuring a new day's prompt = writing a config object, not new code.

### Tasks

#### 4.1 Define the types

Create `src/lib/prompt-builder/types.ts`:

```typescript
export type ChipOption = {
  value: string;
  label: string;
  description?: string;
  emoji?: string;
};

export type PromptStep = {
  id: string;
  question: string;
  helper?: string;
  type: "chips" | "text" | "textarea" | "color-picker" | "multi-chips";
  options?: ChipOption[];
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
};

export type PromptTemplate = {
  day: number;
  task: string;
  bot: { greeting: string; transition?: string };
  steps: PromptStep[];
  buildPrompt: (answers: Record<string, any>) => string;
  targetTool: "gemini" | "pollinations" | "higgsfield" | "canva";
  targetUrl: string;
};
```

#### 4.2 Build the wizard component

Create `src/components/prompt-builder/wizard.tsx`:

- Steps shown one at a time
- Progress indicator at top
- Next/Back buttons
- Validation per step (required fields, regex if needed)
- Smooth transitions between steps
- Bot avatar visible throughout

#### 4.3 Build the prompt preview component

Create `src/components/prompt-builder/preview.tsx`:

- Shows the built prompt in a styled card
- "Edit prompt" toggle (lets her tweak before sending)
- "Copy & open [Tool]" button
- Pre-fills tool URL with prompt where supported (Gemini accepts `?q=` param, others may not)

#### 4.4 Build the upload component

Create `src/components/prompt-builder/upload.tsx`:

- Drag-drop or click-to-select
- Image preview before submit
- Saves to `/uploads/{girlId}/{day}/{filename}`
- Creates Artifact record on save

#### 4.5 Build the file upload API route

Create `src/app/api/upload/route.ts`:

- Receives FormData with file
- Validates: image/png, image/jpeg, image/webp, video/mp4 (Day 7), max 50MB
- Saves to filesystem in `public/uploads/{girlId}/{day}/`
- Returns the public URL

> **Note for production:** Replit's filesystem isn't always persistent across restarts. For the camp itself, migrate uploads to a real storage provider (Supabase Storage, S3, or Cloudflare R2). For MVP testing, local is fine.

#### 4.6 Save prompt history

Every prompt built saves a `PromptHistory` row — for marketing later ("girls wrote 4,500 AI prompts at this camp") and for the brand book.

### Verification

- Build a test config (any day) and run through the wizard
- All step types work (chips, text, textarea)
- Prompt preview shows correctly with built prompt
- Copy button copies to clipboard
- Upload accepts a file and shows it back

### Commit

```bash
git add . && git commit -m "Phase 4: Reusable Prompt Builder pattern (wizard + preview + upload)"
```

---

## Phase 5 — Day 1 (Idea Funnel) — full flow (Days 10–11, ~6 hours)

### Goal
Day 1 works end-to-end: girl logs in → opens Day 1 → goes through Hook, Context, the world dump form, AI prompt builder, paste to Gemini, comes back, picks her idea → brand kit shows the saved idea.

### Tasks

#### 5.1 Build the Day 1 page

Create `src/app/(app)/day/1/page.tsx` with phase tabs: Hook · Context · Build · Share · Reflect.

#### 5.2 Build the World Dump component

Create `src/components/day-1/world-dump.tsx`:

- Three lists side-by-side (Love, Frustrates Me, People I Want to Help)
- Each list: add/remove items, max 10 each
- Saves draft to a `worldDump` field on Brand (extend schema, JSON string)

> **Schema addition needed:** Add `worldDump String?` to `Brand` model, migrate.

#### 5.3 Build the Day 1 prompt config

Create `src/lib/prompt-builder/configs/day-1-ideas.ts`:

```typescript
import { PromptTemplate } from "../types";

export const day1Ideas: PromptTemplate = {
  day: 1,
  task: "ideation",
  bot: {
    greeting: "Hey founder! Today we find your spark. Tell me about YOU and I'll help you brainstorm 10 brand ideas.",
  },
  steps: [
    {
      id: "age",
      question: "How old are you?",
      type: "chips",
      options: Array.from({ length: 6 }, (_, i) => ({
        value: String(8 + i),
        label: String(8 + i),
      })),
      required: true,
    },
    {
      id: "loves",
      question: "Pick 3 things you LOVE.",
      helper: "From your world dump — circle the ones that gave you energy.",
      type: "multi-chips",
      // options dynamically populated from her worldDump
      required: true,
    },
    {
      id: "frustration",
      question: "Pick one thing that frustrates you OR a group you want to help.",
      type: "chips",
      // dynamically populated
      required: true,
    },
    {
      id: "vibe",
      question: "What kind of brand are you imagining?",
      type: "chips",
      options: [
        { value: "product", label: "A product (snacks, beauty, accessories)", emoji: "📦" },
        { value: "service", label: "A service (teaches, helps, fixes something)", emoji: "🛠️" },
        { value: "app", label: "An app or digital thing", emoji: "📱" },
        { value: "open", label: "I'm not sure yet — surprise me", emoji: "✨" },
      ],
      required: true,
    },
  ],
  buildPrompt: (a) => `
I'm ${a.age} years old and I love: ${a.loves.join(", ")}.
I want to help people who: ${a.frustration}.
I'm imagining a brand that's: ${a.vibe === "open" ? "anything you think would fit" : a.vibe}.

Brainstorm 10 brand ideas for me that solve a real problem, make someone feel something, or fill a gap nobody else has filled.

For each idea, give me:
- A brand name suggestion
- One sentence on what it makes or does
- Who it's for

Make the ideas SPECIFIC, not generic. Don't suggest "a cool app" — suggest "an app that helps shy kids practice presentations using their phone camera."
  `.trim(),
  targetTool: "gemini",
  targetUrl: "https://gemini.google.com/app",
};
```

#### 5.4 Build the "Pick your idea" screen

After she returns from Gemini, she:

- Pastes the ideas or types her top 3
- Selects ONE
- Names it (placeholder brand name)
- Saves to `Brand.name` and `Brand.description`

#### 5.5 Mark Day 1 complete

When she submits the idea, create/update `DayProgress` with `status: "COMPLETED"`.

### Verification

- Full Day 1 flow runs without errors
- Saved idea shows on `/dashboard` and `/brand`
- `DayProgress` row shows COMPLETED
- Prompt history saved

### Commit

```bash
git add . && git commit -m "Phase 5: Day 1 (Idea Funnel) end-to-end"
```

---

## Phase 6 — Visual polish (Days 12–14, ~10 hours)

### Goal
The app stops looking like a default shadcn site and starts looking like a brand for girls 8–13. Editorial structure + playful color + premium-cute, per BRIEF.md section 8.

### Tasks

#### 6.1 Lock the color palette

Brand team's final colors go into `tailwind.config.ts` and `src/app/globals.css` as CSS variables. Use semantic names — `--color-primary`, `--color-accent`, not `--color-pink`.

#### 6.2 Add the typography

Install Google Fonts via `next/font`:

```typescript
// src/app/layout.tsx
import { Fraunces, Inter } from "next/font/google";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const inter = Inter({ subsets: ["latin"], variable: "--font-body" });
```

Apply via `className` on `<body>`.

#### 6.3 Override shadcn defaults

Customize Button, Card, Input, Dialog with brand styles. The chip button (used throughout the prompt builder) deserves its own custom component — make it satisfying to tap.

#### 6.4 Add the Founder Bot personality

Bot copy is sprinkled throughout. Make sure greeting/transition copy is friendly and consistent — review the bot copy table in BRIEF.md section 7.

#### 6.5 Page transitions + micro-animations

- Use Tailwind transitions on hover/focus
- Add CSS view transitions where supported
- Confetti or celebration animation on Day complete

#### 6.6 Empty states + loading states

- Skeleton loaders on data-fetching screens
- Friendly empty states ("No artifacts yet — let's go make some!")
- Error states with bot persona ("Hmm, something went wrong. Try again?")

#### 6.7 Test on real mobile

Pull the Replit URL up on an actual phone. Adjust based on what feels off — touch targets, font sizes, line lengths.

### Verification

- App looks intentional, not default
- Touch targets all ≥44px
- No layout shift on load
- Bot copy is consistent across all screens

### Commit

```bash
git add . && git commit -m "Phase 6: Visual polish (typography, palette, animations, mobile)"
```

---

## Phase 7 — Days 2–9 (Days 15–22, ~24 hours)

### Goal
All 9 days work end-to-end. Each day reuses Phase 4's Prompt Builder pattern + adds day-specific UI as needed.

### Build order within Phase 7

| Day | Build day | Effort | Reuses |
|---|---|---|---|
| Day 2 (Logo) | 15 | 4hrs | Prompt Builder |
| Day 3 (Foundation) | 16 | 3hrs | Format picker (new), wireframe upload |
| Day 4 (Content) | 17 | 3hrs | Prompt Builder (×2 — copy + imagery) |
| Day 5 (Pitch) | 18 | 2hrs | Pitch bullet builder (new) |
| Day 6 (Storyboard) | 19 | 4hrs | Prompt Builder (×5–7 frames) — consistency mode |
| Day 7 (Ad) | 20 | 4hrs | Prompt Builder + video upload + final assembly tracker |
| Day 8 (Booth) | 21 | 2hrs | Checklist + pitch lockdown rehearsal counter |
| Day 9 (Launch) | 22 | 2hrs | Final dashboard view, signature collection |

### Each day's tasks

For each day:

1. Create `src/app/(app)/day/[n]/page.tsx`
2. Create `src/lib/prompt-builder/configs/day-[n]-[task].ts` if it uses the prompt builder
3. Build any day-specific UI components
4. Wire DayProgress completion
5. Test end-to-end with a seeded test girl

### Verification

- All 9 days complete in order without breaking
- Brand kit page accumulates artifacts as she progresses
- Day progress on dashboard updates correctly

### Commit

```bash
git add . && git commit -m "Phase 7: Days 2–9 complete"
```

---

## Phase 8 — Admin dashboard + exports (Day 23, ~6 hours)

### Goal
You and squad leads can see camp-wide and per-squad progress. The 3D print queue is exportable from Day 2 logos. Brand book content is exportable per girl.

### Tasks

#### 8.1 Admin dashboard

Create `src/app/admin/page.tsx`:

- Total girls / total active / total completed per day
- "Stuck girls" widget — girls who haven't progressed in 24+ hours
- Recent activity feed

#### 8.2 Per-squad view

Create `src/app/admin/squad/[id]/page.tsx`:

- All girls in the squad
- Progress matrix (rows: girls, cols: days, cells: status)
- Quick links to each girl's brand kit

#### 8.3 Per-girl view

Create `src/app/admin/girl/[id]/page.tsx`:

- Her full brand snapshot
- All artifacts gallery
- Manual override actions (mark day complete, reset day, edit brand)

#### 8.4 CSV import

Create `src/app/admin/import/page.tsx`:

- Upload CSV with columns: `firstName, lastName, age, squadName, period`
- Generates member codes + 4-digit PINs automatically
- Returns a CSV with the generated codes for printing

#### 8.5 3D print queue export

Create `src/app/admin/export/logos/route.ts`:

- Returns a zip of all Day 2 logos with filenames `SQUAD-FIRSTNAME-BRANDNAME.png`
- Includes a manifest CSV listing each girl's brand name

#### 8.6 Brand book content export

Create `src/app/admin/export/brand-books/route.ts`:

- Per girl: PDF or markdown with every spread's content
- For printing into physical brand book OR sharing with parents

### Verification

- Admin can see all 96 test girls
- Squad view shows progress matrix
- CSV import works with a sample file
- Logo export downloads a zip

### Commit

```bash
git add . && git commit -m "Phase 8: Admin dashboard + CSV import + exports"
```

---

## Phase 9 — Pre-launch hardening (Days 24–25, ~8 hours)

### Goal
The app survives 45 girls hitting it simultaneously. Backups exist. Error handling is friendly. Edge cases handled.

### Tasks

#### 9.1 Load test

Generate 45 simultaneous logins + Day 1 completions with a script. Watch for slowdowns, race conditions, file conflicts.

#### 9.2 Error boundaries

Wrap every page route with an error boundary that shows a friendly bot-voiced error message + "Try again" button.

#### 9.3 Database backups

Cron job (or daily manual export) of `prisma/dev.db` to a safe location. If SQLite gets corrupted mid-camp, you can restore in 10 minutes.

#### 9.4 Migrate uploads to durable storage

Replit's volume should persist, but for safety: every successful upload also syncs to Google Drive (via service account) or to a paid Supabase Storage tier.

#### 9.5 Print all squad-code cards

Generate a printable PDF with one card per girl: her name, squad, member code, 4-digit PIN. These go in her Day 0 tote.

#### 9.6 Squad lead onboarding

Write a 1-page squad lead guide (separate doc): how to log in, find their squad, check progress, reset a forgotten PIN, see a stuck girl.

#### 9.7 Backup plans

Document what happens if:
- A girl forgets her PIN → squad lead resets it from admin
- Replit goes down → fallback to Gemini directly + Google Drive for uploads
- A 3D print fails → backup laser-cut logo template

### Verification

- Survives 45 simulated logins
- Daily backup running
- Squad-code cards printed
- Backup runbook written

### Commit

```bash
git add . && git commit -m "Phase 9: Hardening + backups + squad lead guide"
```

---

## Phase 10 — Deploy to production (Day 25)

### Goal
The Replit project is live, public URL works, all environment variables set correctly.

### Tasks

#### 10.1 Verify env vars

In Replit Secrets, set:
- `DATABASE_URL`
- `SESSION_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_DEFAULT`

#### 10.2 Build for production

```bash
npm run build
```

Fix any TypeScript errors that show up here but were missed in dev.

#### 10.3 Production run

```bash
npm run start
```

Replit will serve at the public URL.

#### 10.4 Smoke test

Run through the entire camp as a test girl. Every day. Every flow. Note any bugs.

#### 10.5 Migrate test data

Re-run seed OR import real registered girls' CSV before camp begins.

### Verification

- Public URL accessible
- Login works from a different network
- All 9 days complete-able
- Admin dashboard works

---

## Deferred for v2 (NOT building now)

- Parent view ("see your daughter's progress")
- Push notifications / SMS reminders
- Direct AI API integration (manual paste is fine for v1)
- Real-time squad chat
- Photo capture in-portal (use phone uploads via QR for v1 if needed)
- Native mobile app (responsive web is fine)
- Multi-camp support (this v1 is hardcoded for Girls Camp)
- Brand book digital twin (full digital replica of physical book)
- Founder Ambassadors module (concept is iced)
- Activity management (lives in Notion)

---

## Quick reference — file structure when complete

```
girls-camp-portal/
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── public/
│   └── uploads/{girlId}/{day}/...
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   └── admin/login/
│   │   ├── (app)/
│   │   │   ├── dashboard/
│   │   │   ├── day/[n]/
│   │   │   ├── brand/
│   │   │   ├── artifacts/
│   │   │   └── profile/
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   ├── squad/[id]/
│   │   │   ├── girl/[id]/
│   │   │   ├── import/
│   │   │   └── export/
│   │   └── api/
│   │       └── upload/
│   ├── components/
│   │   ├── ui/             # shadcn components
│   │   ├── layout/
│   │   ├── prompt-builder/
│   │   ├── day-1/
│   │   ├── day-2/
│   │   └── ...
│   ├── lib/
│   │   ├── prisma.ts
│   │   ├── session.ts
│   │   ├── json-helpers.ts
│   │   └── prompt-builder/
│   │       ├── types.ts
│   │       └── configs/
│   │           ├── day-1-ideas.ts
│   │           ├── day-2-logo.ts
│   │           └── ...
│   └── middleware.ts
├── BRIEF.md                # Design source of truth
├── BUILD.md                # This document
├── .env
└── package.json
```

---

## When you hit a wall

If you're stuck on something:

1. Re-read the BRIEF for the original intent
2. Check the verification step — are you maybe done already?
3. Look at the file structure above — is the right file in the right place?
4. Don't refactor early — get it working ugly first, polish in Phase 6

---

*BUILD.md v1 — created May 13, 2026*
