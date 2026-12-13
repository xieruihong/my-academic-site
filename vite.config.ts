import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import content from "./content/site-content.json";

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export default defineConfig({
  base: "/my-academic-site/",
  plugins: [react(), {
    name: "site-content-metadata",
    transformIndexHtml(html) {
      const values: Record<string, string> = {
        __SITE_TITLE__: content.metadata.title,
        __SITE_DESCRIPTION__: content.metadata.description,
        __SITE_SHARE_TITLE__: content.metadata.shareTitle,
        __SITE_SHARE_DESCRIPTION__: content.metadata.shareDescription,
      };
      return Object.entries(values).reduce((result, [token, value]) => result.replaceAll(token, escapeHtml(value)), html);
    },
  }],
  server: {
    host: "127.0.0.1",
    // Native file events can miss edits made outside the local preview process.
    watch: { usePolling: true, interval: 700, ignored: ["**/dist/**"] },
  },
  preview: { host: "127.0.0.1" },
});
