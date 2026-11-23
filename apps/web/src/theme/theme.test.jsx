import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { THEME_KEY, applyTheme, readPreference, resolveTheme, writePreference } from "./theme";
import ThemeProvider from "./ThemeProvider";
import { useTheme } from "../hooks/useTheme";

describe("resolveTheme", () => {
  it("follows the system when the preference is system", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
  it("lets an explicit choice override the system", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("stored preference", () => {
  it("defaults to system and ignores junk", () => {
    expect(readPreference()).toBe("system");
    localStorage.setItem(THEME_KEY, "purple");
    expect(readPreference()).toBe("system");
  });
  it("round-trips light and dark, and system clears the key", () => {
    writePreference("dark");
    expect(readPreference()).toBe("dark");
    writePreference("system");
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
  });
  it("survives blocked storage", () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error("blocked");
    };
    try {
      expect(readPreference()).toBe("system");
    } finally {
      Storage.prototype.getItem = original;
    }
  });
});

describe("applyTheme", () => {
  it("toggles the dark class and color-scheme", () => {
    applyTheme("dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    applyTheme("light");
    expect(document.documentElement).not.toHaveClass("dark");
  });
});

const Probe = () => {
  const { preference, resolved, setPreference } = useTheme();
  return (
    <div>
      <span data-testid="state">{`${preference}/${resolved}`}</span>
      <button onClick={() => setPreference("light")}>light</button>
    </div>
  );
};

describe("ThemeProvider", () => {
  it("applies the system theme at first and an override immediately and persistently", () => {
    window.matchMedia = (query) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("state")).toHaveTextContent("system/dark");
    expect(document.documentElement).toHaveClass("dark");

    act(() => screen.getByText("light").click());
    expect(screen.getByTestId("state")).toHaveTextContent("light/light");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
  });
});
