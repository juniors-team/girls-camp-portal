/**
 * Day 4 — Foundation on Lovable.
 *
 * The girl no longer drags a wireframe or exports Stitch code. Instead she:
 *   1. picks HOW MANY pages her site has,
 *   2. picks each page's TYPE from pills (her brand kind's pages show first;
 *      the other kinds' pages collapse under "More"),
 *   3. writes a short custom description for each page,
 * and the portal turns all of that + her accumulated brand into ONE prompt she
 * pastes into Lovable (https://lovable.dev). Lovable generates the whole site
 * from the prompt — and she keeps refining it across Days 4–6 using its free
 * 5-credits-a-day refresh.
 *
 * Like every day, the portal NEVER calls an AI API — it just builds the prompt.
 */

import { thirdPageName, type BrandKind } from "@/lib/day-3-types";
import type { PromptContext } from "@/lib/prompt-builder/types";

export const LOVABLE_URL = "https://lovable.dev";
export const GOOGLE_SIGNUP_URL = "https://accounts.google.com/signup";

/** Lovable's free plan refreshes this many message credits every day. */
export const LOVABLE_DAILY_CREDITS = 5;

// ──────────────────────────────────────────────────────────────────
// Page types — pills. Grouped like the Day-3 palette: "core" pages
// everyone needs (universal) + one group per brand kind. In the picker,
// universal + her kind show up front; the other kinds collapse under "More".
// ──────────────────────────────────────────────────────────────────

export type PageGroup = "universal" | BrandKind;

export type PageType = {
  /** Stable key stored on the plan. */
  value: string;
  label: string;
  emoji: string;
  /** One-line "what goes on this page" helper. */
  blurb: string;
  group: PageGroup;
  /** Default page name when this pill is picked. */
  defaultName: string;
};

/** The special free-text page — always available at the end of the list. */
export const CUSTOM_PAGE_TYPE = "custom";

export const PAGE_TYPES: PageType[] = [
  // ── Universal — the pages nearly every brand wants ──
  { value: "home",        label: "Home",           emoji: "🏠", group: "universal", defaultName: "Home",        blurb: "The face of your brand — vision, mission, one big welcome." },
  { value: "about",       label: "Brand Story",    emoji: "📖", group: "universal", defaultName: "Brand Story", blurb: "Why you started it, who you are, what you stand for." },
  { value: "gallery",     label: "Gallery",        emoji: "🖼️", group: "universal", defaultName: "Gallery",     blurb: "A wall of photos of your brand, work, or moments." },
  { value: "contact",     label: "Contact",        emoji: "✉️", group: "universal", defaultName: "Contact",     blurb: "How people reach you — email, DMs, a little form." },
  { value: "faq",         label: "FAQ",            emoji: "❓", group: "universal", defaultName: "FAQ",         blurb: "Common questions with clear answers." },

  // ── Product ──
  { value: "shop",        label: "Shop",           emoji: "🛍️", group: "product",   defaultName: "Shop",        blurb: "A grid of your products with photos + prices." },
  { value: "productPage", label: "Product page",   emoji: "🏷️", group: "product",   defaultName: "Product",     blurb: "One product, spotlighted big, with the details." },
  { value: "collections", label: "Collections",    emoji: "🧺", group: "product",   defaultName: "Collections", blurb: "Your products sorted into themed groups." },

  // ── Service ──
  { value: "services",    label: "Services",       emoji: "🛠️", group: "service",   defaultName: "Services",    blurb: "Everything you offer, with what's included." },
  { value: "booking",     label: "Book a time",    emoji: "📅", group: "service",   defaultName: "Book",        blurb: "A calendar or form to reserve a session." },
  { value: "pricing",     label: "Pricing",        emoji: "💳", group: "service",   defaultName: "Pricing",     blurb: "Your packages and what each one costs." },

  // ── App ──
  { value: "features",    label: "Features",       emoji: "✨", group: "app",       defaultName: "Features",    blurb: "The cool things your app does, one by one." },
  { value: "howItWorks",  label: "How it works",   emoji: "🔢", group: "app",       defaultName: "How it works",blurb: "Simple numbered steps to get started." },
  { value: "download",    label: "Get the app",    emoji: "📲", group: "app",       defaultName: "Get it",      blurb: "Download buttons + a phone mockup." },

  // ── Community ──
  { value: "events",      label: "Events",         emoji: "🎉", group: "community", defaultName: "Events",      blurb: "Upcoming meetups and what's happening." },
  { value: "join",        label: "Join us",        emoji: "🤝", group: "community", defaultName: "Join",        blurb: "How to become part of your community." },
  { value: "members",     label: "Members",        emoji: "👥", group: "community", defaultName: "Members",     blurb: "Spotlight the people in your crew." },

  // ── The escape hatch ──
  { value: CUSTOM_PAGE_TYPE, label: "Custom page", emoji: "➕", group: "universal", defaultName: "New page",   blurb: "Anything else — describe it in your own words." },
];

