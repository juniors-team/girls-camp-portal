# Girls Camp Portal — Design Spec v2

**Status:** Draft v2 · May 14, 2026 (supersedes v1 — saturated playful pivot)
**Owner:** Sarah · Brand colors locked here unless brand team requests changes
**Purpose:** The visual + interaction system the portal uses across every screen. `mockup-v2.html` at the project root is the canonical visual reference — open in any browser.

---

## ⚡ v2 OVERRIDES — read this first

The first design pass (v1) was too minimalist — read as Anthropic-clone, not Founders Club. v2 leans into **chunky, layered, saturated, premium-cute** per Sarah's inspo references (Rayo / Fika / Candles / Monsters Art Studio).

### What changed from v1

| | v1 | v2 |
|---|---|---|
| Card style | White bg, 0.5px subtle border | Saturated color bg per section + 2px charcoal border + offset shadow `4px 4px 0 var(--charcoal)` |
| Borders | Subtle, 0.5px, low contrast | Bold, 2px solid `#2A2422`, high contrast |
| Buttons | Rounded rectangle, ~10px radius | Pill (100px radius) with offset shadow |
| Background | One cream + white surfaces | Multi-color blocks per section — pink, sky blue, mint, yellow, coral |
| Type accent | Plain serif headings | Fraunces with **italic accents on key words** in coral or contrasting color |
| Decorative | Minimal icons only | Decorative shapes (circles, dots) layered behind content, sticker-pack energy |
| Selected chip | 2px coral border, coral-soft fill, dark coral text | Full coral bg, white text, lifts on hover via shadow shift |

### New core tokens (v2)

```
/* Base */
--cream:        #FBF5E5   /* page bg, warm and saturated */
--cream-deep:   #F4EAD0   /* alt section bg (sidebar, subtle stripe) */
--charcoal:     #2A2422   /* text, all 2px borders */
--brown:        #6B4F3E   /* muted text, helpers */

/* Saturated colors (use boldly) */
--coral:        #E85A47   /* primary CTA, today's mission, active wizard step */
--coral-dark:   #BC3D2C
--pink-soft:    #F8C4D4   /* big section bg, soft moments */
--pink-hot:     #ED5A8C   /* secondary accent, decorative shapes */
--pink-deep:    #B8285A   /* dark text on pink-soft */
--sky:          #BFDFEA   /* wizard section bg, calm phases */
--sky-deep:     #6FA3B8
--mint:         #BFE8D4   /* done states, calm/elegant chip category */
--mint-deep:    #3C8E68
--yellow:       #FBD86A   /* sparkle moments, accents inside coral, playful chip */
--yellow-deep:  #C29B1F

/* Shadow */
--shadow-offset: 4px 4px 0 var(--charcoal);    /* default chunky shadow */
--shadow-strong: 6px 6px 0 var(--charcoal);    /* hero cards */
```

### Visual idioms (v2 — applied everywhere)

1. **Chunky 2px borders** on every card, button, chip, input. Always `solid var(--charcoal)`.
2. **Offset shadows** — solid charcoal shadow offset 3-6px down+right. No blur. Pseudo-3D sticker effect.
3. **Pill buttons** — `border-radius: 100px`. All CTAs. Primary on coral, secondary on cream.
4. **Italic accents in headings** — serif italic on the "interesting" word, often colored. E.g., "Build your *brand*" with "brand" coral italic, or "What's your brand's *vibe?*" with "vibe?" coral italic.
5. **Multi-color page sections** — every major section/screen has its own bg color (pink for login, coral for hero, sky for wizard, mint for preview, yellow for brand kit hero). NOT all-white.
6. **Decorative shapes** — bare circles, dots, and amorphous blobs in saturated colors layered BEHIND content. Adds the "sticker pack" feel without illustration debt.
7. **Rayda speech bubbles** — instead of just an avatar + text inline, render Rayda's messages in a white bubble with a tail pointing to her avatar. Always 2px charcoal border. Reads as character dialogue, not UI helper text.
8. **Hover lift** — chips, buttons, cards lift up-and-left on hover by translating `(-1px, -1px)` and growing the shadow. Implies tactility.

---

## Reference files

- `mockup-v2.html` — open in browser for visual reference (4 screens: login, dashboard, wizard, prompt preview, brand kit)
- `mockup-v1` widget (above in Cowork conversation) — superseded, do not reference

