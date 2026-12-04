/**
 * Stable hue for a project/space monogram. Mirrors the avatar hash so a project
 * keeps the same chip color in the sidebar, lists, and cards.
 */
export function projectMarkClass(key: string): string {
  const input = key.length <= 32 ? key : key.slice(0, 32);
  let hash = 0x811c9dc5;

  for (let index = 0; index < input.length; index++) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return `project-mark--${((hash >>> 0) % 5) + 1}`;
}

/** First grapheme-ish character for the monogram; safe for Latin and Japanese keys. */
export function projectInitial(nameOrKey: string): string {
  return nameOrKey.trim().charAt(0) || "?";
}
