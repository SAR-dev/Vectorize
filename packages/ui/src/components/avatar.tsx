import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "./cn";

const AVATAR_HUES = [
  "bg-avatar-1",
  "bg-avatar-2",
  "bg-avatar-3",
  "bg-avatar-4",
  "bg-avatar-5",
] as const;

/**
 * Stable per-user hue from a string id (FNV-1a over the first 32 bytes). The same id always
 * gets the same chip color, which is what makes avatars recognizable across the app.
 */
function hashHue(id: string): number {
  const input = id.length <= 32 ? id : id.slice(0, 32);
  let hash = 0x811c9dc5;

  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0) % AVATAR_HUES.length;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }

  const first = parts[0] ?? "";

  if (parts.length === 1) {
    return first.slice(0, 2);
  }

  return `${first.charAt(0)}${(parts[parts.length - 1] ?? first).charAt(0)}`.toUpperCase();
}

export type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
  name: string;
  /** Stable id (usually the user id) that picks the chip hue. */
  userId: string;
  size?: "xs" | "sm" | "md" | "lg";
};

/**
 * Initials chip for a person. The chip is labelled with the person's name; the initials are
 * decorative (the design contract keeps them as a deliberate contrast exception because the
 * full name is always shown beside the chip).
 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { name, userId, size = "md", className, ...props },
  ref,
) {
  return (
    <span
      aria-label={name}
      role="img"
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full",
        "font-[number:var(--weight-semibold)] text-[color:var(--avatar-fg)]",
        AVATAR_HUES[hashHue(userId)],
        size === "xs" && "size-5 text-[10px]",
        size === "sm" && "size-6 text-[length:var(--text-xs)]",
        size === "md" && "size-7 text-[length:var(--text-xs)]",
        size === "lg" && "size-8 text-[length:var(--text-sm)]",
        className,
      )}
      ref={ref}
      {...props}
    >
      <span aria-hidden="true">{initials(name)}</span>
    </span>
  );
});
