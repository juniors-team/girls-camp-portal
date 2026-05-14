# Portal — Local Setup

First-time setup on your machine (or Replit/Vercel).

```bash
cd portal
npm install                              # install deps (~36s first time)
npx prisma generate                      # generate Prisma client
npx prisma migrate dev --name init       # create dev.db + run migration
npx prisma db seed                       # 6 squads, 48 slots, 1 period, 48 test girls, 1 admin
npm run dev                              # http://localhost:3000
```

## Test logins (after seed)

| Role | Code / Email | Password |
|---|---|---|
| Girl | `AMBER-01` (any squad code) | — (no PIN) |
| Girl | `CORAL-03`, `SKY-07`, etc. | — |
| Admin | whatever's in `.env` ADMIN_EMAIL | `ChangeMeAfterFirstLogin123!` |

Squad code alone logs the girl in — no PIN needed. Codes go on her physical card.

## Useful scripts

```bash
npm run db:studio    # open Prisma Studio (GUI for the DB)
npm run db:reset     # wipe + reseed (drops all data — dev only)
npm run db:seed      # reseed
npm run build        # production build
```

## Project structure

```
portal/
├── prisma/
│   ├── schema.prisma     # Squad/Slot/CampPeriod/Girl/Brand/Artifact/...
│   └── seed.ts           # 6 squads × 8 slots × 1 active period × 48 girls
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx           # /login (girl)
│   │   │   └── admin/login/page.tsx     # /admin/login
│   │   ├── (app)/
│   │   │   ├── layout.tsx               # authenticated shell + Rayda + day nav
│   │   │   ├── dashboard/page.tsx       # /dashboard
│   │   │   └── day/[n]/page.tsx         # /day/0 .. /day/9 (placeholders)
│   │   ├── admin/page.tsx               # /admin
│   │   ├── layout.tsx                   # root layout + fonts
│   │   └── page.tsx                     # / → redirect based on session
│   ├── components/
│   │   ├── rayda-avatar.tsx
│   │   ├── day-nav.tsx
│   │   └── logout-button.tsx
│   ├── lib/
│   │   ├── prisma.ts                    # Prisma singleton
│   │   ├── session.ts                   # JWT cookie helpers
│   │   ├── auth-actions.ts              # loginGirl / loginAdmin / logout
│   │   ├── json-helpers.ts              # parse/stringify for SQLite arrays
│   │   └── types.ts                     # squad configs, enums
│   └── middleware.ts                    # route protection
├── .env                                 # local secrets (gitignored)
├── .env.example                         # template
└── package.json
```

## Architecture: how login works

1. Girl types `AMBER-05` + PIN at `/login`.
2. Server finds `Slot { memberCode: "AMBER-05" }` (permanent — never changes).
3. Server finds the active `CampPeriod` (`isActive: true`).
4. Server finds `Girl` where `slotId = slot.id AND periodId = activePeriod.id`.
5. Verifies PIN with bcrypt, issues JWT session cookie.

When camp ends and a new period starts:
- Admin marks current period `isActive = false`.
- Admin creates new period, `isActive = true`.
- Admin imports new girls into the same slots (CSV import — Phase 8).
- Old girls + their brands + artifacts stay in DB, viewable in archives.
- Same `AMBER-05` code works for the new girl in that slot.

## What's built

- ✓ Phase 0 — scaffold + deps
- ✓ Phase 1 — schema + seed
- ✓ Phase 2 — auth (girl + admin login, sessions, middleware)
- ✓ Phase 3 — app shell + Rayda + day nav
- … Phase 4 — Prompt Builder pattern (next)
- … Phase 5 — Day 1 end-to-end
- … Phase 6 — visual polish
- … Phase 7 — Days 2–9
- … Phase 8 — admin dashboard + CSV import + exports
- … Phase 9 — hardening + deploy
