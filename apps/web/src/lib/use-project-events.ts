"use client";

import { useEffect, useRef } from "react";

export function useProjectEvents(projectId: string, onEvent: () => void): void {
  const callback = useRef(onEvent);

  useEffect(() => {
    callback.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const source = new EventSource("/api/events");

    function handleEvent(event: MessageEvent) {
      try {
        const payload = JSON.parse(event.data) as { projectId?: string };
        if (payload.projectId === projectId) {
          callback.current();
        }
      } catch {
        // Ignore malformed events.
      }
    }

    source.addEventListener("project", handleEvent as EventListener);
    return () => {
      source.removeEventListener("project", handleEvent as EventListener);
      source.close();
    };
  }, [projectId]);
}
