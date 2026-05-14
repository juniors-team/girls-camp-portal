# Next prompt for Claude Code

Copy everything below the line and paste into Claude Code in VS Code. It briefs you on the two plan changes (login architecture + visual pivot), then asks you to execute them in order.

---

## Prompt to paste

You are picking up the Girls Camp Portal — a Next.js 16 + Prisma 7 + SQLite app for Coded Juniors' Girls Camp in Kuwait. Phases 0-3 are already built (scaffold, schema, auth, app shell + Rayda avatar). Two plan changes just landed in `CLAUDE.md` and `HANDOFF.md` that I need you to execute. Read the project docs first, then do the work.

### Step 0 — Read these in order

1. `CLAUDE.md` — project rules, locked decisions, what's built
2. `HANDOFF.md` — full state-of-the-world; the "⚡ NEW (May 14, 2026)" section at the top describes the two changes
3. `content/DESIGN.md` — the "⚡ v2 OVERRIDES" section at the top has the new visual tokens
4. `mockup-v2.html` at the project root — **open this in your browser** (it's a standalone HTML, full visual reference)
5. `content/RAYDA_VOICE.md` — bot voice rules
6. Skim `BRIEF.md` and `BUILD.md` for the wider context

### Step 1 — Login architecture change (schema + auth refactor)

**Current behavior** (in `portal/src/lib/auth-actions.ts`): girl types `AMBER-01`, server finds Slot by memberCode, then finds Girl by `(slotId, activePeriodId)`, logs her in.

**New behavior**: girl types her unique **`displayId`** (a simple incrementing integer like `045`), server finds Girl by `displayId` directly, logs her in. The Slot relationship stays — used post-login to display her identity (e.g. "AMBER-01 · Layan") and for admin grouping. Across periods, the SAME slot is owned by DIFFERENT girls with DIFFERENT displayIds. Each girl's ID is unique forever — never reused.

**Why**: Sarah (ID `001`, slot AMBER-01) finishes Period 1. Hanan joins Period 2 with new ID `045` and inherits AMBER-01. Hanan logs in with `045`, sees her own brand kit in that slot. Sarah's data stays in the DB forever, retrievable by her old ID. Lets us archive past girls cleanly while recycling the human-meaningful slot codes.

**Tasks (in this order):**

1. **Schema change.** In `portal/prisma/schema.prisma`, add to the `Girl` model:
   ```
   displayId Int @unique @default(autoincrement())
   ```
   Keep `slotId`, `periodId`, and the `@@unique([slotId, periodId])` constraint as-is.

2. **Create + apply migration:**
   ```bash
   cd portal
   npx prisma migrate dev --name add_girl_display_id
   ```

3. **Update `portal/prisma/seed.ts`** so the test girls get predictable displayIds. Since `@default(autoincrement())` handles assignment automatically, you mostly don't need to set it manually — but log the resulting displayIds so we know which test girl is which (Slot AMBER-01 → displayId 1, AMBER-02 → 2, etc., in seed order). At the end of `main()`, query the seeded girls and print a `displayId | slot.memberCode | firstName` table to console.

4. **Refactor `portal/src/lib/auth-actions.ts`** — replace `loginGirl` with this logic:
   - Validate input with zod: a numeric string 1-10 digits.
   - Parse to `Number`.
   - `prisma.girl.findUnique({ where: { displayId }, include: { slot: { include: { squad: true } }, period: true } })`.
   - If not found → return `{ error: "ID not found." }`.
   - If girl's `period.isActive` is `false` → still allow login but set a session flag `archived: true` (we'll surface a banner later, not now).
   - Create session with `userType: "girl", userId: girl.id` as today.
   - Redirect to `/dashboard`.

   Drop the slot+activePeriod lookup. We don't need to walk the active period anymore.

