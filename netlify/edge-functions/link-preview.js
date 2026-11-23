// Netlify edge function: link previews for post and profile URLs. The logic and
// its safety rules are in lib/linkPreview.js, where it can be tested.
import { DEFAULT_API_BASE, handleLinkPreview } from "./lib/linkPreview.js";

export default (request, context) =>
  handleLinkPreview(request, context, {
    // Edge functions cannot read build-time variables from netlify.toml, so the API address is a site
    // environment variable (API_BASE_URL), with the production address as the fallback.
    apiBase: globalThis.Netlify?.env?.get?.("API_BASE_URL") || DEFAULT_API_BASE,
  });

// Only these paths run the function; everything else is served without it.
export const config = { path: ["/post/*", "/post-details/*", "/profile/*"] };
