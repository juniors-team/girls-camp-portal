/**
 * Prompt Builder config registry.
 *
 * Configs contain functions (buildPrompt, field.validate), which can't
 * cross the server → client boundary in Next.js App Router. So the
 * server page passes a string `dayKey` and the client component looks
 * up the full config here.
 *
 * Days 2/4/6/7 add their entries to this map.
 */

import type { PromptBuilderConfig } from "./types";
import { day1Config } from "./configs/day-1";
import { day2Config } from "./configs/day-2";

export const PROMPT_BUILDER_CONFIGS: Record<string, PromptBuilderConfig> = {
  "day-1": day1Config,
  "day-2": day2Config,
};

export function getPromptBuilderConfig(
  key: string
): PromptBuilderConfig | null {
  return PROMPT_BUILDER_CONFIGS[key] ?? null;
}
