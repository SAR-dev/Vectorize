"use client";

import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";
import { Suspense, useCallback, useEffect, useRef } from "react";

function RouteProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locationRef = useRef(`${pathname}?${searchParams.toString()}`);
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const done = useCallback(() => {
    if (fallbackRef.current) {
      clearTimeout(fallbackRef.current);
      fallbackRef.current = null;
    }
    NProgress.done();
  }, []);

  const start = useCallback(() => {
    if (fallbackRef.current) {
      clearTimeout(fallbackRef.current);
    }
    NProgress.start();
    fallbackRef.current = setTimeout(done, 10_000);
  }, [done]);

  useEffect(() => {
    NProgress.configure({ showSpinner: false, minimum: 0.1, trickleSpeed: 200 });
  }, []);

  useEffect(() => {
    const current = `${pathname}?${searchParams.toString()}`;
    if (locationRef.current !== current) {
      locationRef.current = current;
      done();
    }
  }, [pathname, searchParams, done]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) {
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return;
      }
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        return;
      }
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      start();
    }

    function onSubmit(event: SubmitEvent) {
      const form = event.target as HTMLFormElement | null;
      if (!form || form.target === "_blank" || form.method.toLowerCase() === "get") {
        return;
      }
      start();
    }

    function onPopState() {
      start();
    }

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, [start]);

  return null;
}

export function RouteProgress() {
  return (
    <Suspense fallback={null}>
      <RouteProgressInner />
    </Suspense>
  );
}
