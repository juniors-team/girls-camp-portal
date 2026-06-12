/**
 * Day1RecapCard — read-only display of the girl's locked Day 1 brand.
 * Shown at the top of Day 2 (and later days) so she can re-anchor.
 */

type Props = {
  brandName: string | null;
  idea: string | null;
  targetAudience: string | null;
  brandStory: string | null;
};

export function Day1RecapCard({
  brandName,
  idea,
  targetAudience,
  brandStory,
}: Props) {
  return (
    <section
      style={{
        background: "linear-gradient(180deg, #FFFAF0 0%, #FFEDF9 100%)",
        border: "1.5px solid rgba(229, 74, 98, 0.18)",
        borderRadius: 22,
        padding: "20px 22px",
        boxShadow: "var(--shadow-bubble-sm)",
        position: "relative",
        zIndex: 5,
      }}
    >
      <p
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "var(--pink-berry)",
          margin: 0,
        }}
      >
        Day 1 · Locked in
      </p>
      <h2
        style={{
          fontFamily: "var(--font-display)",
          fontStyle: "italic",
          fontSize: 28,
          fontWeight: 500,
          lineHeight: 1.05,
          color: "var(--charcoal)",
          margin: "4px 0 12px",
          wordBreak: "break-word",
        }}
      >
        {brandName || "Your brand"}
      </h2>
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "1fr",
          gap: 10,
          margin: 0,
          fontSize: 13,
          lineHeight: 1.5,
          color: "var(--charcoal)",
        }}
      >
        <RecapField label="The idea" value={idea} />
        <RecapField label="Who it's for" value={targetAudience} />
        <RecapField label="Why it exists" value={brandStory} />
      </dl>
    </section>
  );
}

function RecapField({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--brown)",
        }}
      >
        {label}
      </dt>
      <dd style={{ margin: "2px 0 0" }}>
        {value || (
          <span style={{ color: "rgba(42,36,34,0.4)", fontStyle: "italic" }}>
            —
          </span>
        )}
      </dd>
    </div>
  );
}
