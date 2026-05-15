/**
 * Roster line parsing. Supports the three shapes admins paste:
 *
 *   "Layan"               → { firstName: "Layan", lastName: null }
 *   "Layan Khaled"        → { firstName: "Layan", lastName: "Khaled" }
 *   "Khaled, Layan"       → { firstName: "Layan", lastName: "Khaled" }
 *
 * The comma form is "Last, First" (registrar convention). The space form
 * is "First Last" (everything after the first space is last name, so
 * "Maya Bint Saud" → first="Maya", last="Bint Saud").
 *
 * Returns null for empty/whitespace-only lines so callers can filter them.
 */

export type RosterEntry = {
  firstName: string;
  lastName: string | null;
};

export function parseRosterLine(line: string): RosterEntry | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  if (trimmed.includes(",")) {
    const [last, first] = trimmed.split(",", 2).map((s) => s.trim());
    if (!first) return { firstName: last, lastName: null };
    return { firstName: first, lastName: last || null };
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: null };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function parseRosterText(text: string): RosterEntry[] {
  return text
    .split(/\r?\n/)
    .map((line) => parseRosterLine(line))
    .filter((entry): entry is RosterEntry => entry !== null);
}

/**
 * For display in textareas pre-filled from existing rosters.
 * "Layan Khaled" or just "Layan" if no last name.
 */
export function formatRosterEntry(entry: {
  firstName: string;
  lastName: string | null;
}): string {
  return entry.lastName
    ? `${entry.firstName} ${entry.lastName}`
    : entry.firstName;
}
