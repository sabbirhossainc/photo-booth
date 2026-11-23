// Netlify edge function: /sitemap.xml. The logic is in lib/sitemap.js, where it can be tested.
import { DEFAULT_API_BASE } from "./lib/linkPreview.js";
import { handleSitemap } from "./lib/sitemap.js";

export default (request) =>
  handleSitemap(request, { apiBase: globalThis.Netlify?.env?.get?.("API_BASE_URL") || DEFAULT_API_BASE });

export const config = { path: "/sitemap.xml" };
