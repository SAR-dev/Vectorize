export const RESERVED_PROJECT_KEYS = new Set(["API", "NEW", "ADMIN", "BROWSE", "SETTINGS", "DEV"]);

export const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9]{1,9}$/;

export type ProjectAccess = "private" | "view" | "edit";
export type ProjectRole = "viewer" | "editor" | "admin";
export type ProjectKeyError = "KEY_INVALID" | "KEY_RESERVED";

export function defaultRoleForAccess(access: ProjectAccess): ProjectRole | null {
  switch (access) {
    case "private":
      return null;
    case "view":
      return "viewer";
    case "edit":
      return "editor";
  }
}

export function normalizeProjectKey(key: string): string {
  return key.trim().toUpperCase();
}

export function projectKeyError(key: string): ProjectKeyError | null {
  if (!PROJECT_KEY_PATTERN.test(key)) {
    return "KEY_INVALID";
  }

  if (RESERVED_PROJECT_KEYS.has(key)) {
    return "KEY_RESERVED";
  }

  return null;
}

export function suggestProjectKey(name: string): string {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "PROJ";
  }

  const base =
    words.length > 1 ? words.map((word) => word.charAt(0)).join("") : (words[0] ?? "").slice(0, 4);

  let candidate = base.replace(/[^A-Z0-9]/g, "");

  if (!/^[A-Z]/.test(candidate)) {
    candidate = `P${candidate}`;
  }

  candidate = candidate.slice(0, 10);

  if (candidate.length < 2) {
    candidate = `${candidate}X`.slice(0, 2);
  }

  if (RESERVED_PROJECT_KEYS.has(candidate)) {
    candidate = `${candidate.slice(0, 8)}X`;
  }

  return candidate;
}
