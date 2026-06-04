/**
 * Day 3 — Production Foundation.
 *
 * Every girl builds the SAME format: a 3-page landing site.
 * - Page 1: Home (vision + mission)
 * - Page 2: Brand Story / About Us
 * - Page 3: Brand-kind-specific (Products / Services / App Demo / Events)
 *
 * Brand kind is read from Day 1's worldDump.brandKind — NOT re-asked on Day 3.
 */

import type { PromptContext } from "@/lib/prompt-builder/types";

// ──────────────────────────────────────────────────────────────────
// Brand kind — 4 options matching Day 1's worldDump.brandKind.
// Auto-filled from Day 1; only shown as a picker if Day 1 left it blank.
// ──────────────────────────────────────────────────────────────────

export const BRAND_KINDS = [
  {
    value: "product",
    label: "Product",
    emoji: "🛍️",
    helper: "You sell something — physical or digital.",
    thirdPageName: "Products",
    thirdPageHelper: "Showcase your products with examples and details.",
  },
  {
    value: "service",
    label: "Service",
    emoji: "🛠️",
    helper: "You do something for someone — coaching, classes, sessions.",
    thirdPageName: "Services",
    thirdPageHelper: "Explain the services you offer and how to book.",
  },
  {
    value: "app",
    label: "App",
    emoji: "📱",
    helper: "You built an app or digital tool.",
    thirdPageName: "App Demo",
    thirdPageHelper: "Explain the concept and show how it works.",
  },
  {
    value: "community",
    label: "Community",
    emoji: "👥",
    helper: "You bring people together around a shared thing.",
    thirdPageName: "Events",
    thirdPageHelper: "Share your community concept and event types.",
  },
] as const;

export type BrandKind = (typeof BRAND_KINDS)[number]["value"];

/** The name of the third tab/page given a brand kind. */
export function thirdPageName(kind: BrandKind | null): string {
  if (!kind) return "Offers";
  return BRAND_KINDS.find((k) => k.value === kind)?.thirdPageName ?? "Offers";
}

/** Map Day 1 worldDump.brandKind → our BrandKind (handles blank + mismatches). */
export function normalizeBrandKind(
  raw: string | null | undefined
): BrandKind | null {
  if (!raw) return null;
  const match = BRAND_KINDS.find((k) => k.value === raw);
  return match ? match.value : null;
}

// ──────────────────────────────────────────────────────────────────
// The fixed 3-page structure every girl gets
// ──────────────────────────────────────────────────────────────────

export const FIXED_PAGES = [
  {
    id: "home",
    name: "Home",
    emoji: "🏠",
    description: "Your vision + mission. This is the face of your brand.",
  },
  {
    id: "brandStory",
    name: "Brand Story",
    emoji: "📖",
    description: "Why you started it. Who you are. What you stand for.",
  },
  {
    id: "thirdPage",
    name: "", // filled dynamically from thirdPageName(brandKind)
    emoji: "✨",
    description: "", // filled dynamically
  },
] as const;

// ──────────────────────────────────────────────────────────────────
// Wireframe block — placed in the canvas stack
// ──────────────────────────────────────────────────────────────────

export type WireframeBlockType =
  // Universal — appear on all pages / any brand kind
  | "hero"
  | "about"
  | "image"
  | "text"
  | "cta"
  | "testimonials"
  | "contact"
  | "footer"
  // Product-specific
  | "productGrid"
  | "featuredProduct"
  // Service-specific
  | "servicesCards"
  | "bookSession"
  // App-specific
  | "appConcept"
  | "appDemo"
  | "appFeatures"
  // Community-specific
  | "eventsList"
  | "communityDescription"
  | "joinCallout";

export type WireframeBlock = {
  id: string; // client-generated
  type: WireframeBlockType;
  props: { title?: string };
};

export type SiteStructure = {
  brandKind: BrandKind | null;
  blocks: WireframeBlock[];
};

export const EMPTY_SITE_STRUCTURE: SiteStructure = {
  brandKind: null,
  blocks: [],
};

// ──────────────────────────────────────────────────────────────────
// Palette — sections she can add to her wireframe
// ──────────────────────────────────────────────────────────────────

export type PaletteItem = {
  type: WireframeBlockType;
  label: string;
  emoji: string;
  helper: string;
  /** null = universal; otherwise only shows when that brandKind is active. */
  brandKind: BrandKind | null;
  defaultTitle?: string;
};

