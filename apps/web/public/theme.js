(() => {
  try {
    const key = "vectorize-theme";
    const stored = localStorage.getItem(key);
    const pref = stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
    const dark =
      pref === "dark" ||
      (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const root = document.documentElement;
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.themePreference = pref;
    root.style.colorScheme = dark ? "dark" : "light";
  } catch {
    // Storage can be unavailable; the default light theme still applies.
  }
})();
