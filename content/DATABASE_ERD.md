# Girls Camp Portal — Database ERD
**Supabase Postgres. Generated 2026-05-17.**

This is a visual + narrative reference of how the DB is wired. Every interactive moment in your slides eventually writes to one of these tables (see [`PROJECT_BRIEF.md`](./PROJECT_BRIEF.md) §5 for the per-day storage-slot mapping).

---

## Diagram (Mermaid — renders on GitHub, Notion, Obsidian, etc.)

```mermaid
erDiagram
    Squad ||--o{ Slot : "owns 8"
    Squad ||--o{ PeriodSquad : "activated in periods"
    CampPeriod ||--o{ PeriodSquad : "activates squads"
    CampPeriod ||--o{ Girl : "has many"
    Slot ||--o{ Girl : "filled across periods"
    Girl ||--|| Brand : "1:1 has"
    Girl ||--o{ Artifact : "uploads"
    Girl ||--o{ DayProgress : "tracks per day"
    Girl ||--o{ PromptHistory : "records prompts"

    Squad {
        string id PK
        string name UK "Amber, Coral, Rose, Sky, Mint, Sand"
        string color "hex"
        datetime createdAt
    }

    Slot {
        string id PK
        string squadId FK
        int position "1-8"
        string memberCode UK "AMBER-05"
    }

    CampPeriod {
        string id PK
        string name "Summer 2026 — Period 1"
        datetime startDate
        datetime endDate
        json activeDays "['SUN','MON','TUE','WED','THU']"
        string startTime "09:00"
        string endTime "13:00"
        datetime createdAt
    }

    PeriodSquad {
        string id PK
        string periodId FK
        string squadId FK
        string leadName "Maya, Hala…"
        string leadPhotoUrl "Supabase Storage URL"
        datetime createdAt
    }

    Girl {
        string id PK
        int displayId UK "1, 2, 3… camp-wide"
        string slotId FK
        string periodId FK
        string firstName
        string lastName
        int age
        string photoUrl "Supabase Storage URL — Day 0"
        datetime createdAt
    }

    Brand {
        string id PK
        string girlId FK UK
        string name "Day 1"
        string description "Day 1"
        json feelingWords "Day 1"
        json worldDump "Day 1"
        json brandColors "Day 2"
        json brandVoiceUses "Day 2"
        json brandVoiceNever "Day 2"
        string siteFormat "Day 3"
        string siteUrl "Day 5"
        string tagline "Day 8"
        json pitchBullets "Day 8"
        datetime updatedAt
    }

    Artifact {
        string id PK
        string girlId FK
        int day "1-9"
        string type "logo, storyboard-frame, ad-video…"
        string url "Supabase Storage URL"
        json metadata
        datetime createdAt
    }

    DayProgress {
        string id PK
        string girlId FK
        int day "0-9"
        string status "NOT_STARTED, IN_PROGRESS, COMPLETED"
        datetime completedAt
    }

    PromptHistory {
        string id PK
        string girlId FK
        int day
        string task "ideation, logo, ad-frame…"
        json answers "form inputs"
        string prompt "the built prompt"
        datetime createdAt
    }

    Admin {
        string id PK
        string email UK
        string passwordHash
        string role "ADMIN, SQUAD_LEAD"
        string squadId "optional — squad leads scoped"
        datetime createdAt
    }
```

---

## How to read it, in plain English

### The permanent layer (lives forever, never resets)

- **Squad** — the 6 squad identities (Amber, Coral, Rose, Sky, Mint, Sand). Created once. Color hex stored for the journey-map theming.
- **Slot** — 48 seats total (6 squads × 8 positions). Each slot has a permanent `memberCode` like `AMBER-05`. Slots never get deleted; girls rotate through them across camp periods.

### The per-camp layer (changes every camp run)

- **CampPeriod** — one row per camp run (e.g. Summer 2026, Winter 2026). Holds the schedule: start/end dates, which days of the week the camp runs, daily session window. **No `isActive` flag** — a period is "currently active" purely because today falls inside its date range. See [`lib/periods.ts`](../portal/src/lib/periods.ts).
- **PeriodSquad** — junction table linking a `Squad` into a `CampPeriod`. Same squad can run in multiple periods with different leads. The squad lead's name and photo URL live here, scoped to that specific camp run.
- **Girl** — one row per girl per camp. `displayId` is the camp-wide unique number (1-48 in seed; auto-extends on admin CSV import). She's tied to one `Slot` and one `CampPeriod`. `photoUrl` is her Day-0 founder portrait — points to a Supabase Storage object in the `girlsphotos` bucket.

