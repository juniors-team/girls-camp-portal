/**
 * Day 3 — Production Foundation. Component catalog + layout model.
 *
 * The girl builds her site by dragging COMPONENTS onto a canvas. Each component
 * is either:
 *   • size "full"  — a full-width section that stacks top-to-bottom (hero, products…)
 *   • size "small" — an element that takes only its own space and can sit
 *                    left / center / right and share a row (logo, notification, button…)
 *
 * Components are grouped: universal pieces everyone can use + four brand-kind
 * groups (product / service / app / community). All groups are shown; each has a
 * curated core set plus extras revealed under "More". Catalog is research-backed
 * (real e-commerce / service / app / community sites).
 */

import type { PromptContext } from "@/lib/prompt-builder/types";

// ──────────────────────────────────────────────────────────────────
// Brand kind — matches Day 1's worldDump.brandKind.
// ──────────────────────────────────────────────────────────────────

export const BRAND_KINDS = [
  { value: "product",   label: "Product",   emoji: "🛍️", helper: "You sell something — physical or digital.",        thirdPageName: "Products", thirdPageHelper: "Showcase your products with examples and details." },
  { value: "service",   label: "Service",   emoji: "🛠️", helper: "You do something for someone — classes, sessions.", thirdPageName: "Services", thirdPageHelper: "Explain the services you offer and how to book." },
  { value: "app",       label: "App",       emoji: "📱", helper: "You built an app or digital tool.",                 thirdPageName: "App Demo", thirdPageHelper: "Explain the concept and show how it works." },
  { value: "community", label: "Community", emoji: "👥", helper: "You bring people together around a shared thing.",   thirdPageName: "Events",   thirdPageHelper: "Share your community concept and event types." },
] as const;

export type BrandKind = (typeof BRAND_KINDS)[number]["value"];

export function thirdPageName(kind: BrandKind | null): string {
  if (!kind) return "Offers";
  return BRAND_KINDS.find((k) => k.value === kind)?.thirdPageName ?? "Offers";
}

export function normalizeBrandKind(raw: string | null | undefined): BrandKind | null {
  if (!raw) return null;
  const match = BRAND_KINDS.find((k) => k.value === raw);
  return match ? match.value : null;
}

export const FIXED_PAGES = [
  { id: "home",       name: "Home",        emoji: "🏠", description: "Your vision + mission. This is the face of your brand." },
  { id: "brandStory", name: "Brand Story", emoji: "📖", description: "Why you started it. Who you are. What you stand for." },
  { id: "thirdPage",  name: "",            emoji: "✨", description: "" },
] as const;

// ──────────────────────────────────────────────────────────────────
// Block + layout model
// ──────────────────────────────────────────────────────────────────

/** Loose string — the PALETTE below is the source of truth for valid types. */
export type WireframeBlockType = string;
export type BlockSize = "full" | "small";
export type BlockAlign = "left" | "center" | "right";
export type PaletteGroup = "universal" | "product" | "service" | "app" | "community";

/** Visual skeleton archetypes (how a component is drawn as a grey wireframe). */
export type Archetype =
  | "hero" | "text" | "image" | "button" | "chip" | "quote" | "contact"
  | "footer" | "grid" | "feature" | "list" | "badges" | "pricing" | "mockup"
  | "logo" | "bell" | "avatar" | "nav" | "search" | "calendar" | "downloads"
  | "chatlink" | "tiles" | "card" | "stat";

export type WireframeBlock = {
  id: string;
  type: WireframeBlockType;
  props: { title?: string };
  /** Only meaningful for size "small" — where it sits in its row. */
  align?: BlockAlign;
};

/** A single page of the site — its own name + its own stack of blocks. */
export type WireframePage = {
  id: string;
  name: string;
  blocks: WireframeBlock[];
};

export type SiteStructure = {
  brandKind: BrandKind | null;
  pages: WireframePage[];
};

export const EMPTY_SITE_STRUCTURE: SiteStructure = { brandKind: null, pages: [] };

export const MAX_PAGES = 8;
export const PAGE_NAME_MAX = 24;