export function pageTypeFor(value: string): PageType | null {
  return PAGE_TYPES.find((p) => p.value === value) ?? null;
}

const GROUP_LABELS: Record<PageGroup, string> = {
  universal: "Every brand",
  product: "🛍️ Product",
  service: "🛠️ Service",
  app: "📱 App",
  community: "👥 Community",
};

export type PageTypeGroupView = {
  group: PageGroup;
  label: string;
  /** Whether this group opens expanded (universal + her brand kind). */
  primary: boolean;
  items: PageType[];
};

/**
 * Grouped for the picker. Universal + her brand kind come first and open
 * expanded ("primary"); the other three kinds follow, collapsed. The Custom
 * pill is folded into the universal group so it's always reachable up front.
 */
export function groupedPageTypes(brandKind: BrandKind | null): PageTypeGroupView[] {
  const order: PageGroup[] = ["universal"];
  if (brandKind) order.push(brandKind);
  for (const k of ["product", "service", "app", "community"] as const) {
    if (!order.includes(k)) order.push(k);
  }
  return order.map((group) => ({
    group,
    label: GROUP_LABELS[group],
    primary: group === "universal" || group === brandKind,
    items: PAGE_TYPES.filter((p) => p.group === group),
  }));
}

// ──────────────────────────────────────────────────────────────────
// Plan model
// ──────────────────────────────────────────────────────────────────

export type LovablePage = {
  id: string;
  /** A PAGE_TYPES value, or CUSTOM_PAGE_TYPE. */
  type: string;
  /** Editable page name (defaults from the page type). */
  name: string;
  /** Her own words for what this page should have. */
  description: string;
};

export type LovablePlan = {
  pages: LovablePage[];
};

export const EMPTY_LOVABLE_PLAN: LovablePlan = { pages: [] };

export const MAX_LOVABLE_PAGES = 8;
export const PAGE_NAME_MAX = 28;
export const PAGE_DESC_MAX = 240;

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Brand-aware starter text for a page's description — pre-filled into the field
 * so it's editable AND ready to drop straight into the Lovable prompt. Custom
 * pages stay blank (the girl describes those herself).
 */
const PAGE_DESC_TEMPLATES: Record<string, (brand: string) => string> = {
  home: (b) => `A welcoming hero for ${b} with a short headline, one line on what we do, and a clear button — plus the vision and mission.`,
  about: (b) => `The story of ${b}: why it started, who's behind it, and what it stands for. Warm and personal.`,
  gallery: (b) => `A clean photo gallery showing ${b}'s work, products, or best moments.`,
  contact: (b) => `An easy way to reach ${b} — a short contact form or email, plus social links.`,
  faq: (b) => `A few common questions about ${b} with short, friendly answers.`,
  shop: (b) => `A grid of ${b}'s products, each with a photo, name, price, and an add-to-cart button.`,
  productPage: (b) => `One ${b} product shown big — photos, a description, the price, and a buy button.`,
  collections: (b) => `${b}'s products grouped into themed collections, each with its own cover image.`,
  services: (b) => `The services ${b} offers, each in its own card with what's included.`,
  booking: (b) => `An easy way to book ${b} — pick a time or fill a short request form.`,
  pricing: (b) => `${b}'s pricing options as clear cards showing what each one includes.`,
  features: (b) => `The main things ${b}'s app does, each with an icon and a short line.`,
  howItWorks: (b) => `How ${b} works, in 3–4 simple numbered steps.`,
  download: (b) => `A section to get the ${b} app — download buttons and a phone mockup.`,
  events: (b) => `Upcoming ${b} events and meetups, each with a date and short description.`,
  join: (b) => `How to join the ${b} community, with a clear call to action.`,
  members: (b) => `Spotlight the people in the ${b} community with photos and short bios.`,
};