export const PALETTE: PaletteItem[] = [
  // ── Universal ──────────────────────────────────────────────────
  { type: "hero",         label: "Hero banner",   emoji: "🌟", helper: "Big headline + tagline at the top of a page.",           brandKind: null, defaultTitle: "Welcome" },
  { type: "about",        label: "About",         emoji: "📖", helper: "Who you are and why this brand exists.",                 brandKind: null, defaultTitle: "About us" },
  { type: "image",        label: "Image",         emoji: "🖼️", helper: "Full-width photo or illustration.",                     brandKind: null },
  { type: "text",         label: "Text block",    emoji: "📝", helper: "A paragraph — story, manifesto, mission.",               brandKind: null },
  { type: "cta",          label: "CTA button",    emoji: "🔘", helper: "Call to action — 'Shop now', 'Join', 'Book', etc.",      brandKind: null, defaultTitle: "Get started" },
  { type: "testimonials", label: "Testimonials",  emoji: "💬", helper: "Quotes or reviews from real people.",                   brandKind: null, defaultTitle: "What people say" },
  { type: "contact",      label: "Contact",       emoji: "✉️", helper: "Email / DMs / location.",                              brandKind: null, defaultTitle: "Get in touch" },
  { type: "footer",       label: "Footer",        emoji: "🦶", helper: "Links + credits at the very bottom.",                   brandKind: null },

  // ── Product ────────────────────────────────────────────────────
  { type: "productGrid",     label: "Products grid",    emoji: "🛍️", helper: "Grid of products with name, example, price.",    brandKind: "product", defaultTitle: "Shop the collection" },
  { type: "featuredProduct", label: "Featured product", emoji: "⭐", helper: "One product spotlighted big — the star of the shop.", brandKind: "product", defaultTitle: "Featured" },

  // ── Service ────────────────────────────────────────────────────
  { type: "servicesCards", label: "Services list", emoji: "🧰", helper: "Cards listing each service type + description.",       brandKind: "service", defaultTitle: "What we offer" },
  { type: "bookSession",   label: "Book / Contact", emoji: "📅", helper: "A booking form or link to schedule a session.",       brandKind: "service", defaultTitle: "Book your spot" },

  // ── App ────────────────────────────────────────────────────────
  { type: "appConcept",  label: "App concept",  emoji: "💡", helper: "Explain what the app does and who it helps.",             brandKind: "app", defaultTitle: "What it does" },
  { type: "appFeatures", label: "Key features", emoji: "✅", helper: "List the 3–4 most important things the app can do.",      brandKind: "app", defaultTitle: "Key features" },
  { type: "appDemo",     label: "Demo section", emoji: "📲", helper: "Screenshots or a walkthrough of the app in action.",      brandKind: "app", defaultTitle: "See it in action" },

  // ── Community ──────────────────────────────────────────────────
  { type: "communityDescription", label: "Community intro", emoji: "👥", helper: "What the community is, who it's for, the vibe.",  brandKind: "community", defaultTitle: "Who we are" },
  { type: "eventsList",           label: "Events list",     emoji: "📆", helper: "Upcoming or recurring events / gatherings.",       brandKind: "community", defaultTitle: "What's happening" },
  { type: "joinCallout",          label: "Join us",         emoji: "🤝", helper: "Invitation to join + where (Discord, WhatsApp…).", brandKind: "community", defaultTitle: "Be part of it" },
];

/** All palette items available for a given brand kind (universal + that kind's). */
export function availablePalette(brandKind: BrandKind | null): PaletteItem[] {
  return PALETTE.filter(
    (p) => p.brandKind === null || p.brandKind === brandKind
  );
}

/** Look up a palette item by block type (for rendering placed blocks). */
export function paletteItemFor(type: WireframeBlockType): PaletteItem | null {
  return PALETTE.find((p) => p.type === type) ?? null;
}

// ──────────────────────────────────────────────────────────────────
// Starter stack — seeded when brand kind is first confirmed on Day 3.
// Gives her a sensible default she can edit / remove / reorder.
// ──────────────────────────────────────────────────────────────────

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function makeBlock(type: WireframeBlockType): WireframeBlock {
  const def = paletteItemFor(type);
  return { id: uid(), type, props: { title: def?.defaultTitle ?? "" } };
}

export function starterBlocks(brandKind: BrandKind): WireframeBlock[] {
  // Home page foundation: hero + about + CTA
  // Then the brand-kind-specific key section(s)
  // Then contact + footer
  const stacks: Record<BrandKind, WireframeBlockType[]> = {
    product:   ["hero", "about", "productGrid",          "cta", "contact", "footer"],
    service:   ["hero", "about", "servicesCards",        "cta", "contact", "footer"],
    app:       ["hero", "appConcept", "appFeatures",     "cta", "contact", "footer"],
    community: ["hero", "about", "communityDescription", "eventsList", "joinCallout", "footer"],
  };
  const ordered: WireframeBlockType[] = stacks[brandKind];

  const seen = new Set<WireframeBlockType>();
  return ordered.filter((t) => {
    if (seen.has(t)) return false;
    seen.add(t);
    return true;
  }).map(makeBlock);
}