export type PaletteItem = {
  type: WireframeBlockType;
  label: string;
  helper: string;
  group: PaletteGroup;
  size: BlockSize;
  archetype: Archetype;
  /** core items show up front; non-core hide under "More". */
  core: boolean;
  defaultTitle?: string;
  defaultAlign?: BlockAlign;
};

// Shorthand builders to keep the catalog readable.
const full = (
  type: string, label: string, archetype: Archetype, group: PaletteGroup,
  core: boolean, helper: string, defaultTitle?: string
): PaletteItem => ({ type, label, helper, group, size: "full", archetype, core, defaultTitle });
const small = (
  type: string, label: string, archetype: Archetype, group: PaletteGroup,
  core: boolean, helper: string, defaultAlign: BlockAlign = "center", defaultTitle?: string
): PaletteItem => ({ type, label, helper, group, size: "small", archetype, core, defaultAlign, defaultTitle });

// ──────────────────────────────────────────────────────────────────
// THE CATALOG
// ──────────────────────────────────────────────────────────────────

export const PALETTE: PaletteItem[] = [
  // ── Universal — full sections ──
  full("hero", "Hero", "hero", "universal", true, "Big headline + tagline at the top of a page.", "Welcome"),
  full("about", "About / Story", "text", "universal", true, "Who you are and why this brand exists.", "About us"),
  full("image", "Image", "image", "universal", true, "Full-width photo or illustration."),
  full("text", "Text block", "text", "universal", false, "A paragraph — story, manifesto, mission."),
  full("testimonials", "Testimonials", "quote", "universal", true, "Quotes or reviews from real people.", "What people say"),
  full("gallery", "Photo gallery", "grid", "universal", false, "A wall of photos.", "Gallery"),
  full("faq", "FAQ", "list", "universal", false, "Common questions with answers.", "Questions"),
  full("contact", "Contact", "contact", "universal", false, "Email / DMs / location.", "Get in touch"),
  full("footer", "Footer", "footer", "universal", true, "Links + credits at the very bottom."),
  // ── Universal — small elements ──
  small("logo", "Logo", "logo", "universal", true, "Your brand mark.", "left"),
  small("nav", "Nav menu", "nav", "universal", false, "A few links at the top.", "center"),
  small("search", "Search bar", "search", "universal", false, "A box to search.", "center"),
  small("notification", "Notification / Cart", "bell", "universal", true, "Bell or cart icon, usually top-right.", "right"),
  small("cta", "Button", "chip", "universal", true, "A tap-to-act button.", "center", "Get started"),
  small("avatar", "Avatar / Profile", "avatar", "universal", false, "A profile picture.", "left"),
  small("social", "Social icons", "nav", "universal", false, "Instagram / TikTok links.", "center"),
  small("newsletter", "Newsletter", "search", "universal", false, "Email signup box.", "center", "Join the list"),

  // ── Product ──
  full("productGrid", "Products grid", "grid", "product", true, "A wall of your products with photo + price.", "Shop the collection"),
  full("featuredProduct", "Featured product", "feature", "product", true, "One product, spotlighted big.", "Featured"),
  full("categoryTiles", "Category tiles", "tiles", "product", true, "Picture tiles that sort products into groups.", "Shop by category"),
  small("productCard", "Product card", "card", "product", true, "One item: photo, name, price.", "center"),
  small("priceBadge", "Price / Promo badge", "chip", "product", true, "A sale sticker like '20% off'.", "right", "20% off"),
  small("valueBadges", "Value badges", "badges", "product", true, "A row like 'Handmade · Free shipping'.", "center"),
  full("reviews", "Reviews & ratings", "quote", "product", false, "Star ratings from happy buyers.", "Reviews"),
  full("collection", "Collection / Lookbook", "grid", "product", false, "A styled set of products.", "Lookbook"),
  small("addToCart", "Add-to-cart button", "chip", "product", false, "Buy / add to bag button.", "center", "Add to cart"),

  // ── Service ──
  full("servicesList", "Services list", "list", "service", true, "Cards for each service you offer.", "What we offer"),
  full("booking", "Booking / Calendar", "calendar", "service", true, "Pick-a-time calendar to reserve a slot.", "Book a time"),
  full("pricingTiers", "Pricing tiers", "pricing", "service", true, "Packages with what's included.", "Pricing"),
  full("howItWorks", "How it works", "list", "service", true, "3–4 numbered steps.", "How it works"),
  small("bookButton", "Book button", "chip", "service", true, "A 'Book a session' button.", "center", "Book now"),
  small("trustBadges", "Trust badges", "badges", "service", true, "'Licensed · Top rated · Kid-safe'.", "center"),
  full("beforeAfter", "Before & after", "feature", "service", false, "A split image showing results.", "Before & after"),
  full("quoteForm", "Quote / Contact form", "contact", "service", false, "A form to request a quote.", "Get a quote"),
  small("ratingChip", "Rating chip", "stat", "service", false, "'★★★★★ 5.0'.", "left"),

  // ── App ──
  full("featuresGrid", "Features grid", "grid", "app", true, "Boxes with icon + text for each feature.", "Features"),
  full("screenshots", "Screenshots / Mockup", "mockup", "app", true, "Your app inside a phone frame.", "See it in action"),
  full("appHowItWorks", "How it works", "list", "app", true, "Simple numbered steps.", "How it works"),
  full("pricingPlans", "Pricing plans", "pricing", "app", true, "Free vs Paid cards.", "Plans"),
  small("downloadButtons", "Download buttons", "downloads", "app", true, "App Store / Google Play badges.", "center"),
  small("getStarted", "Get-started button", "chip", "app", true, "The main action button.", "center", "Get started free"),
  full("demoVideo", "Demo video", "image", "app", false, "A short video of the app.", "Watch the demo"),
  small("appRating", "Rating chip", "stat", "app", false, "'4.8 ★ on the App Store'.", "left"),
  small("statsCounter", "Stats counter", "badges", "app", false, "'10k users · 4.8 stars'.", "center"),

  // ── Community ──
  full("mission", "Mission / About", "text", "community", true, "Why your group exists.", "Our mission"),
  full("eventsList", "Events list", "list", "community", true, "Upcoming meetups + dates.", "What's happening"),
  full("photoGallery", "Photo gallery", "grid", "community", true, "Pictures from events.", "Moments"),
  small("memberSpotlight", "Member spotlight", "card", "community", true, "One member, photo + fun fact.", "center"),
  small("joinButton", "Join button", "chatlink", "community", true, "'Join the squad' button.", "center", "Join us"),
  small("discordLink", "Discord / Chat", "chatlink", "community", true, "Link to your group chat.", "right", "Join the chat"),
  full("feed", "Feed / News", "list", "community", false, "Latest posts and updates.", "Latest"),
  full("membersDirectory", "Members directory", "grid", "community", false, "A grid of everyone.", "Our crew"),
  small("communityStats", "Stats counter", "badges", "community", false, "'500 members · 30 events'.", "center"),
];

