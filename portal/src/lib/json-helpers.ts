/**
 * SQLite doesn't have native JSON arrays. We store them as stringified JSON.
 * These helpers wrap the parse/stringify boilerplate.
 */

export function parseJsonArray<T = string>(value: string | null | undefined): T[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function stringifyArray<T>(arr: T[] | null | undefined): string | null {
  if (!arr || arr.length === 0) return null;
  return JSON.stringify(arr);
}

export function parseJsonObject<T = Record<string, unknown>>(
  value: string | null | undefined
): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function stringifyObject<T>(obj: T | null | undefined): string | null {
  if (!obj) return null;
  return JSON.stringify(obj);
}
