import { describe, expect, it } from "vitest";
import { fromLocation, getReturnPath } from "./returnTo";

const at = (from) => ({ state: { from } });

describe("getReturnPath", () => {
  it("returns the remembered page with its query and hash", () => {
    expect(getReturnPath(at({ pathname: "/post/abc", search: "?x=1", hash: "#c2" }))).toBe("/post/abc?x=1#c2");
  });
  it("goes to the feed when nothing was remembered", () => {
    expect(getReturnPath({})).toBe("/");
    expect(getReturnPath({ state: null })).toBe("/");
  });
  it("refuses anything that is not an in-app path", () => {
    expect(getReturnPath(at({ pathname: "https://evil.example/x" }))).toBe("/");
    expect(getReturnPath(at({ pathname: "//evil.example/x" }))).toBe("/");
    expect(getReturnPath(at({ pathname: "javascript:alert(1)" }))).toBe("/");
    expect(getReturnPath(at({ pathname: 42 }))).toBe("/");
  });
  it("does not bounce back to an auth page", () => {
    expect(getReturnPath(at({ pathname: "/login" }))).toBe("/");
    expect(getReturnPath(at({ pathname: "/register" }))).toBe("/");
    expect(getReturnPath(at({ pathname: "/reset-password" }))).toBe("/");
  });
  it("round-trips with fromLocation", () => {
    const location = { pathname: "/profile/u1", search: "", hash: "" };
    expect(getReturnPath({ state: fromLocation(location) })).toBe("/profile/u1");
  });
});
