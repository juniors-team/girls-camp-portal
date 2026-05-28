"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RaydaBubble } from "./rayda-bubble";

type RaydaContextValue = {
  /** Briefly override Rayda's bubble with a message (auto-clears). */
  say: (message: ReactNode, durationMs?: number) => void;
  /** Set a persistent page-level default that wins over the layout's
   *  stage greeting until explicitly cleared (pass null to clear).
   *  Useful when a route wants Rayda's bubble to host its intro copy. */
  setPageDefault: (message: ReactNode | null) => void;
};

const RaydaContext = createContext<RaydaContextValue | null>(null);

export function useRayda(): RaydaContextValue {
  const ctx = useContext(RaydaContext);
  if (!ctx) {
    return { say: () => {}, setPageDefault: () => {} };
  }
  return ctx;
}

type ProviderProps = {
  defaultMessage: ReactNode;
  children: ReactNode;
};

export function RaydaProvider({ defaultMessage, children }: ProviderProps) {
  const [override, setOverride] = useState<ReactNode | null>(null);
  const [pageDefault, setPageDefaultState] = useState<ReactNode | null>(null);
  const [talking, setTalking] = useState(false);
  const timer = useRef<number | null>(null);
  const talkTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
      if (talkTimer.current) window.clearTimeout(talkTimer.current);
    },
    []
  );

  const say = useCallback((message: ReactNode, durationMs = 3000) => {
    setOverride(message);
    // Trigger the avatar "talk-pulse" — short pop on each new message.
    setTalking(true);
    if (talkTimer.current) window.clearTimeout(talkTimer.current);
    talkTimer.current = window.setTimeout(() => {
      setTalking(false);
      talkTimer.current = null;
    }, 650);

    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setOverride(null);
      timer.current = null;
    }, durationMs);
  }, []);

  const setPageDefault = useCallback((message: ReactNode | null) => {
    setPageDefaultState(message);
    // Each page-level change also gives Rayda a quick "I noticed" pulse.
    if (message !== null) {
      setTalking(true);
      if (talkTimer.current) window.clearTimeout(talkTimer.current);
      talkTimer.current = window.setTimeout(() => {
        setTalking(false);
        talkTimer.current = null;
      }, 650);
    }
  }, []);

  const value = useMemo(
    () => ({ say, setPageDefault }),
    [say, setPageDefault]
  );

  return (
    <RaydaContext.Provider value={value}>
      {/* Sit above floating stickers so Rayda's words are never obscured */}
      <div style={{ position: "relative", zIndex: 20 }}>
        <RaydaBubble
          message={override ?? pageDefault ?? defaultMessage}
          talking={talking}
        />
      </div>
      {children}
    </RaydaContext.Provider>
  );
}