export function defaultPageDescription(
  type: string,
  opts: { brandName?: string } = {}
): string {
  if (type === CUSTOM_PAGE_TYPE) return "";
  const brand = (opts.brandName ?? "").trim() || "your brand";
  const tmpl = PAGE_DESC_TEMPLATES[type];
  const text = tmpl ? tmpl(brand) : pageTypeFor(type)?.blurb ?? "";
  return text.slice(0, PAGE_DESC_MAX);
}

export function makeLovablePage(
  type: string,
  opts: { brandName?: string } = {}
): LovablePage {
  const def = pageTypeFor(type);
  return {
    id: uid(),
    type,
    name: def?.defaultName ?? "New page",
    description: defaultPageDescription(type, opts),
  };
}

/**
 * A sensible 3-page starting plan for her brand kind — Home, Brand Story, and
 * the one "offers" page that fits (Shop / Services / Features / Events). Each
 * page comes with pre-filled, editable, brand-aware copy. She can rename,
 * delete, reorder, and add more.
 */
export function starterLovablePlan(
  brandKind: BrandKind | null,
  brandName?: string
): LovablePlan {
  const thirdByKind: Record<BrandKind, string> = {
    product: "shop",
    service: "services",
    app: "features",
    community: "events",
  };
  const third = brandKind ? thirdByKind[brandKind] : "custom";
  const pages = ["home", "about", third].map((t) =>
    makeLovablePage(t, { brandName })
  );
  // Give the third page a kind-aware name matching the rest of the app.
  if (brandKind) pages[2].name = thirdPageName(brandKind);
  return { pages };
}

// ──────────────────────────────────────────────────────────────────
// Normalization — tolerant of anything previously stored.
// ──────────────────────────────────────────────────────────────────

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

export function normalizeLovablePlan(raw: unknown): LovablePlan {
  const o = asObj(raw);
  if (!o || !Array.isArray(o.pages)) return EMPTY_LOVABLE_PLAN;
  const pages: LovablePage[] = o.pages.flatMap((p, i) => {
    const po = asObj(p);
    if (!po) return [];
    const type = typeof po.type === "string" ? po.type : CUSTOM_PAGE_TYPE;
    const name =
      typeof po.name === "string" && po.name.trim()
        ? po.name.slice(0, PAGE_NAME_MAX)
        : pageTypeFor(type)?.defaultName ?? `Page ${i + 1}`;
    const description =
      typeof po.description === "string"
        ? po.description.slice(0, PAGE_DESC_MAX)
        : "";
    const id = typeof po.id === "string" ? po.id : uid();
    return [{ id, type, name, description }];
  });
  return { pages: pages.slice(0, MAX_LOVABLE_PAGES) };
}

// ──────────────────────────────────────────────────────────────────
// The Lovable prompt — brand context + her page plan → one paste.
// ──────────────────────────────────────────────────────────────────

function brandKindFromCtx(ctx: PromptContext): BrandKind | null {
  const k = (ctx.brand?.siteStructure?.brandKind ?? null) as string | null;
  if (k === "product" || k === "service" || k === "app" || k === "community") {
    return k;
  }
  if (k === "event" || k === "creator") return "community";
  return null;
}

