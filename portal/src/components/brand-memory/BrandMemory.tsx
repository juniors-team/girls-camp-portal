"use client";

import { useMemo, useState } from "react";
import "./brand-memory.css";

/**
 * Brand Memory Match — a flip-to-match-pairs game built from a girl's own
 * brand (logo, vibe image, colors, tone words, name). Used as the "while
 * Replit builds your site" waiting room on Day 4. Purely playful: nothing
 * is saved, and she can leave whenever her site is ready.
 */

type Token = {
  id: string;
  kind: "image" | "color" | "word" | "name";
  label: string;
  imageUrl?: string;
  color?: string;
};

type Card = {
  /** Unique per card instance (token appears twice). */
  cardId: string;
  token: Token;
};

type Props = {
  brandName: string;
  logoUrl?: string | null;
  vibeUrl?: string | null;
  colors?: { main?: string; accent1?: string; accent2?: string };
  /** Tone / feeling words to draw word cards from. */
  words?: string[];
};

/** Cards on the board at level 1. Each Play-again adds a pair until we run
 *  out of distinct brand tokens, then difficulty ramps via flip-back speed. */
const START_PAIRS = 4;
const MIN_PAIRS = 4;

/** Build every distinct brand token she has — the deck draws a subset. */
function buildTokens(props: Props): Token[] {
  const tokens: Token[] = [];
  if (props.logoUrl) {
    tokens.push({
      id: "logo",
      kind: "image",
      label: "Your logo",
      imageUrl: props.logoUrl,
    });
  }
  if (props.vibeUrl) {
    tokens.push({
      id: "vibe",
      kind: "image",
      label: "Your vibe",
      imageUrl: props.vibeUrl,
    });
  }
  const c = props.colors ?? {};
  const colorEntries: Array<[string, string | undefined]> = [
    ["main", c.main],
    ["accent1", c.accent1],
    ["accent2", c.accent2],
  ];
  for (const [key, hex] of colorEntries) {
    if (hex) {
      tokens.push({
        id: `color-${key}`,
        kind: "color",
        label: hex,
        color: hex,
      });
    }
  }
  if (props.brandName && props.brandName !== "your brand") {
    tokens.push({
      id: "name",
      kind: "name",
      label: props.brandName,
    });
  }
  const seenWords = new Set<string>();
  for (const w of props.words ?? []) {
    const word = w.trim();
    if (!word || seenWords.has(word.toLowerCase())) continue;
    seenWords.add(word.toLowerCase());
    tokens.push({ id: `word-${word}`, kind: "word", label: word });
  }
  return tokens;
}

/** Deterministic-enough shuffle for a kids' card game. */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(tokens: Token[]): Card[] {
  const cards: Card[] = [];
  tokens.forEach((t) => {
    cards.push({ cardId: `${t.id}-a`, token: t });
    cards.push({ cardId: `${t.id}-b`, token: t });
  });
  return shuffle(cards);
}

export function BrandMemory(props: Props) {
  const allTokens = useMemo(() => buildTokens(props), [props]);
  const playable = allTokens.length >= MIN_PAIRS;

  const [level, setLevel] = useState(1); // Play-again bumps this
  const [round, setRound] = useState(0); // bump to reshuffle same level

  // More pairs each level, capped at how many distinct tokens she has.
  const pairCount = Math.min(allTokens.length, START_PAIRS + (level - 1));
  // Once pairs are maxed, keep ramping by shrinking the mismatch peek.
  const peekMs = Math.max(420, 850 - (level - 1) * 110);

  const deck = useMemo(
    () => buildDeck(shuffle(allTokens).slice(0, pairCount)),
    // round/level force a fresh shuffle + selection; tokens stable per brand
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round, level, allTokens, pairCount]
  );

  const [flipped, setFlipped] = useState<number[]>([]); // indices face-up this turn
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);

  const won = playable && pairCount > 0 && matched.size === pairCount;

  function handleFlip(index: number) {
    if (lock) return;
    const card = deck[index];
    if (matched.has(card.token.id)) return;
    if (flipped.includes(index)) return;
    if (flipped.length === 0) {
      setFlipped([index]);
      return;
    }
    // Second card.
    const firstIndex = flipped[0];
    const first = deck[firstIndex];
    setFlipped([firstIndex, index]);
    setMoves((m) => m + 1);
    if (first.token.id === card.token.id) {
      // Match!
      setMatched((prev) => {
        const next = new Set(prev);
        next.add(card.token.id);
        return next;
      });
      setFlipped([]);
    } else {
      // No match — flip back after a beat.
      setLock(true);
      window.setTimeout(() => {
        setFlipped([]);
        setLock(false);
      }, peekMs);
    }
  }

  function reset(harder = false) {
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setLock(false);
    if (harder) setLevel((l) => l + 1);
    setRound((r) => r + 1);
  }

  if (!playable) {
    return (
      <div className="bm-empty">
        Finish a little more of your brand first and this game fills up with
        your logo, colors, and words. For now — sit tight, your site is
        building!
      </div>
    );
  }

  return (
    <div className="bm-wrap">
      <div className="bm-hud">
        <span className="bm-hud-stat bm-hud-level">Level {level}</span>
        <span className="bm-hud-stat">
          <strong>{matched.size}</strong>/{pairCount} pairs
        </span>
        <span className="bm-hud-stat">
          <strong>{moves}</strong> {moves === 1 ? "flip" : "flips"}
        </span>
        <button type="button" className="bm-reset" onClick={() => reset(false)}>
          ↺ Shuffle
        </button>
      </div>

      <div
        className="bm-grid"
        data-count={deck.length}
        role="group"
        aria-label="Brand memory match"
      >
        {deck.map((card, i) => {
          const isMatched = matched.has(card.token.id);
          const isFlipped = flipped.includes(i) || isMatched;
          return (
            <button
              key={card.cardId}
              type="button"
              className={`bm-card${isFlipped ? " is-flipped" : ""}${
                isMatched ? " is-matched" : ""
              }`}
              onClick={() => handleFlip(i)}
              disabled={isMatched}
              aria-label={isFlipped ? card.token.label : "Hidden card"}
            >
              <span className="bm-card-inner">
                <span className="bm-face bm-face-back" aria-hidden>
                  ✦
                </span>
                <span className={`bm-face bm-face-front bm-${card.token.kind}`}>
                  {card.token.kind === "image" && card.token.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={card.token.imageUrl} alt={card.token.label} />
                  ) : card.token.kind === "color" ? (
                    <span
                      className="bm-swatch"
                      style={{ background: card.token.color }}
                    />
                  ) : (
                    <span className="bm-text">{card.token.label}</span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {won && (
        <div className="bm-won" role="status">
          <span className="bm-won-emoji" aria-hidden>
            🎉
          </span>
          You found all {pairCount} in {moves} flips! Your site might be ready —{" "}
          <button
            type="button"
            className="bm-won-again"
            onClick={() => reset(true)}
          >
            play again (harder)
          </button>{" "}
          or hit Next.
        </div>
      )}
    </div>
  );
}
