// /sitemap.xml: the public static pages plus the latest posts and their authors.
// If the API is asleep or slow the sitemap still answers, with the static pages only.

import { DEFAULT_API_BASE } from "./linkPreview.js";
import { escapeHtml } from "../../../apps/web/src/seo/seoCore.js";

const STATIC_PAGES = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/login", priority: "0.3", changefreq: "yearly" },
  { path: "/register", priority: "0.4", changefreq: "yearly" },
];

export const MAX_POSTS = 200;
const PAGE_SIZE = 50;

const entry = (loc, { lastmod, changefreq, priority } = {}) =>
  [
    "  <url>",
    `    <loc>${escapeHtml(loc)}</loc>`,
    lastmod ? `    <lastmod>${new Date(lastmod).toISOString()}</lastmod>` : "",
    changefreq ? `    <changefreq>${changefreq}</changefreq>` : "",
    priority ? `    <priority>${priority}</priority>` : "",
    "  </url>",
  ]
    .filter(Boolean)
    .join("\n");

/** Valid sitemap XML for the static pages, posts and the people who wrote them. */
export const buildSitemap = ({ siteUrl, posts = [] }) => {
  const authors = new Map();
  for (const post of posts) {
    if (post.user?._id && !authors.has(post.user._id)) authors.set(post.user._id, post.createdAt);
  }

  const entries = [
    ...STATIC_PAGES.map((page) => entry(`${siteUrl}${page.path}`, page)),
    ...posts.map((post) => entry(`${siteUrl}/post/${post._id}`, { lastmod: post.updatedAt ?? post.createdAt, priority: "0.7" })),
    ...[...authors].map(([id, lastmod]) => entry(`${siteUrl}/profile/${id}`, { lastmod, changefreq: "weekly", priority: "0.5" })),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
};

/** Newest posts, a page at a time, using the same cursor the feed uses. */
const fetchLatestPosts = async (fetchImpl, apiBase, signal) => {
  const posts = [];
  let before = null;
  while (posts.length < MAX_POSTS) {
    const query = `limit=${PAGE_SIZE}${before ? `&before=${encodeURIComponent(before)}` : ""}`;
    const response = await fetchImpl(`${apiBase}/posts?${query}`, { signal, headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`API answered ${response.status}`);
    const page = await response.json();
    posts.push(...page);
    if (page.length < PAGE_SIZE) break;
    const last = page[page.length - 1];
    before = `${last.createdAt}_${last._id}`;
  }
  return posts.slice(0, MAX_POSTS);
};

export const handleSitemap = async (request, { apiBase = DEFAULT_API_BASE, fetchImpl = fetch, timeoutMs = 5000 } = {}) => {
  const siteUrl = new URL(request.url).origin;

  let posts = [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    posts = await fetchLatestPosts(fetchImpl, apiBase, controller.signal);
  } catch {
    posts = []; // static pages only
  } finally {
    clearTimeout(timer);
  }

  return new Response(buildSitemap({ siteUrl, posts }), {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      // A sitemap built without posts (API asleep) is cached for less time than a complete one
      "cache-control": posts.length > 0 ? "public, max-age=3600" : "public, max-age=300",
    },
  });
};