// ──────────────────────────────────────────────────────────────────
// Lookups + grouping
// ──────────────────────────────────────────────────────────────────

export function paletteItemFor(type: WireframeBlockType): PaletteItem | null {
  return PALETTE.find((p) => p.type === type) ?? null;
}

export function sizeOf(type: WireframeBlockType): BlockSize {
  return paletteItemFor(type)?.size ?? "full";
}

const GROUP_LABELS: Record<PaletteGroup, string> = {
  universal: "Basics",
  product: "🛍️ Product",
  service: "🛠️ Service",
  app: "📱 App",
  community: "👥 Community",
};

export type PaletteGroupView = {
  group: PaletteGroup;
  label: string;
  core: PaletteItem[];
  more: PaletteItem[];
};

/**
 * All groups, in order: Basics first, then the girl's own brand kind, then the
 * rest. Each split into core (shown) + more (under an expander).
 */
export function groupedPalette(brandKind: BrandKind | null): PaletteGroupView[] {
  const order: PaletteGroup[] = ["universal"];
  if (brandKind) order.push(brandKind);
  for (const k of ["product", "service", "app", "community"] as const) {
    if (!order.includes(k)) order.push(k);
  }
  return order.map((group) => {
    const items = PALETTE.filter((p) => p.group === group);
    return {
      group,
      label: GROUP_LABELS[group],
      core: items.filter((p) => p.core),
      more: items.filter((p) => !p.core),
    };
  });
}

