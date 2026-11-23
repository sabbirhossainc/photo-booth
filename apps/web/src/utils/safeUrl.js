/**
 * A user-supplied website as a link that is safe to open: http(s) only. A bare
 * "example.com" becomes https://example.com; anything else (javascript:, data:,
 * mailto:, garbage) is refused so it never becomes a clickable link.
 * @param {unknown} value
 * @returns {{href: string, label: string} | null}
 */
export const safeUrl = (value) => {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || /\s/.test(text)) return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return { href: url.href, label: url.host + (url.pathname === "/" ? "" : url.pathname) };
  } catch {
    return null;
  }
};
