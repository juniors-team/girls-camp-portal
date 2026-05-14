/**
 * Rayda — Founder Bot avatar block.
 * Used across all authenticated screens. Greeting copy varies by context.
 */

type Props = {
  greeting: string;
  size?: "sm" | "md" | "lg";
};

export function RaydaAvatar({ greeting, size = "md" }: Props) {
  const sizeClass = {
    sm: "size-10 text-base",
    md: "size-14 text-xl",
    lg: "size-20 text-3xl",
  }[size];

  return (
    <div className="flex items-start gap-3">
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-br from-orange-200 via-pink-200 to-amber-200 flex items-center justify-center shrink-0 shadow-sm ring-2 ring-white`}
        aria-label="Rayda"
      >
        <span className="font-display font-semibold text-stone-800">R</span>
      </div>
      <div className="pt-1">
        <p className="text-xs font-medium text-stone-500 uppercase tracking-wider">Rayda</p>
        <p className="text-sm text-stone-800 leading-snug mt-0.5">{greeting}</p>
      </div>
    </div>
  );
}