// ──────────────────────────────────────────────────────────────────
// Block factory + starter stack
// ──────────────────────────────────────────────────────────────────

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function makeBlock(type: WireframeBlockType): WireframeBlock {
  const def = paletteItemFor(type);
  const block: WireframeBlock = {
    id: uid(),
    type,
    props: { title: def?.defaultTitle ?? "" },
  };
  if (def?.size === "small") block.align = def.defaultAlign ?? "center";
  return block;
}

export function starterBlocks(brandKind: BrandKind): WireframeBlock[] {
  const byKind: Record<BrandKind, WireframeBlockType[]> = {
    product:   ["logo", "notification", "hero", "productGrid", "valueBadges", "footer"],
    service:   ["logo", "bookButton", "hero", "servicesList", "pricingTiers", "footer"],
    app:       ["logo", "getStarted", "hero", "featuresGrid", "screenshots", "footer"],
    community: ["logo", "joinButton", "hero", "mission", "eventsList", "footer"],
  };
  return byKind[brandKind].map(makeBlock);
}

export function makePage(name: string, blocks: WireframeBlock[] = []): WireframePage {
  return { id: uid(), name, blocks };
}

/**
 * The 3 fixed camp pages, each seeded with a sensible starter layout for the
 * brand kind. She can rename / delete / reorder these and add more.
 */
export function starterPages(brandKind: BrandKind): WireframePage[] {
  const story: WireframeBlockType[] = ["logo", "hero", "about", "testimonials", "footer"];
  const thirdByKind: Record<BrandKind, WireframeBlockType[]> = {
    product:   ["logo", "hero", "categoryTiles", "productGrid", "reviews", "footer"],
    service:   ["logo", "hero", "servicesList", "pricingTiers", "howItWorks", "footer"],
    app:       ["logo", "hero", "featuresGrid", "screenshots", "appHowItWorks", "footer"],
    community: ["logo", "hero", "eventsList", "photoGallery", "joinButton", "footer"],
  };
  return [
    makePage("Home", starterBlocks(brandKind)),
    makePage("Brand Story", story.map(makeBlock)),
    makePage(thirdPageName(brandKind), thirdByKind[brandKind].map(makeBlock)),
  ];
}

// ──────────────────────────────────────────────────────────────────
// Normalization — accepts old (single-page) + new (multi-page) shapes.
// ──────────────────────────────────────────────────────────────────

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function normalizeBlock(raw: unknown): WireframeBlock | null {
  const bo = asObj(raw);
  if (!bo) return null;
  const id = typeof bo.id === "string" ? bo.id : null;
  const type = typeof bo.type === "string" ? bo.type : null;
  if (!id || !type) return null;
  const propsRaw = asObj(bo.props);
  const title = propsRaw && typeof propsRaw.title === "string" ? propsRaw.title : "";
  const align =
    bo.align === "left" || bo.align === "center" || bo.align === "right"
      ? bo.align
      : undefined;
  return { id, type, props: { title }, ...(align ? { align } : {}) };
}

/**
 * Migrate any stored shape into the canonical multi-page SiteStructure.
 *   • new:  { brandKind, pages: [{ id, name, blocks }] }
 *   • old:  { brandKind, blocks }  →  a single "Home" page
 */
export function normalizeSiteStructure(raw: unknown): SiteStructure {
  const o = asObj(raw);
  if (!o) return EMPTY_SITE_STRUCTURE;
  const brandKind = normalizeBrandKind(
    typeof o.brandKind === "string" ? o.brandKind : null
  );

  // New shape — a pages array.
  if (Array.isArray(o.pages)) {
    const pages: WireframePage[] = o.pages.flatMap((p, i) => {
      const po = asObj(p);
      if (!po) return [];
      const id = typeof po.id === "string" ? po.id : uid();
      const name =
        typeof po.name === "string" && po.name.trim()
          ? po.name.slice(0, PAGE_NAME_MAX)
          : `Page ${i + 1}`;
      const blocks = Array.isArray(po.blocks)
        ? po.blocks.map(normalizeBlock).filter((b): b is WireframeBlock => b !== null)
        : [];
      return [{ id, name, blocks }];
    });
    return { brandKind, pages };
  }

  // Old shape — a flat blocks list becomes a single Home page.
  if (Array.isArray(o.blocks)) {
    const blocks = o.blocks
      .map(normalizeBlock)
      .filter((b): b is WireframeBlock => b !== null);
    return { brandKind, pages: blocks.length ? [makePage("Home", blocks)] : [] };
  }

  return { brandKind, pages: [] };
}

