import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "manifest-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/** Only in the build: the dev server needs inline scripts for hot reload. */
const contentSecurityPolicy = (): Plugin => ({
  name: "deadink-csp",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" },
  ],
});

/** Not needed offline: host settings and licence texts. */
const LEFT_OUT = /^_|LICENSE|\.map$/;

/** Writes sw.js with the full list of files, so the app works offline after one visit. */
const offline = (): Plugin => ({
  name: "deadink-offline",
  apply: "build",
  generateBundle(_, bundle) {
    const publicFiles = readdirSync("public", { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && !LEFT_OUT.test(file.name))
      .map((file) => `${file.parentPath}/${file.name}`.replaceAll("\\", "/").replace(/^public/, ""));
    const built = Object.keys(bundle).filter((file) => file !== "index.html" && !LEFT_OUT.test(file)).map((file) => `/${file}`);
    const files = ["/", ...built, ...publicFiles].sort();
    const version = createHash("sha256").update(files.join() + Date.now()).digest("hex").slice(0, 12);
    this.emitFile({ type: "asset", fileName: "sw.js", source: serviceWorker(version, files) });
  },
});

const serviceWorker = (version: string, files: string[]) => `
const CACHE = "deadink-${version}";
const FILES = ${JSON.stringify(files)};

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("deadink-") && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// Pages come from the network when there is one, everything else from the cache.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/")));
  } else {
    event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)));
  }
});
`;

export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy(), offline()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  worker: { format: "es" },
});
