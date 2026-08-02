/**
 * Brand-kind vocabulary — shared across the Production days.
 *
 * (Historically this file also held the Day-4 wireframe builder + Google Stitch
 * prompt. That whole system was replaced by the Lovable flow — see
 * `lib/lovable.ts`. Only the brand-kind helpers remain, since Day 1's
 * worldDump.brandKind still drives which Lovable page pills show first.)
 */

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
