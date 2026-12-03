/* Shared light/dark toggle for Vectorize mockups.
 * The initial theme is applied by an inline script in <head> (localStorage,
 * falling back to prefers-color-scheme); this script wires up the buttons.
 */
(function () {
  var root = document.documentElement;

  function apply(theme) {
    if (theme === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    try { localStorage.setItem("vectorize-mockup-theme", theme); } catch (e) { /* private mode */ }
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var label = btn.querySelector("[data-toggle-label]");
      if (label) label.textContent = theme === "dark" ? "Light" : "Dark";
      btn.setAttribute("aria-pressed", String(theme === "dark"));
    });
  }

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var isDark = root.getAttribute("data-theme") === "dark";
      apply(isDark ? "light" : "dark");
    });
  });
})();
