/**
 * PhasePillRow — the 5 phase pills shown at the top of every Day page.
 *
 * Hook · Context · Build · Share · Reflect
 *
 * States:
 *   default   cream bg, charcoal text
 *   done      mint bg, charcoal text
 *   active    coral bg, white text
 */

export const PHASES = ["Hook", "Context", "Build", "Share", "Reflect"] as const;
export type Phase = (typeof PHASES)[number];

type Props = {
  active?: Phase;
  done?: readonly Phase[];
};

function pillClass(state: "default" | "done" | "active") {
  const base =
    "inline-flex items-center px-3.5 py-1.5 rounded-[100px] border border-[rgba(229,74,98,0.18)] text-xs font-semibold";
  if (state === "active") return `${base} bg-[var(--coral)] text-white`;
  if (state === "done") return `${base} bg-[var(--mint)] text-[var(--charcoal)]`;
  return `${base} bg-[var(--cream)] text-[var(--charcoal)]`;
}

export function PhasePillRow({ active, done = [] }: Props) {
  return (
    <div className="flex flex-wrap gap-1.5" role="list" aria-label="Day phases">
      {PHASES.map((phase) => {
        const isActive = active === phase;
        const isDone = !isActive && done.includes(phase);
        const state = isActive ? "active" : isDone ? "done" : "default";
        return (
          <span key={phase} role="listitem" className={pillClass(state)}>
            {phase}
          </span>
        );
      })}
    </div>
  );
}