---

## v1 content below (still useful for component anatomy + voice integration — but visual tokens are now v2)



---

## 1. Brand aesthetic anchor

**Modern Gen-Alpha founder aesthetic** — what Drunk Elephant, Rare Beauty, Olipop, Glossier, and Stanley all share:

- **Editorial structure** — clean grid, generous whitespace, real typography
- **Playful saturated color** — not pastel-only, not neon-only. Cream base + saturated coral primary + soft lavender + warm gold
- **Premium cute** — cute but never babyish. Must read cool to a 13-year-old AND adult to her older squad lead
- **Sticker-pack accents, not foundation** — chunky chips, soft badges, hand-drawn icon moments live ON TOP of an editorial grid, not in place of it

What we are NOT:
- ❌ Generic SaaS (boring blue, Roboto, flat cards with no personality)
- ❌ Babyish (rainbow gradients, Comic Sans, Crayola-bright palette, cartoonish illustrations)
- ❌ Scratch-vibe "kids learning code" (block-y, primary-color, locked-in-2010)
- ❌ Cluttered (every screen does ONE main thing)

---

## 2. Color palette (placeholder — brand team locks final)

```
Cream bg        #FAFAF7   (warm, not pure white)
Charcoal text   #1C1917   (warm black, not #000)
Muted text      #78716C   (secondary text, hints)
Surface white   #FFFFFF   (card backgrounds)
Border subtle   rgba(28,25,23,0.08)
Border emphasis rgba(28,25,23,0.18)

Coral primary   #D85A30   (CTAs, active states, today's day)
Coral soft fill #FAECE7   (selected chips, today card bg)
Coral dark text #4A1B0C   (text on coral-soft fill)

Lavender accent #F4E6EE   (chip icon backgrounds — "soft" category)
Lavender dark   #4B1528

Amber accent    #FAEEDA   (chip icon backgrounds — "playful" category, prompt preview bg)
Amber dark      #412402

Mint accent     #E1F5EE   (chip icon backgrounds — "elegant" category, done states)
Mint dark       #04342C

Done state      #1D9E75   (progress bar segments, completed day check)
In-progress     #F5D27E   (amber accent, current day progress)
```

**Rules of use:**
- Primary actions (CTAs) → coral primary or charcoal — never both on same screen
- Day-of-the-camp accent → coral primary (active day in nav, today card, current step indicator)
- Completed states → mint dark + done green
- Chip categories → one accent color per chip family (lavender / coral-soft / mint / amber). Helps girls associate vibes with colors

---

## 3. Typography

**Display:** Fraunces (Google Fonts) — variable serif, used for ALL headings, the camp name, Rayda greetings' first line.
**Body:** Inter (Google Fonts) — clean sans, used for body, labels, helpers, chip text.

If Fraunces fails to load, fallback: `Georgia, "Times New Roman", serif`.

```
Hero (camp name, page title)   Fraunces 28-32px / 500 / -0.01em letter-spacing
H1 (day title)                  Fraunces 24px / 500
H2 (section heading)            Fraunces 18-20px / 500
Body                            Inter 14px / 400 / 1.5 line-height
Label / eyebrow                 Inter 10-11px / 500 / 0.08em letter-spacing / UPPERCASE
Helper / muted                  Inter 12-13px / 400 / muted text color
Squad code input                Inter 18px / 500 / 0.16em letter-spacing / UPPERCASE / centered
```

**Two weights only: 400 regular, 500 medium.** Never 600/700. Headings already pop because of the serif contrast.

**Sentence case for headings.** Never Title Case in body or UI. ALL CAPS only for eyebrows/labels.

---

## 4. Components

### Card
White surface, 0.5px border (`rgba(28,25,23,0.08)`), `border-radius: 12px`, padding 16-20px. No shadows. Generous internal spacing.

### Chip button (the wizard's bread and butter)
- Min height 60px (chunky, satisfying tap)
- White bg, 0.5px subtle border, 14px radius
- Left: 32×32px rounded square icon background (category color) + Tabler icon
- Right: bold 14px label + 11px helper text in muted
- **Selected state:** 2px coral primary border (the only place we use 2px borders), coral-soft fill, dark coral text
- Hover (desktop): tile lifts by border-emphasis on border
- Tap (mobile): scale(0.98) on press

