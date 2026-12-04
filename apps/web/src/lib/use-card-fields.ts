"use client";

import { useCallback, useEffect, useState } from "react";

export type CardFields = {
  assignee: boolean;
  priority: boolean;
  estimate: boolean;
  due: boolean;
  labels: boolean;
};

const STORAGE_KEY = "vectorize-card-fields";
const EVENT = "vectorize-card-fields-change";
const DEFAULTS: CardFields = {
  assignee: true,
  priority: true,
  estimate: true,
  due: true,
  labels: true,
};

function read(): CardFields {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULTS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return DEFAULTS;
    }
    return { ...DEFAULTS, ...(parsed as Partial<CardFields>) };
  } catch {
    return DEFAULTS;
  }
}

export function useCardFields() {
  const [fields, setFields] = useState<CardFields>(DEFAULTS);

  useEffect(() => {
    setFields(read());

    function onChange() {
      setFields(read());
    }

    window.addEventListener("storage", onChange);
    window.addEventListener(EVENT, onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener(EVENT, onChange);
    };
  }, []);

  const toggle = useCallback((key: keyof CardFields) => {
    setFields((current) => {
      const next = { ...current, [key]: !current[key] };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event(EVENT));
      } catch {
        // Preferences still apply for this page view.
      }
      return next;
    });
  }, []);

  return { fields, toggle };
}
