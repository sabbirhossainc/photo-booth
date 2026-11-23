import { describe, expect, it } from "vitest";
import { mediaRatio } from "./mediaRatio";

describe("mediaRatio", () => {
  it("keeps a square as it is", () => {
    expect(mediaRatio({ width: 1000, height: 1000 })).toBe(1);
  });
  it("caps a tall photo at 1.25 times the width without distorting the shape rules", () => {
    expect(mediaRatio({ width: 1000, height: 3000 })).toBe(0.8);
    expect(1 / mediaRatio({ width: 1000, height: 3000 })).toBeCloseTo(1.25);
    expect(mediaRatio({ width: 800, height: 1000 })).toBe(0.8);
  });
  it("keeps a landscape photo's own shape up to a limit", () => {
    expect(mediaRatio({ width: 1600, height: 1000 })).toBe(1.6);
    expect(mediaRatio({ width: 5000, height: 1000 })).toBe(1.91);
  });
  it("uses a 4:5 box for older posts with no stored size", () => {
    expect(mediaRatio({})).toBe(0.8);
    expect(mediaRatio(undefined)).toBe(0.8);
    expect(mediaRatio({ width: 0, height: 100 })).toBe(0.8);
  });
});
