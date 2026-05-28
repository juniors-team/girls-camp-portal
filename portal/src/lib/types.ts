/**
 * Shared types used across the portal. The Prisma schema stores enums as
 * strings (SQLite limitation), so we define the canonical values here.
 */

export const ARTIFACT_TYPES = [
  "IDEA_NOTE",
  "MOOD_BOARD_IMAGE",
  "LOGO",
  "SITE_URL",
  "AD_VIDEO",
  "STORYBOARD_FRAME",
  "BOOTH_PHOTO",
  "POLAROID",
] as const;
export type ArtifactType = (typeof ARTIFACT_TYPES)[number];

export const PROGRESS_STATUSES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "COMPLETED",
] as const;
export type ProgressStatus = (typeof PROGRESS_STATUSES)[number];

export const ADMIN_ROLES = ["ADMIN", "SQUAD_LEAD"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const SITE_FORMATS = ["landing", "multipage", "app", "social"] as const;
export type SiteFormat = (typeof SITE_FORMATS)[number];

// The 6 squads — Arabic gem names.
// `name` is the English/code-friendly identifier (drives memberCode like
// "ALMAS-05"). `displayAr` is what's shown to the girls in the UI.
// Login input accepts EITHER the English name or the Arabic glyph.
export const SQUAD_CONFIGS = [
  { name: "Almas",    color: "#B8E0E8", displayAr: "ألماس" }, // diamond
  { name: "Kahrab",   color: "#F5B841", displayAr: "كهرب"  }, // amber
  { name: "Lulu",     color: "#F3E5D8", displayAr: "لؤلؤ"  }, // pearl
  { name: "Yaqut",    color: "#E8475A", displayAr: "ياقوت" }, // ruby
  { name: "Zumurrud", color: "#6BC396", displayAr: "زمرد"  }, // emerald
  { name: "Firooz",   color: "#5BB5C5", displayAr: "فيروز" }, // turquoise
] as const;

export const SLOTS_PER_SQUAD = 8;

/** English name → Arabic display string. Use this anywhere we render
 *  a squad name to a girl. Falls back to the name itself if unknown. */
export const SQUAD_DISPLAY_AR: Record<string, string> = Object.fromEntries(
  SQUAD_CONFIGS.map((s) => [s.name, s.displayAr])
);

export function displaySquadName(englishName: string): string {
  return SQUAD_DISPLAY_AR[englishName] ?? englishName;
}
