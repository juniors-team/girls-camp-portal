# Local dev workflow — Girls Camp Portal

How to run the portal on your laptop without touching production. Use this to test changes before deciding "yes push".

---

## TL;DR

```bash
cd "/Users/gignovel/Documents/Claude/Projects/Girls Camp Focus/portal"
npm run dev
```

Then open **http://localhost:3000** in your browser.

---

## How the two databases work

The portal can talk to either:

- **Local SQLite** (`portal/dev.db`) — used when you run `npm run dev` from your laptop. Throwaway.
- **Turso** (`girls-camp-portal.aws-eu-west-1.turso.io`) — used by the Vercel deploy in production.

The code picks one based on environment variables:

- `TURSO_DATABASE_URL` set → use Turso (production behavior)
- `TURSO_DATABASE_URL` unset + `DATABASE_URL=file:./dev.db` → use local file

Your local `portal/.env` only has `DATABASE_URL`, so `npm run dev` is *always* local. Production *always* uses Turso.

**You can break the local DB freely.** It's not shared. Reset commands below.

---

## The "test locally first" loop

1. **Make changes** — I edit code, hot reload picks them up in your browser tab.
2. **You test at `localhost:3000`** — log in, click through, look for bugs.
3. **You say "looks good, push it"** or **"fix X first"**.
4. **I commit + push** only when you give the word. Vercel auto-deploys.

While the dev server is running, every file save reflects in your browser within a second or two. No need to refresh manually for most changes (form state may need a refresh).

---

## Daily commands

From `portal/`:

```bash
npm run dev              # start the dev server (hot reload)
npm run db:studio        # open Prisma Studio (GUI for the local DB)
npm run db:reset         # wipe + reseed local DB — use after schema changes
npm run db:seed          # reseed without dropping (idempotent: re-runs the seed script)
npm run build            # production build, catches issues Vercel will hit
```

---

## Test logins (local)

After `npm run db:seed`:

| Role | URL | Credential |
|---|---|---|
| Girl | `localhost:3000/login` | Type a squad name: **Amber**, **Coral**, **Rose**, **Sky**, **Mint**, or **Sand** — then tap any TestX name |
| Admin | `localhost:3000/admin/login` | `admin@coded.kw` / `ChangeMe123!` |

> Note: local seed uses `admin@coded.kw` and `ChangeMe123!` as defaults (env vars aren't loaded for `npm run db:seed`). To use your real admin creds locally, prefix the seed: `ADMIN_EMAIL="sarah@joincoded.com" ADMIN_PASSWORD_DEFAULT="ChangeMeAfterFirstLogin123!" npm run db:seed`.

Production (Turso) admin is still `sarah@joincoded.com` / whatever password you set via the Settings page.

---

## When to push

Push to GitHub main → Vercel auto-deploys to https://girls-camp-portal.vercel.app. So:

- ❌ **Don't push** if anything looks half-broken on localhost
- ❌ **Don't push** if a schema migration hasn't been applied to Turso yet
- ✅ **Push** after the change works locally AND any Turso migration is ready to apply

When you tell me to push, I'll:

1. Apply any pending schema migration to Turso (drop tables, re-seed if needed)
2. `git push origin main`
3. Vercel builds + deploys (1-3 min)
4. Confirm production routes still respond

---

## Common local-dev gotchas

- **"localhost:3000 refuses to connect"** — dev server isn't running. Start it with `npm run dev` from `portal/`.
- **"Cannot find module" errors after a schema change** — run `npx prisma generate` to regenerate the Prisma client.
- **DB looks empty / weird** — run `npm run db:reset` to wipe and re-seed.
- **Port 3000 already in use** — kill the old process: `lsof -ti:3000 | xargs kill -9`.
- **Multiple lockfile warning** — harmless. Comes from Next.js seeing `/Users/gignovel/package-lock.json` higher up. Ignore.

---

## What the dev server is doing right now

If I started it, it's running in the background. Output is captured in a temp log; if anything crashes I'll surface it.

To check it's alive:
```bash
curl -s http://localhost:3000/login | grep -o "Founders" | head -1
```
Returns "Founders" if the server is up.
