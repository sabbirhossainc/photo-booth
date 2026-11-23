// Link previews for crawlers.
//
// Facebook, X, Slack, WhatsApp, Discord and search engines read a page's tags
// without running JavaScript, but this site is a single-page app: every URL
// returns the same index.html. For post and profile links this module fetches
// the real post or profile from the API and writes that page's own title,
// description and image into index.html before it is sent to the crawler.
//
// Safety rules:
//  - ordinary browsers are never touched (they get the normal page, untouched);
//  - any problem (API asleep, slow, post deleted) falls back to the normal page;
//  - every value that goes into the HTML is escaped.

import { postMeta, profileMeta, renderMetaHtml } from "../../../apps/web/src/seo/seoCore.js";

export const DEFAULT_API_BASE = "https://photobooth-api-bts9.onrender.com/api";
export const API_TIMEOUT_MS = 4000;

const CRAWLERS =
  /facebookexternalhit|facebot|twitterbot|slackbot|slack-imgproxy|linkedinbot|whatsapp|telegrambot|discordbot|pinterest|redditbot|skypeuripreview|embedly|googlebot|bingbot|applebot|duckduckbot|yandexbot|baiduspider|mastodon|bluesky|iframely/i;

/** Whether this User-Agent is a link-preview or search crawler. */
export const isCrawler = (userAgent) => CRAWLERS.test(userAgent ?? "");

const ROUTE = /^\/(post|post-details|profile)\/([a-f0-9]{24})\/?$/;

/** What a path asks for: { kind: "post" | "profile", id }, or null for any other path. */
export const parsePath = (pathname) => {
  const match = ROUTE.exec(pathname);
  if (!match) return null;
  return { kind: match[1] === "profile" ? "profile" : "post", id: match[2] };
};

const START = "<!--seo:start-->";
const END = "<!--seo:end-->";

/** Replace the default tags between the seo markers; returns the page unchanged if the markers are missing. */
export const injectMeta = (html, metaHtml) => {
  const start = html.indexOf(START);
  const end = html.indexOf(END);
  if (start === -1 || end === -1 || end < start) return html;
  return `${html.slice(0, start + START.length)}\n    ${metaHtml}\n    ${html.slice(end)}`;
};

const fetchJson = async (fetchImpl, url, timeoutMs) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, { signal: controller.signal, headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`API answered ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

/**
 * @param {Request} request
 * @param {{ next: () => Promise<Response> }} context
 * @param {{ apiBase?: string, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<Response>}
 */
export const handleLinkPreview = async (request, context, { apiBase = DEFAULT_API_BASE, fetchImpl = fetch, timeoutMs = API_TIMEOUT_MS } = {}) => {
  if (!isCrawler(request.headers.get("user-agent"))) return context.next();

  const url = new URL(request.url);
  const target = parsePath(url.pathname);
  if (!target) return context.next();

  let metaHtml;
  try {
    const siteUrl = url.origin;
    if (target.kind === "profile") {
      const data = await fetchJson(fetchImpl, `${apiBase}/posts/user/${target.id}`, timeoutMs);
      metaHtml = renderMetaHtml(profileMeta({ siteUrl, user: data.user, postsCount: data.postsCount }));
    } else {
      const post = await fetchJson(fetchImpl, `${apiBase}/posts/${target.id}`, timeoutMs);
      metaHtml = renderMetaHtml(postMeta({ siteUrl, post }));
    }
  } catch {
    return context.next(); // default tags are better than an error
  }

  const response = await context.next();
  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=300"); // crawlers re-fetch rarely; keep the API quiet
  return new Response(injectMeta(html, metaHtml), { status: 200, headers });
};