### The per-girl content layer (fills up over 9 days)

- **Brand** — 1:1 with `Girl`. Starts empty (all nullable). Fields fill in as the journey progresses — see the per-day labels in the diagram. This is the "cumulative kit" that powers `/brand`.
- **Artifact** — every uploaded file (logo, storyboard frame, ad video, site screenshot). Tagged with `day` + `type` + `url` (Supabase Storage).
- **DayProgress** — one row per (girl, day). Day 0 = `/drop`. Days 1–9 = the journey. Locking in the Reflect phase of a day flips its status to `COMPLETED` and unlocks the next day.
- **PromptHistory** — audit trail of every AI prompt a girl built (for image gen, video gen, etc.). The `answers` JSON captures her form inputs, `prompt` captures the built string sent to the model.

### The staff layer

- **Admin** — Sarah, Reem, squad leads. Uses email + bcrypt-hashed password. `role` is `ADMIN` (full access) or `SQUAD_LEAD` (scoped to one squad via `squadId`).

---

## How a girl flows through the data

A typical Day 1 (Ideation) submission flow lands data like this:

```
Girl logs in
  └─ /drop (Day 0)
       ├─ photo capture → uploads to girlsphotos bucket → Girl.photoUrl = URL
       └─ "Lock it in" → DayProgress(girl, day=0, status='COMPLETED')

Girl on Day 1 (Ideation) — placeholder until content lands
  ├─ Build phase: types brand name → Brand.name
  ├─ Build phase: writes description → Brand.description
  ├─ Build phase: dumps 3 prompts → Brand.worldDump (JSON)
  ├─ Share phase: picks 3 feeling chips → Brand.feelingWords (JSON)
  └─ Reflect phase: "Lock it in" → DayProgress(girl, day=1, status='COMPLETED')

/brand page reads Brand + Artifact and renders whatever's there;
empty cards say "✦ Unlocks on Day X".
```

The same pattern repeats for each day: Build/Share phases write to `Brand.*` or insert `Artifact` rows; Reflect's lock action flips `DayProgress`.

---

## Cardinality cheat-sheet

| From | To | Type | Why |
|---|---|---|---|
| Squad | Slot | 1 : N (always 8) | 8 seats per squad |
| Squad | PeriodSquad | 1 : N | Squad can run in many camps |
| CampPeriod | PeriodSquad | 1 : N | Period activates many squads |
| CampPeriod | Girl | 1 : N | Period has all the girls in it |
| Slot | Girl | 1 : N | Same seat, different girls across camps |
| Girl | Brand | 1 : 1 | One brand per girl |
| Girl | Artifact | 1 : N | Multiple uploads across days |
| Girl | DayProgress | 1 : N (≤ 10) | One row per day 0-9 |
| Girl | PromptHistory | 1 : N | Every prompt logged |

---

## File storage

Photos and uploads don't live in the DB anymore. They sit in **Supabase Storage**, bucket `girlsphotos`, public-read.

- `Girl.photoUrl` → `girls/<girlId>/founder.jpg`
- `PeriodSquad.leadPhotoUrl` → `leads/<periodSquadId>/photo.jpg`
- `Artifact.url` → `artifacts/<girlId>/day<N>/<type>.<ext>` (when uploads land)

DB row stores the public URL; the bytes live in Storage.

---

## Constraints worth knowing

- `Squad.name` is unique.
- `Slot.memberCode` is unique camp-wide. `(squadId, position)` is unique.
- `Girl.displayId` is unique across the entire camp lifetime. `(slotId, periodId)` is unique (one girl per slot per period).
- `Brand.girlId` is unique (1:1 enforced).
- `PeriodSquad(periodId, squadId)` is unique (one row per squad per period).
- `DayProgress(girlId, day)` is unique (one row per day per girl).
- `Admin.email` is unique.

---

## See also

- [`portal/prisma/schema.prisma`](../portal/prisma/schema.prisma) — the source of truth
- [`PROJECT_BRIEF.md`](./PROJECT_BRIEF.md) §5 — per-day storage slot mapping for content briefs
- Supabase dashboard → Database → Schema visualizer — live ERD that auto-updates
