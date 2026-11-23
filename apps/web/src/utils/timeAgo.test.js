import { describe, expect, it } from "vitest";
import { timeAgo } from "./timeAgo";

const now = new Date("2026-06-15T12:00:00Z");
const ago = (seconds) => new Date(now.getTime() - seconds * 1000);

describe("timeAgo", () => {
  it("says now for the first moments", () => {
    expect(timeAgo(ago(0), now)).toBe("now");
    expect(timeAgo(ago(30), now)).toBe("now");
  });
  it("uses minutes, hours, days and weeks", () => {
    expect(timeAgo(ago(90), now)).toBe("2m");
    expect(timeAgo(ago(59 * 60), now)).toBe("59m");
    expect(timeAgo(ago(3 * 3600 + 5), now)).toBe("3h");
    expect(timeAgo(ago(2 * 86400), now)).toBe("2d");
    expect(timeAgo(ago(3 * 604800), now)).toBe("3w");
  });
  it("switches to a date after a month, adding the year for earlier years", () => {
    expect(timeAgo("2026-03-03T10:00:00Z", now)).toBe("Mar 3");
    expect(timeAgo("2024-03-03T10:00:00Z", now)).toBe("Mar 3, 2024");
  });
  it("never shows a negative time for a clock that is slightly ahead", () => {
    expect(timeAgo(new Date(now.getTime() + 5000), now)).toBe("now");
  });
  it("returns an empty string for junk", () => {
    expect(timeAgo("nope")).toBe("");
    expect(timeAgo(undefined)).toBe("");
  });
});
