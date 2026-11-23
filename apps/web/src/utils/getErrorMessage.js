/**
 * Turn an axios (or other) error into one short message for a person.
 * The server's own message wins when it sent one, because it is already
 * written for users ("Invalid credentials", "Comment text is required").
 *
 * @param {unknown} error
 * @param {string} [fallback] - Used when nothing more specific applies
 * @returns {string}
 */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  const response = error?.response;

  if (!response) {
    // No response at all: offline, DNS, CORS, or a timeout
    if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
      return "The server took too long to respond. Please try again.";
    }
    if (error?.request || error?.code === "ERR_NETWORK") {
      return "Can't reach the server. Check your connection and try again.";
    }
    return fallback;
  }

  const { status, data } = response;
  const serverMessage = typeof data?.message === "string" ? data.message.trim() : "";

  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status === 413) return "That is too large to send.";
  if (status >= 500) return "The server had a problem. Please try again in a moment.";
  if (status === 401) return serverMessage || "Please log in to continue.";
  if (status === 403) return serverMessage || "You can't do that.";
  if (status === 404) return serverMessage || "That could not be found. It may have been removed.";
  return serverMessage || fallback;
};
