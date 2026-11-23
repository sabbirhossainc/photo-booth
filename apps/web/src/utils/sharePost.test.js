import { afterEach, describe, expect, it, vi } from "vitest";
import { postUrl, sharePost } from "./sharePost";

const original = { share: navigator.share, clipboard: navigator.clipboard };

const setNavigator = ({ share, clipboard }) => {
  Object.defineProperty(navigator, "share", { value: share, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
};

afterEach(() => setNavigator(original));

describe("postUrl", () => {
  it("includes the site origin", () => {
    expect(postUrl("abc", "https://photobooth-hub.netlify.app")).toBe("https://photobooth-hub.netlify.app/post/abc");
  });
});

describe("sharePost", () => {
  it("opens the share sheet with the full URL when the device has one", async () => {
    const share = vi.fn().mockResolvedValue();
    setNavigator({ share, clipboard: undefined });
    expect(await sharePost({ postId: "abc" })).toBe("shared");
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: `${window.location.origin}/post/abc` }));
  });

  it("does not copy or complain when the user closes the share sheet", async () => {
    const writeText = vi.fn();
    setNavigator({ share: vi.fn().mockRejectedValue(Object.assign(new Error("x"), { name: "AbortError" })), clipboard: { writeText } });
    expect(await sharePost({ postId: "abc" })).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies the full URL when there is no share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue();
    setNavigator({ share: undefined, clipboard: { writeText } });
    expect(await sharePost({ postId: "abc" })).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/post/abc`);
  });

  it("falls back to copying if sharing fails for another reason", async () => {
    const writeText = vi.fn().mockResolvedValue();
    setNavigator({ share: vi.fn().mockRejectedValue(new Error("nope")), clipboard: { writeText } });
    expect(await sharePost({ postId: "abc" })).toBe("copied");
  });

  it("reports failure when nothing works", async () => {
    setNavigator({ share: undefined, clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    expect(await sharePost({ postId: "abc" })).toBe("failed");
    setNavigator({ share: undefined, clipboard: undefined });
    expect(await sharePost({ postId: "abc" })).toBe("failed");
  });
});
