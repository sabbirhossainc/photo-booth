import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// jsdom has no matchMedia, IntersectionObserver or ResizeObserver; give tests quiet stand-ins.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}

class QuietObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.IntersectionObserver ??= QuietObserver;
window.ResizeObserver ??= QuietObserver;
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.className = "";
  vi.restoreAllMocks();
});
