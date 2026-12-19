import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import type { Plugin } from "vite";

/** Shell only. IndexedDB, arbitrary URLs and API responses never enter CacheStorage. */
export function offlineShell(): Plugin {
  return {
    name: "rndm-offline-shell",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const files = Object.values(bundle)
        .filter(
          (file) =>
            file.fileName === "index.html" ||
            (file.fileName.startsWith("assets/") &&
              !file.fileName.endsWith(".map")),
        )
        .sort((a, b) => a.fileName.localeCompare(b.fileName));
      const hash = createHash("sha256");
      // A lifecycle-code change must not reuse the active worker's cache identity.
      hash.update(offlineShell.toString());
      let jsGzip = 0;
      let cssGzip = 0;
      let essentialBytes = 0;
      for (const file of files) {
        const bytes = Buffer.from(
          file.type === "chunk" ? file.code : file.source,
        );
        essentialBytes += bytes.length;
        hash.update(file.fileName).update(bytes);
        if (
          /\.(?:js|html|css)$/.test(file.fileName) &&
          /(?:https?:)?\/\/[^\s"'<>]+/.test(bytes.toString())
        ) {
          // Documentation URLs and SVG namespaces are not runtime dependencies.
          if (
            (file.fileName.endsWith("js") &&
              /(?:\bimport\s*\(\s*|\bfrom\s*|\bimport\s*|\bfetch\s*\(\s*|\bnew\s+(?:Worker|SharedWorker|URL)\s*\(\s*)["'`](?:https?:)?\/\//i.test(
                bytes.toString(),
              )) ||
            (file.fileName.endsWith("html") &&
              /(?:src|href)=["'](?:https?:)?\/\//i.test(bytes.toString())) ||
            (file.fileName.endsWith("css") &&
              /(?:url\(|@import\s+)[\s"']*(?:https?:)?\/\//i.test(
                bytes.toString(),
              ))
          )
            this.error("Remote runtime assets are forbidden");
        }
        if (file.fileName.endsWith(".js")) jsGzip += gzipSync(bytes).length;
        if (file.fileName.endsWith(".css")) cssGzip += gzipSync(bytes).length;
      }
      if (!files.some((file) => file.fileName === "index.html"))
        this.error("Offline shell requires index.html");
      if (
        jsGzip > 150 * 1024 ||
        cssGzip > 30 * 1024 ||
        essentialBytes > 2 * 1024 * 1024
      )
        this.error(
          `Offline budget exceeded: ${JSON.stringify({ jsGzip, cssGzip, essentialBytes })}`,
        );
      const version = hash.digest("hex").slice(0, 24);
      const urls = files.map((file) => `/${file.fileName}`);
      const source = `"use strict";
const CACHE = ${JSON.stringify(`rndm-shell-${version}`)};
const URLS = ${JSON.stringify(urls)};
const ALLOWED = new Set(URLS);
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const existed = (await caches.keys()).includes(CACHE);
    try {
      const responses = await Promise.all(URLS.map(async path => {
        const response = await fetch(new Request(path, {cache:"reload", credentials:"same-origin"}));
        if (!response.ok || response.type === "opaque" || response.redirected) throw new Error("Shell download failed: " + path);
        const mime = response.headers.get("content-type") || "";
        if ((path.endsWith(".js") && !/(?:java|ecma)script/i.test(mime)) || (path.endsWith(".css") && !mime.includes("text/css")) || (path.endsWith(".html") && !mime.includes("text/html"))) throw new Error("Invalid shell content: " + path);
        return [path, response];
      }));
      const cache = await caches.open(CACHE);
      await Promise.all(responses.map(([path,response]) => cache.put(path,response)));
    } catch (error) { if (!existed) await caches.delete(CACHE); throw error; }
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("rndm-shell-") && key !== CACHE).map(key => caches.delete(key)))));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.search) return;
  const navigation = request.mode === "navigate" && (url.pathname === "/" || url.pathname === "/gallery");
  if (!navigation && !ALLOWED.has(url.pathname)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const response = await cache.match(navigation ? "/index.html" : url.pathname);
    return response || fetch(request);
  }));
});
`;
      this.emitFile({ type: "asset", fileName: "sw.js", source });
      this.emitFile({
        type: "asset",
        fileName: "offline-budget.json",
        source: JSON.stringify(
          { version, jsGzip, cssGzip, essentialBytes, files: urls },
          null,
          2,
        ),
      });
    },
  };
}