/** Total blocks across every page — used for the "≥ 3 to submit" gate. */
export function totalBlocks(pages: WireframePage[]): number {
  return pages.reduce((sum, p) => sum + p.blocks.length, 0);
}

// ──────────────────────────────────────────────────────────────────
// Google Stitch prompt — describes the layout BY POSITION.
// ──────────────────────────────────────────────────────────────────

type Row =
  | { kind: "full"; block: WireframeBlock }
  | { kind: "smalls"; blocks: WireframeBlock[] };

/** Group the flat block list into visual rows (consecutive smalls share a row). */
export function toRows(blocks: WireframeBlock[]): Row[] {
  const rows: Row[] = [];
  let bucket: WireframeBlock[] = [];
  const flush = () => {
    if (bucket.length) { rows.push({ kind: "smalls", blocks: bucket }); bucket = []; }
  };
  for (const b of blocks) {
    if (sizeOf(b.type) === "small") {
      bucket.push(b);
    } else {
      flush();
      rows.push({ kind: "full", block: b });
    }
  }
  flush();
  return rows;
}

function labelFor(b: WireframeBlock): string {
  const def = paletteItemFor(b.type);
  const label = def?.label ?? b.type;
  const title = b.props.title?.trim();
  return title ? `${label} ("${title}")` : label;
}

/** Render one page's blocks as numbered, top→bottom layout lines. */
function layoutLinesFor(blocks: WireframeBlock[]): string {
  const rows = toRows(blocks);
  if (!rows.length) return "  (no components placed yet)";
  return rows
    .map((row, i) => {
      if (row.kind === "full") {
        return `  ${i + 1}. ${labelFor(row.block)} — full width`;
      }
      const byAlign = (a: BlockAlign) =>
        row.blocks
          .filter((b) => (b.align ?? "center") === a)
          .map(labelFor)
          .join(", ");
      const parts: string[] = [];
      const l = byAlign("left"), c = byAlign("center"), r = byAlign("right");
      if (l) parts.push(`left: ${l}`);
      if (c) parts.push(`center: ${c}`);
      if (r) parts.push(`right: ${r}`);
      return `  ${i + 1}. ROW — ${parts.join(" · ") || "items"}`;
    })
    .join("\n");
}

export function buildStitchPrompt(ctx: PromptContext, structure: SiteStructure): string {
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
  const pages = structure.pages;
  const pageCount = pages.length;

  const navList = pages.length
    ? pages.map((p, i) => `${i + 1}. ${p.name.trim() || `Page ${i + 1}`}`).join("  ")
    : "(no pages yet)";

  const layoutSections = pages.length
    ? pages
        .map((p, i) => {
          const pname = p.name.trim() || `Page ${i + 1}`;
          return `${pname.toUpperCase()} PAGE (top → bottom — place each piece EXACTLY where listed)\n${layoutLinesFor(p.blocks)}`;
        })
        .join("\n\n")
    : "(no pages built yet)";

  return `Build a ${pageCount}-page website in Google Stitch from these instructions:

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

PAGES
Build a ${pageCount}-page site with a top nav linking every page: ${navList}

LAYOUTS
${layoutSections}

Notes: "ROW" lines hold pieces side by side (left/center/right = where each sits). "full width" pieces span the page and stack in order.

VISUAL DIRECTION
- Let the brand's tone + feeling words drive every choice.
- Real copy in the brand's voice — no Lorem ipsum.
- Imagery for a ${kind} brand. Mobile-first, clean, uncluttered.

DO NOT
- No Lorem ipsum or generic filler. No colors outside the palette.
- Don't move pieces out of the positions listed above.

GOAL
A first-pass prototype: all ${pageCount} pages, exact layout and positions, listed colors only.`;
}