### Primary button
- Coral primary OR charcoal bg (coral for in-flow CTAs, charcoal for utility)
- White text, 14px / 500, 10-12px corner radius, 12-14px vertical / 18px horizontal padding
- Inline icon allowed on right (arrow, external-link) with 8px gap

### Secondary button
- White bg, 0.5px emphasis border, charcoal text, same dimensions as primary
- Used for back, edit, "not now"

### Input (squad code)
- 18px font, 0.16em letter-spacing, uppercase, centered text
- Full width, 14px padding, 12px radius
- 0.5px emphasis border, 2px coral border on focus
- Numeric inputs (admin password): same style, mono font, masked

### Day nav pill
- 7-9px padding, 10px radius
- Left: 22×22px circle with day number OR check icon
- Right: "Day N" in 12px medium + day title in 10px muted
- **Active day:** charcoal bg, white text, white circle
- **Completed:** mint circle, mint dark text on default bg
- **Locked future:** muted gray text, gray circle

### Rayda avatar block
- 32-36px gradient circle (warm-gold → pink → amber radial), serif "R" centered in coral-dark
- Always paired with: 10px eyebrow "Rayda" + 13-14px message
- Variations: large (greeting, 56px circle), medium (per-step, 36px), small (footer note, 24-28px)
- Never used decoratively without a message

### Progress bar
- Row of 10 segments (Days 0-9), 6px tall, 4px gap, 3px radius
- Done = mint dark green · Now = warm amber · Locked = subtle gray fill

### Eyebrow / label
- 10-11px / 500 / uppercase / 0.08em letter-spacing / muted text
- Sits above headings to give context ("Today", "Your brand", "Step 3 of 5", "9-day progress")

### Step indicator (wizard)
- Row of pill-shaped bars, ~24px wide × 4px tall, 2px radius
- Filled (coral primary) for completed steps, gray for upcoming
- Lives bottom-center between Back/Next buttons

### Prompt preview box
- Amber accent bg (`#FAEEDA`), 10px radius, 14px padding
- Mono font, 13px, 1.55 line-height, amber-dark text
- `white-space: pre-wrap` so prompt formatting is preserved
- Always followed by primary "Copy & open [Tool]" button + secondary "Edit prompt" button

---

## 5. Spacing system

| Token | Value | Use |
|---|---|---|
| `xs` | 4px | Inline gaps, icon-to-text spacing |
| `sm` | 8px | Button internal padding-Y, tight grids |
| `md` | 12-14px | Default card/input padding |
| `lg` | 18-20px | Section spacing, card-to-card vertical |
| `xl` | 28-32px | Between major page sections |

Tailwind equivalents: 1, 2, 3-3.5, 4-5, 7-8. Stick to these — no arbitrary values.

---

## 6. Motion (Phase 6 polish — placeholder for now)

- All hover / focus / state transitions: `transition: all 150ms ease`
- Chip tap: `scale(0.98)` on `:active`
- Page transitions: Next.js view transitions where supported
- Wizard step transitions: 200ms slide + fade
- Day complete: full-screen confetti celebration, 2s, then dismiss
- Upload success: green check pulse on the artifact card

Do NOT animate every state change. Motion should reward action, not decorate idle UI.

---

## 7. Screen archetype patterns

