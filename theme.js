(() => {
  "use strict";

  const storageKey = "pulserver-theme";
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = null;
  let button = null;

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === "light" || saved === "dark") preference = saved;
  } catch {
    // The control also works when the browser disables local storage.
  }

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    const icon = document.getElementById("site-icon");
    if (icon) icon.href = theme === "dark" ? "icon-dark.svg" : "icon.svg";
    const color = document.querySelector('meta[name="theme-color"]');
    if (color) color.content = theme === "dark" ? "#161b22" : "#ffffff";
    if (button) {
      button.textContent = theme === "dark" ? "Light mode" : "Dark mode";
      button.title = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
      button.setAttribute("aria-pressed", String(theme === "dark"));
    }
  }

  function initializeControl() {
    button = document.getElementById("theme-toggle");
    if (!button) return;
    apply(document.documentElement.dataset.theme);
    button.hidden = false;
    button.addEventListener("click", () => {
      preference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      apply(preference);
      try {
        window.localStorage.setItem(storageKey, preference);
      } catch {
        // The selected theme remains active for the current page.
      }
    });
  }

  apply(preference || (system.matches ? "dark" : "light"));
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeControl, { once: true });
  } else {
    initializeControl();
  }

  system.addEventListener("change", () => {
    if (!preference) apply(system.matches ? "dark" : "light");
  });
})();