// ──────────────────────────────────────────────────────────────────
// Google Stitch prompt builder
// Always generates a 3-page landing site.
// ──────────────────────────────────────────────────────────────────

export function buildStitchPrompt(
  ctx: PromptContext,
  structure: SiteStructure
): string {
  const brand = ctx.brand ?? {};
  const name = brand.name?.trim() || "(unnamed brand)";
  const tagline = brand.tagline?.trim() || "";
  const desc = brand.description?.trim() || "";
  const audience = brand.targetAudience?.trim() || "";
  const story = brand.brandStory?.trim() || "";
  const tone = (brand.tone ?? []).slice(0, 3).join(", ");
  const feelings = (brand.feelingWords ?? []).slice(0, 3).join(", ");
  const colors = brand.brandColors ?? {};
  const kind = structure.brandKind ?? "product";
  const thirdPage = thirdPageName(structure.brandKind);

  const thirdPageDescription = {
    product:   `Products page — list each product with a name, a short example, and key details (price, size, what it does). Each product gets its own card. Add a "Shop / Order" CTA.`,
    service:   `Services page — list the types of services offered. Each service gets a card with its name, a 1–2 sentence description, and a "Book" or "Learn more" button.`,
    app:       `App Demo page — explain what the app does, who it's for, and why it matters. Show 3–4 key features. Add a demo section with placeholder screenshots of the app in action. Include a "Try it" or "Download" CTA.`,
    community: `Events page — describe the community concept (who it's for, what the shared thing is). List 2–3 example event types (e.g. weekly meetup, monthly market, online session). Add a "Join us" callout with how to sign up.`,
  }[kind];

  const blockLines = structure.blocks
    .map((b, i) => {
      const def = paletteItemFor(b.type);
      const label = def?.label ?? b.type;
      const title = b.props.title?.trim();
      const titlePart = title ? ` — titled "${title}"` : "";
      return `  ${i + 1}. ${label}${titlePart}: ${def?.helper ?? ""}`;
    })
    .join("\n");

  return `Build a website for a brand in Google Stitch using these instructions:

BRAND
- Name: ${name}${tagline ? `\n- Tagline: ${tagline}` : ""}
- What it is: ${desc}
- Audience: ${audience}
- Brand type: ${kind}${story ? `\n- Why it exists: ${story}` : ""}

TONE & FEEL
- Tone: ${tone || "(match the brand description)"}
- Feeling words: ${feelings || "(match the brand description)"}

COLOR PALETTE
- Main color: ${colors.main ?? "#000000"}
- Accent 1: ${colors.accent1 ?? "#000000"}
- Accent 2: ${colors.accent2 ?? "#000000"}
Use these AS the actual brand colors everywhere. Don't substitute generic palettes.

FORMAT
Build a 3-page website with a top navigation bar showing these tabs:
  1. Home
  2. Brand Story
  3. ${thirdPage}

PAGE 1 — HOME
The home page is the campaign/landing page. It introduces the vision and mission of the brand. It should feel like a statement — not a product catalog. Include the hero headline, a short brand purpose statement, and a clear call to action.

PAGE 2 — BRAND STORY
This is the "About us" page. It tells the origin story: why the founder started this brand, what they believe, and what makes it different. Use the brand story above as the copy source.

PAGE 3 — ${thirdPage.toUpperCase()}
${thirdPageDescription}

SECTIONS ON THE HOME PAGE (render these in this order, top to bottom):
${blockLines || "  Hero → About → CTA → Footer (default if no blocks placed)"}

VISUAL DIRECTION
- Use the brand's tone and feeling words to drive every design decision.
- Real-sounding placeholder copy in the brand's voice — no Lorem ipsum, no generic filler.
- Imagery that matches a ${kind} brand (real or placeholder, not stock clichés).
- Mobile-first. Looks great on a phone, scales cleanly to desktop.
- Clean and uncluttered — white space matters as much as content.

DO NOT
- No Lorem ipsum or generic placeholder text
- No colors from outside the palette above
- No generic SaaS hero with floating screenshots (unless it's an app brand)
- No multiple competing CTAs in one section
- No fake reviews or invented contact info

GOAL
First-pass prototype I can take into Google Stitch and iterate on. Match the brand exactly, build all 3 pages with correct navigation, use the listed colors as the actual palette.`;
}
