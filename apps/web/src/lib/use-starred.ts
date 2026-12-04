"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "vectorize-starred-projects";

function readStarred(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function useStarredProjects() {
  const [starred, setStarred] = useState<string[]>([]);

  useEffect(() => {
    setStarred(readStarred());

    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY) {
        setStarred(readStarred());
      }
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback((key: string) => {
    setStarred((current) => {
      const next = current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // The star is a convenience; ignore private-mode storage failures.
      }
      return next;
    });
  }, []);

  return { starred, toggle, isStarred: (key: string) => starred.includes(key) };
}
