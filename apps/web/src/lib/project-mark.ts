/**
 * Stable hue for a project/space monogram. Mirrors the avatar hash so a project
 * keeps the same chip color in the sidebar, lists, and cards.
 *
 * The class strings are complete literals so Tailwind can see them. Pass the result
 * through `cn()` after the base mark classes so it replaces `bg-muted text-fg-muted`.
 */
export const PROJECT_MARK_CLASSES = [
  "bg-[color:color-mix(in_oklab,var(--avatar-1)_14%,var(--bg-surface))] text-[color:var(--avatar-1)]",
  "bg-[color:color-mix(in_oklab,var(--avatar-2)_14%,var(--bg-surface))] text-[color:var(--avatar-2)]",
  "bg-[color:color-mix(in_oklab,var(--avatar-3)_14%,var(--bg-surface))] text-[color:var(--avatar-3)]",
  "bg-[color:color-mix(in_oklab,var(--avatar-4)_14%,var(--bg-surface))] text-[color:var(--avatar-4)]",
  "bg-[color:color-mix(in_oklab,var(--avatar-5)_14%,var(--bg-surface))] text-[color:var(--avatar-5)]",
] as const;

export function projectMarkClass(key: string): string {
  const input = key.length <= 32 ? key : key.slice(0, 32);
  let hash = 0x811c9dc5;

  for (let index = 0; index < input.length; index++) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return (
    PROJECT_MARK_CLASSES[(hash >>> 0) % PROJECT_MARK_CLASSES.length] ?? PROJECT_MARK_CLASSES[0]
  );
}

/** First grapheme-ish character for the monogram; safe for Latin and Japanese keys. */
export function projectInitial(nameOrKey: string): string {
  return nameOrKey.trim().charAt(0) || "?";
}
