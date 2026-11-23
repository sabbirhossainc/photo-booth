// The public address of the site, used for canonical URLs, social cards and structured data.
// Set VITE_SITE_URL when the site moves to another address; the default is the current one.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://photobooth-hub.netlify.app").replace(/\/+$/, "");
