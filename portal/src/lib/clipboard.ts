/**
 * Copy `text` to the clipboard, then open `url` in a new tab — in the only
 * order that keeps BOTH working from inside a click handler:
 *
 *   1. clipboard.writeText FIRST, while the document still has focus.
 *      window.open steals focus, and a write started after that rejects with
 *      "Document is not focused".
 *   2. window.open synchronously, still inside the user gesture, so the popup
 *      blocker doesn't silently eat the tab. (An open that runs after an
 *      awaited save/clipboard call has lost the gesture and gets blocked.)
 *
 * Neither step is awaited before the other, so the user gesture is never lost.
 * Resolves true if the copy succeeded, false otherwise (the tab still opens).
 */
export function copyThenOpen(text: string, url: string): Promise<boolean> {
  let copy: Promise<void>;
  try {
    copy = navigator.clipboard.writeText(text);
  } catch {
    copy = Promise.reject(new Error("clipboard unavailable"));
  }
  window.open(url, "_blank", "noopener,noreferrer");
  return copy.then(() => true).catch(() => false);
}
