import { POST_DETAILS_ROUTE } from "../consts";

/** Full address of a post, including the site origin, so it works when pasted anywhere. */
export const postUrl = (postId, origin = window.location.origin) => `${origin}${POST_DETAILS_ROUTE}/${postId}`;

/**
 * Share a post: the device's share sheet when there is one, otherwise copy the
 * link. Returns "shared", "copied", "cancelled" or "failed" so the caller can
 * decide what to tell the user (only "copied" and "failed" need a message).
 */
export const sharePost = async ({ postId, title = "Photo Booth", text = "" }) => {
  const url = postUrl(postId);

  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") return "cancelled"; // the user closed the sheet
      // fall through to copying
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
};
