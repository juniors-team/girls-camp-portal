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
  say: (message: ReactNode, durationMs?: number) => void;
};

const RaydaContext = createContext<RaydaContextValue | null>(null);

export function useRayda(): RaydaContextValue {
  const ctx = useContext(RaydaContext);
  if (!ctx) {
    return { say: () => {} };
  }
  return ctx;
}

type ProviderProps = {
  defaultMessage: ReactNode;
  children: ReactNode;
};

export function RaydaProvider({ defaultMessage, children }: ProviderProps) {
  const [override, setOverride] = useState<ReactNode | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  const say = useCallback((message: ReactNode, durationMs = 3000) => {
    setOverride(message);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setOverride(null);
      timer.current = null;
    }, durationMs);
  }, []);

  const value = useMemo(() => ({ say }), [say]);

  return (
    <RaydaContext.Provider value={value}>
      <RaydaBubble message={override ?? defaultMessage} />
      {children}
    </RaydaContext.Provider>
  );
}
