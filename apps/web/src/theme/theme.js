// Theme preference: "system" (default), "light" or "dark". The choice is kept
// on this device. The same logic runs in the inline script in index.html so
// the right theme is applied before the first paint.

export const THEME_KEY = "pb:theme";
export const THEMES = ["system", "light", "dark"];

/** Which theme actually applies, given the preference and the OS setting. */
export const resolveTheme = (preference, systemPrefersDark) => {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
};

/** Stored preference, or "system" when none (or storage is unavailable). */
export const readPreference = () => {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return THEMES.includes(value) ? value : "system";
  } catch {
    return "system";
  }
};

export const writePreference = (preference) => {
  try {
    if (preference === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, preference);
  } catch {
    // Storage can be blocked (private mode); the choice just won't persist.
  }
};

/** Apply a resolved theme to the page. */
export const applyTheme = (resolved) => {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#101010" : "#ffffff");
};
