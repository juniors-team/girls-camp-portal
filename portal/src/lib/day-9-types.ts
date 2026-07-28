/**
 * Day 9 — Launch Day (Stage 5 · Demo). The celebratory finale.
 *
 * No new work is made. Day 9 gathers everything: an inspiration quote, a
 * direct link to her brand kit (which doubles as her pitch deck on the day),
 * and a "launch" action that closes the whole journey.
 */

export type LaunchQuote = { quote: string; author: string };

/** A small rotation so different founders see different lines. */
export const LAUNCH_QUOTES: LaunchQuote[] = [
  {
    quote: "Every big brand started as a brave little idea. Yours is real now.",
    author: "Rayda",
  },
  { quote: "If you can dream it, you can do it.", author: "Walt Disney" },
  {
    quote:
      "You didn't wait until you were ready — you built it anyway. That's a founder.",
    author: "Rayda",
  },
  {
    quote: "Believe you can and you're halfway there.",
    author: "Theodore Roosevelt",
  },
  {
    quote: "Today, the world meets something only you could make.",
    author: "Rayda",
  },
];

/** Deterministic pick (by the girl's id) — no randomness, stable per founder. */
export function pickQuote(seed: number): LaunchQuote {
  const i = Math.abs(Math.trunc(seed)) % LAUNCH_QUOTES.length;
  return LAUNCH_QUOTES[i];
}