5. **Update `portal/src/app/(auth)/login/page.tsx`:**
   - Change input name from `memberCode` to `displayId`.
   - Label: "Your ID"
   - Placeholder: "045"
   - `inputMode="numeric"`, but keep `type="text"` so leading zeros work in the display (don't actually need leading zeros to login; "45" and "045" both should match displayId 45).
   - Subhead: "Hey founder. Type your ID to start."
   - Helper text below input: "Your ID is on your squad card. 1-3 digits."

6. **Update the authenticated shell (`portal/src/app/(app)/layout.tsx`)** to display the girl's identity as `ID {displayId} · {slot.memberCode} · {firstName}`. This is her displayed identity post-login.

### Step 2 — Visual pivot v2 (chunky, layered, saturated)

The v1 mockup I built was too minimal — too Anthropic-like. Sarah pulled inspo from Rayo / Fika / Candles / Monsters Art Studio (saved as visual references in the conversation). The new direction is documented in `content/DESIGN.md`'s "⚡ v2 OVERRIDES" section and shown in `mockup-v2.html`.

**Tasks:**

1. **Replace the color tokens in `portal/src/app/globals.css`** with the v2 palette from DESIGN.md (cream/coral/pink-soft/pink-hot/sky/mint/yellow/charcoal/brown, plus shadow vars). Use CSS custom properties so they're easy to tweak.

2. **Load Fraunces + Inter** in `portal/src/app/layout.tsx` via `next/font/google`. Expose as `--font-display` (Fraunces) and `--font-body` (Inter). Apply Inter to body, Fraunces to all headings.

3. **Restyle the login page** (`portal/src/app/(auth)/login/page.tsx`) to match Screen 1 in `mockup-v2.html`:
   - Outer page wrapper: pink-soft background, large yellow + coral decorative circles behind the card
   - Card: cream bg, 2px charcoal border, offset shadow (`box-shadow: 8px 8px 0 var(--charcoal)`), 24px radius, max-width 420px
   - Top: 64px gradient mascot circle with serif "R" (the Rayda mark)
   - Heading: "Founders *Club*" — Fraunces 44px medium, "Club" in italic + coral
   - Input: 2px charcoal border, 14px radius, 22px font, centered, 0.08em letter-spacing
   - Button: coral bg, 2px charcoal border, white text, offset charcoal shadow, hover lifts up-and-left

4. **Restyle the auth shell** (`portal/src/app/(app)/layout.tsx`) to match Screen 2 in `mockup-v2.html`:
   - Top bar: coral background, white serif wordmark with italic "Club" in yellow, identity pill (cream bg, 2px charcoal border, pulse dot + ID + slot + name) on the right
   - Sidebar: cream-deep background, day-pill list with mint-bg+border for done days, charcoal-bg for active day, yellow accent number on active
   - Main content area: cream bg, vertical card stack
   - Rayda avatar block becomes a SPEECH BUBBLE (white bg, 2px charcoal border, tail pointing left to avatar) — keep `rayda-avatar.tsx` simple, build a new `rayda-bubble.tsx` component for the bubble pattern

5. **Restyle the day placeholder** (`portal/src/app/(app)/day/[n]/page.tsx`) with the phase-pill row at top (Hook/Context/Build/Share/Reflect, mint for done, coral for active), big serif day title, Rayda speech bubble.

6. **Add the new component primitives** in `portal/src/components/`:
   - `chunky-card.tsx` — wraps children in 2px charcoal border + offset shadow + radius
   - `pill-button.tsx` — primary (coral) and secondary (cream) variants, 100px radius, offset shadow, hover lift
   - `rayda-bubble.tsx` — speech bubble with tail, takes a message + optional name override
   - `phase-pill-row.tsx` — the 5 phase pills

   Use these everywhere instead of recreating styles inline.

7. **Don't touch the admin pages yet** (`portal/src/app/admin/*`) — admin can stay boring/utility-styled for now. Phase 8 will get to admin UI.

### Step 3 — Commit, push, verify deploy

After step 1 + step 2 are done (or in two separate commits if you want):

```bash
git add .
git commit -m "Login: switch to displayId-based login; visual: v2 chunky+saturated"
git push
```

This should trigger Vercel auto-deploy. The previous deploy was failing — this push will force a fresh build off the latest commit. If Vercel still shows the old error (Prisma 7 schema url), push an additional empty commit:

```bash
git commit --allow-empty -m "Trigger Vercel rebuild"
git push
```

Watch the Vercel build. If it goes green:
- Open the production URL
- Test login with ID `1` (the first seeded test girl)
- Verify Rayda speech bubble shows, day nav shows, today's mission card shows
- Tell Sarah the URL

If it fails, paste the error in chat — we'll diagnose together.

### Step 4 — Plan Phase 4 (don't write code yet)

After deploy is green and the visual pivot is in place, propose the Phase 4 (reusable Prompt Builder) file structure. Reference `BUILD.md` Phase 4 and `BRIEF.md` §6 for the spec. Don't write code until Sarah approves the file plan.

### Working agreement reminders (from CLAUDE.md)

- Plan before code on multi-file changes; show the plan, wait for approval — except the steps above are pre-approved by Sarah via this prompt, so just execute them.
- Commit after each meaningful change with `Phase N: <what>` or `Login: <what>` / `Visual: <what>` format.
- Don't edit `.env` directly — update `.env.example` and tell Sarah what to apply.
- Sentence case in code AND copy. No "OMG", no "slay". Reference `content/RAYDA_VOICE.md` for all bot copy.
- Simple over clever. This is a camp tool, not a portfolio piece.

Start with Step 0 (reading). Then summarize what you learned in 5 bullets before you begin Step 1, so I know you've got it right.

---

## After Claude Code runs

When it's done with Step 3 (deploy green), send Sarah back here with:
- The production URL
- Screenshots of the new login + dashboard if you can
- Any open questions about the visual restyle that didn't translate cleanly from the mockup

We'll iterate from there.