export function buildLovablePrompt(
  ctx: PromptContext,
  plan: LovablePlan,
  opts: { brandName?: string; brandKind?: BrandKind | null } = {}
): string {
  const brand = ctx.brand ?? {};
  const name =
    (opts.brandName ?? "").trim() || (brand.name ?? "").trim() || "My brand";
  const desc = (brand.description ?? "").trim();
  const audience =
    (brand.targetAudience ?? "").trim() ||
    (brand.audienceDetail?.ageRange ?? "").trim();
  const story = (brand.brandStory ?? "").trim();
  const tone = (brand.tone ?? []).filter(Boolean).slice(0, 3).join(", ");
  const feelings = (brand.feelingWords ?? []).filter(Boolean).slice(0, 3).join(", ");
  const colors = brand.brandColors ?? {};
  const kind = opts.brandKind ?? brandKindFromCtx(ctx) ?? "product";
  const logo = brand.logoConfig ?? null;

  const pages = plan.pages.length
    ? plan.pages
    : starterLovablePlan(kind, name).pages;
  const navList = pages
    .map((p) => p.name.trim() || pageTypeFor(p.type)?.defaultName || "Page")
    .join(" · ");

  const pageBlocks = pages
    .map((p, i) => {
      const def = pageTypeFor(p.type);
      const pname = p.name.trim() || def?.defaultName || `Page ${i + 1}`;
      const what = p.description.trim() || def?.blurb || "";
      return `${i + 1}. ${pname}${what ? ` — ${what}` : ""}`;
    })
    .join("\n");

  const lines: string[] = [];
  lines.push(
    `Build me a complete, real, multi-page website. I'm a young founder and this is my brand's home on the internet. Keep it clean, modern, and mobile-first. Write real copy in my brand's voice — no "Lorem ipsum" and no generic filler.`
  );
  lines.push("");
  lines.push("MY BRAND");
  lines.push(`- Name: ${name}`);
  if (desc) lines.push(`- What it is: ${desc}`);
  if (audience) lines.push(`- Who it's for: ${audience}`);
  lines.push(`- Brand type: ${kind}`);
  if (story) lines.push(`- Why it exists: ${story}`);
  if (tone) lines.push(`- Tone: ${tone}`);
  if (feelings) lines.push(`- Feeling: ${feelings}`);
  if (logo?.logoText) lines.push(`- Logo text: ${logo.logoText}`);

  lines.push("");
  lines.push("COLORS — use these as the actual brand palette everywhere:");
  lines.push(`- Main: ${colors.main ?? "#111111"}`);
  lines.push(`- Accent 1: ${colors.accent1 ?? "#666666"}`);
  lines.push(`- Accent 2: ${colors.accent2 ?? "#cccccc"}`);
  lines.push("Don't swap in a generic template palette.");

  lines.push("");
  lines.push(
    `PAGES — build ${pages.length} page${pages.length === 1 ? "" : "s"}, with a top nav that links all of them (${navList}):`
  );
  lines.push(pageBlocks);

  lines.push("");
  lines.push(
    "Make it feel finished and premium — nice spacing, real headings, buttons that do something. When it's ready, give me a shareable published link."
  );

  return lines.join("\n");
}

// ──────────────────────────────────────────────────────────────────
// Refinement ideas — ready-to-paste follow-up messages for Days 5–6,
// each costing one credit. Built from her brand so they're specific.
// ──────────────────────────────────────────────────────────────────

export type Refinement = { title: string; prompt: string };

export function lovableRefinements(
  ctx: PromptContext,
  brandName?: string
): Refinement[] {
  const brand = ctx.brand ?? {};
  const name = (brandName ?? "").trim() || (brand.name ?? "").trim() || "my brand";
  const colors = brand.brandColors ?? {};
  const tone = (brand.tone ?? []).filter(Boolean).slice(0, 3).join(", ");

  const list: Refinement[] = [];
  list.push({
    title: "Fix the words",
    prompt: `Rewrite all the text on the site in the real voice of ${name}. Make it warm and clear, no placeholder text, and check for typos.`,
  });
  list.push({
    title: "Lock the colors",
    prompt: `Use exactly these brand colors everywhere — main ${colors.main ?? "#111111"}, accent ${colors.accent1 ?? "#666666"}, and ${colors.accent2 ?? "#cccccc"}. Don't use any other colors.`,
  });
  if (tone) {
    list.push({
      title: "Match the feeling",
      prompt: `Make the whole site feel ${tone}. Adjust the fonts, spacing, and buttons so it gives that feeling.`,
    });
  }
  list.push({
    title: "Make it phone-friendly",
    prompt: `Check every page on a phone screen. Fix anything that's squished, cut off, or hard to tap so it looks great on mobile.`,
  });
  list.push({
    title: "Add a page",
    prompt: `Add a new page called "________" and link it in the top menu. On it, put: ________.`,
  });
  return list;
}
