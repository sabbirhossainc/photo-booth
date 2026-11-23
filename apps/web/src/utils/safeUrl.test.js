import { describe, expect, it } from "vitest";
import { safeUrl } from "./safeUrl";

describe("safeUrl", () => {
  it("accepts http and https links", () => {
    expect(safeUrl("https://example.com/me")).toEqual({ href: "https://example.com/me", label: "example.com/me" });
    expect(safeUrl("http://example.com")).toMatchObject({ href: "http://example.com/", label: "example.com" });
  });
  it("adds https to a bare domain", () => {
    expect(safeUrl("example.com")).toMatchObject({ href: "https://example.com/" });
  });
  it("refuses other schemes and junk", () => {
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "mailto:a@b.co", "ftp://example.com", "not a url", "localhost", "", "   ", null, undefined, 42]) {
      expect(safeUrl(bad)).toBeNull();
    }
  });
});
