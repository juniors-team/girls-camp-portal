/**
 * Prompt Builder — shared types.
 *
 * The PromptBuilder pattern lives at the heart of multi-day flows
 * (Days 1, 2, 4, 6, 7). Each day defines a config and the same
 * <PromptBuilder> component renders it.
 *
 * Pedagogy: the portal NEVER calls an AI API. It builds a high-quality
 * prompt, the girl copies it into ChatGPT, works with the AI as a
 * partner, then pastes the final result back into the portal so it
 * persists for the rest of the camp.
 */

import type { Brand } from "@prisma/client";

/** A single field on either the input form OR the paste-back output form. */
export type PromptField = {
  /** Stable key. Used as form name + map key into the `answers` record. */
  id: string;
  /** The question Rayda asks. Tone B (Coach) — direct, lower energy. */
  label: string;
  /** Optional helper line below the label. Tone B. */
  helper?: string;
  type:
    | "long_text"
    | "short_text"
    | "number"
    | "chips" // multi-row tappable buttons; one is picked
    | "cards"; // big visual choice cards with emoji
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  defaultValue?: string | number;
  placeholder?: string;
  /**
   * Options for type "chips" or "cards". value is what gets stored;
   * label is what's shown; emoji is optional decoration for "cards".
   */
  options?: Array<{ value: string; label: string; emoji?: string }>;
  /**
   * Soft client-side validation. Return a string to surface as an error,
   * or null/undefined when ok. Server re-validates with zod.
   */
  validate?: (value: string) => string | null;
};

/** Static context a day's config has access to when assembling the prompt.
 *  Carries EVERY accumulated brand decision + uploaded artifact URL so
 *  any future day's template can reference past work without each page
 *  having to hand-wire the data it might need. */
export type PromptContext = {
  girl: {
    firstName: string;
    /** Nullable: girls collect their age on Day 0 (/drop). Templates
     *  fall back to a generic phrasing when this is null. */
    age: number | null;
  };
  /** Brand state accumulated from earlier days. Day N+ prompts use any
   *  subset to ground ChatGPT in what she already decided. */
  brand?: {
    // Day 1
    name?: string | null;
    description?: string | null;
    targetAudience?: string | null;
    brandStory?: string | null;
    // Day 2
    tone?: string[];
    feelingWords?: string[];
    audienceDetail?: {
      ageRange?: string;
      caresAbout?: string;
      spendsTimeAt?: string;
    } | null;
    brandColors?: {
      main?: string;
      accent1?: string;
      accent2?: string;
    } | null;
    logoConfig?: {
      shape?: string;
      includesImage?: boolean;
      imageDescription?: string;
      fontStyle?: string;
      contentType?: string;
      logoText?: string;
    } | null;
    extraPrintChoice?: string | null;
    // Day 3 — site foundation
    siteFormat?: string | null;
    siteStructure?: {
      brandKind?:
        | "product"
        | "community"
        | "service"
        | "event"
        | "creator"
        | null;
      blocks?: Array<{
        id: string;
        type: string;
        props?: { title?: string };
      }>;
    } | null;
    // Day 4 — Replit ship-it
    siteUrlDraft?: string | null;
    // Day 5 — observation + one-fix
    siteObservations?: {
      tappedFirst?: string;
      gotStuck?: string;
      surprise?: string;
      observedAt?: string;
    } | null;
    oneFix?: string | null;
    // Day 4 / later
    brandVoiceUses?: string[];
    brandVoiceNever?: string[];
    // Day 5 / 8
    siteUrl?: string | null;
    tagline?: string | null;
    pitchBullets?: string[];
  };
  /** Public Supabase Storage URLs for uploaded artifacts, keyed by type. */
  artifacts?: {
    vibeImage?: string | null;
    logo2D?: string | null;
    logo3DRender?: string | null;
    logo3D?: string | null;
    extraPrint3DRender?: string | null;
    extraPrint3D?: string | null;
  };
};

/** Per-day config. Days 2/4/6/7 will instantiate this with their own shape. */
export type PromptBuilderConfig = {
  day: number;
  /** Used in PromptHistory.task — "ideation", "logo", etc. */
  task: string;
  /** What Rayda says at the top of the form. Tone A (Opener). */
  intro: string;
  /** Helper line above the form, Tone B. */
  subtitle?: string;

  /** Fields the girl fills before generating the prompt. */
  inputFields: PromptField[];

  /** Builds the prompt string from filled inputs + camp context. */
  buildPrompt: (answers: Record<string, string>, ctx: PromptContext) => string;

  /** Which external tool to send her to. */
  target: {
    name: string;
    url: string;
  };

  /** Fields she fills in AFTER returning with ChatGPT's response. */
  outputFields: PromptField[];

  /**
   * Map output-field id → Brand column. Days that don't write to Brand
   * directly can leave fields here unmapped and handle persistence in
   * their own server action.
   */
  outputColumns: Record<string, keyof Brand>;
};

/** Shape persisted on Brand.worldDump for Day 1 — also the input snapshot. */
export type Day1WorldDump = {
  problem: string;
  audience: string;
  brandKind?: "" | "product" | "service" | "app" | "community";
  whyDifferent?: string;
  extraDetail?: string;
  ideaCount: number;
};
