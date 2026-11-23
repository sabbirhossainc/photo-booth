import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const DEFAULT_SITE_URL = "https://photobooth-hub.netlify.app";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = (process.env.VITE_SITE_URL || env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // index.html and robots.txt carry the site address in their default tags
        name: "site-url",
        transformIndexHtml: (html) => html.replaceAll("__SITE_URL__", siteUrl),
      },
    ],
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.js"],
      globals: false,
      css: false,
      include: ["src/**/*.test.{js,jsx}"],
    },
  };
});