### Login (mobile-first, ≤360px works)
Single column. Wordmark in serif at top. Single input (squad code), centered, big tracking. One primary button. Admin link in muted footer. No nav, no Rayda avatar (she's introduced post-login).

### Authenticated shell (every page after login)
```
┌───────────────────────────────────────────┐
│  Top bar: wordmark + girl info + logout   │
├──────────────┬────────────────────────────┤
│              │  Rayda greeting block      │
│  Day nav     │  ─────────────────────     │
│  (Days 0-9)  │  Page content (cards)      │
│              │                            │
└──────────────┴────────────────────────────┘
```
- Top bar: 56-64px, fine bottom border
- Sidebar: 170-220px wide (collapses to drawer on <640px viewport)
- Main content: 16px padding, 12-16px vertical card spacing

### Day flow (per-day page)
```
[ phase tabs: Hook · Context · BUILD · Share · Reflect ]
[ Rayda greeting for this phase ]
[ Phase content card(s) ]
[ Next phase →  /  Back ]
```
- Phase indicator at top: 5 inline items, current highlighted coral
- Daily structure NEVER skipped, NEVER reordered (per BRIEF pedagogy)
- Share phase is non-negotiable (squad share prompt + brand book reference)

### Wizard step (Prompt Builder)
- Step count eyebrow ("Step 1 of 5") + Rayda's question as the H1
- Helper text in muted below
- Step input: 2-4 chunky chips (single or multi-select), OR text input, OR textarea, OR color picker
- Bottom row: Back button (left) · step indicator (center) · Next button (right, coral)

### Prompt preview
- Rayda intro ("Here's your prompt. Looks like you?")
- Preview box (amber bg, mono, pre-wrap)
- Primary button: "Copy & open [Tool] →" (Gemini / Pollinations / Higgsfield)
- Secondary: "Edit prompt"
- Footer Rayda note: "I'll be here when you're back."

### Upload return
- Drag-drop zone with dashed border, "Drop your file here" + icon
- After upload: preview thumbnail + filename + "Save to brand kit" primary button
- Loading state: spinner + Rayda copy ("Saving to your brand kit...")
- Success: "That's IT. Day N saved." + auto-progress to Reflect

### Brand kit (where it all lives)
- Hero card: brand name (serif, 28px) + tagline + 3 brand colors as swatches
- Logo card (Day 2 artifact, large)
- Storyboard strip (5 thumbnails from Day 6)
- Ad video preview card (Day 7)
- All artifacts gallery (grid, filterable by day)

---

## 8. Voice ↔ visual integration

Every screen has Rayda copy. Reference `content/RAYDA_VOICE.md` before writing any new UI string.

- The **Rayda avatar block** anchors her voice. Position varies (top of greeting, mid-wizard, footer) but she ALWAYS appears with text — never as a silent decoration.
- **Headings** in serif are usually Rayda speaking the question or framing the day. They read as her voice in print form.
- **Eyebrows** (UPPERCASE labels) are neutral UI affordances — they're NOT Rayda.

---

## 9. Accessibility

- All chip buttons / inputs: min 44×44px tap target (we use 60px chips — overshoot is fine)
- Focus rings: 2px coral primary on `:focus-visible`, no offset
- Color is never the only signal — selected chip has 2px border AND color shift AND optional check icon
- All Rayda avatar blocks: avatar gets `aria-label="Rayda"`, message text is in semantic `<p>`
- Headings: real `<h1>`-`<h3>` tags, proper outline per page
- Forms: every input has a `<label>`, error messages use semantic color + icon + text (not color alone)

---

## 10. Anti-patterns (do not ship)

- ❌ A heading without serif font
- ❌ Two primary buttons on the same screen (the one CTA must be obvious)
- ❌ "OK" / "Submit" / "Done" button labels (always use the verb of what's actually happening — "Save to brand kit", "Copy & open Gemini")
- ❌ Sentence case violations ("Today Is Your Day" — no)
- ❌ Gray-on-gray cards (every card uses white surface + subtle border)
- ❌ A chip without an icon (chips are visual; icon + label is the pattern)
- ❌ Rayda speaking in title case ("Today's The Day We Find Your Spark" — no)
- ❌ "Loading..." spinners without a Rayda voice message
- ❌ Empty states that just say "Nothing here yet" (always frame it forward: "Day 1 unlocks today. Let's go.")

---

## 11. Mobile vs desktop

- **Desktop / tablet (≥640px):** sidebar layout per the auth shell diagram. Full prompt builder side-by-side.
- **Mobile (<640px):** sidebar becomes a slide-over drawer (hamburger top-left). Day nav pills stack vertically. Wizard chip grid becomes 1-column.
- Test target: iPhone 13 portrait (390×844). Most girls will use family iPad mini or shared school Chromebooks.

---

## 12. What's locked vs what's open

**Locked:**
- Aesthetic anchor + voice
- Type system (Fraunces + Inter, 2 weights)
- Component patterns (chip, card, button, day nav, Rayda block)
- Daily phase structure (Hook → Context → Build → Share → Reflect)
- Squad code input pattern + primary button style

**Open (need brand team / Sarah / Reem):**
- Exact final hex codes for primary + accents
- Whether Rayda gets an illustrated mascot vs the gradient circle (currently gradient — minimal viable)
- Photography style for any marketing screens (out of scope for v1 portal)

---

*Design v1 — Sarah, May 14, 2026. See `content/girls_camp_portal_mockups_v1` widget for the visual. Lock by May 25 alongside content lock.*
