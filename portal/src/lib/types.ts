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

// The 6 squads — names + placeholder hex. Brand team locks final colors.
export const SQUAD_CONFIGS = [
  { name: "Amber",  color: "#F5B841" },
  { name: "Coral",  color: "#FF8E72" },
  { name: "Rose",   color: "#F5A6B8" },
  { name: "Sky",    color: "#A6CEED" },
  { name: "Mint",   color: "#A6D9C0" },
  { name: "Sand",   color: "#E8D5B7" },
] as const;

export const SLOTS_PER_SQUAD = 8;
