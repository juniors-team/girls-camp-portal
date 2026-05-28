"use client";

import { useEffect } from "react";
import "./cursor-sparkles.css";

const SPARKLE_EMOJIS = ["✨", "🎀", "💖", "⭐", "🌟"];
const SPAWN_INTERVAL_MS = 70; // throttle — at most one sparkle every ~70ms
const PARTICLE_LIFETIME_MS = 900; // matches CSS animation duration
const MAX_LIVE_PARTICLES = 40;

/**
 * Sparkles trail — drops a small girly emoji (✨ 🎀 💖 ⭐ 🌟) at the
 * cursor as it moves. Each particle fades + drifts up + vanishes.
 *
 * Mounted at the (app) layout so it covers /journey, /day/*, /stage/*,
 * /brand. Skipped on touch devices and when prefers-reduced-motion is
 * set, since the trail is purely decorative.
 */
export function CursorSparkles() {
  useEffect(() => {
    // Bail on touch + reduced motion + admin pages just in case.
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (reduced || coarsePointer) return;

    let lastSpawn = 0;
    let liveCount = 0;

    function spawn(x: number, y: number) {
      if (liveCount >= MAX_LIVE_PARTICLES) return;
      const el = document.createElement("span");
      el.className = "cursor-sparkle";
      el.textContent =
        SPARKLE_EMOJIS[Math.floor(Math.random() * SPARKLE_EMOJIS.length)];
      // Random tweaks so the trail feels organic
      const drift = (Math.random() - 0.5) * 40; // px sideways
      const size = 14 + Math.random() * 10;
      const rot = (Math.random() - 0.5) * 60;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.fontSize = `${size}px`;
      el.style.setProperty("--drift", `${drift}px`);
      el.style.setProperty("--rot", `${rot}deg`);
      document.body.appendChild(el);
      liveCount++;
      window.setTimeout(() => {
        el.remove();
        liveCount = Math.max(0, liveCount - 1);
      }, PARTICLE_LIFETIME_MS);
    }

    function onMove(e: MouseEvent) {
      const now = performance.now();
      if (now - lastSpawn < SPAWN_INTERVAL_MS) return;
      lastSpawn = now;
      spawn(e.clientX, e.clientY);
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return null;
}
