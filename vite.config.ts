import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

/** The start page is a file of its own. Name it in the HTML, so phones fetch it beside the main file instead of after it. */
const preloadStartPage = (): Plugin => ({
  name: "preload-start-page",
  transformIndexHtml: {
    order: "post",
    handler(_html, { bundle }) {
      const page = Object.values(bundle ?? {}).find((c) => c.type === "chunk" && c.facadeModuleId?.endsWith("/src/pages/Index.tsx"));
      if (!page || page.type !== "chunk") return [];
      const entry = Object.values(bundle ?? {}).find((c) => c.type === "chunk" && c.isEntry)?.fileName;
      return [page.fileName, ...page.imports.filter((f) => f !== entry)].map((f) => ({ tag: "link", attrs: { rel: "modulepreload", crossorigin: true, href: `/${f}` }, injectTo: "head" as const }));
    },
  },
});

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), preloadStartPage()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
