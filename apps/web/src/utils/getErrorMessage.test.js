import { describe, expect, it } from "vitest";
import { getErrorMessage } from "./getErrorMessage";

const http = (status, message) => ({ response: { status, data: message ? { message } : {} } });

describe("getErrorMessage", () => {
  it("explains a network failure", () => {
    expect(getErrorMessage({ request: {}, code: "ERR_NETWORK" })).toMatch(/can't reach the server/i);
  });
  it("explains a timeout", () => {
    expect(getErrorMessage({ code: "ECONNABORTED" })).toMatch(/too long/i);
  });
  it("uses the server's message for a 400", () => {
    expect(getErrorMessage(http(400, "Comment text is required"))).toBe("Comment text is required");
  });
  it("falls back when a 400 has no message", () => {
    expect(getErrorMessage(http(400), "Could not save")).toBe("Could not save");
  });
  it("keeps 403 and 404 messages from the server, with a default", () => {
    expect(getErrorMessage(http(403, "Not authorized to delete this post"))).toBe("Not authorized to delete this post");
    expect(getErrorMessage(http(403))).toBe("You can't do that.");
    expect(getErrorMessage(http(404))).toMatch(/could not be found/i);
  });
  it("is friendly for 429", () => {
    expect(getErrorMessage(http(429, "Too many requests, please try again later."))).toMatch(/too many requests/i);
  });
  it("never shows server internals for 5xx", () => {
    expect(getErrorMessage(http(500, "E11000 duplicate key collection: x"))).toMatch(/server had a problem/i);
    expect(getErrorMessage(http(503))).toMatch(/server had a problem/i);
  });
  it("handles unknown values", () => {
    expect(getErrorMessage(undefined)).toMatch(/something went wrong/i);
    expect(getErrorMessage("nope", "custom")).toBe("custom");
  });
});
