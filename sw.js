// Verioax shell service worker.
//
// What it caches: only this wrapper's own static files (the pages, script, styles, manifest and icons), so the window opens
// with a loading or "you're offline" screen even without a connection.
// What it never touches: the Verioax app in the frame (another origin) - sign-in, sessions, scans, messages, links, files,
// results and account data never pass through this worker and are never cached by it.
//
// Updates: every page start checks for a new sw.js (registered with updateViaCache: "none"); a new version installs, takes over
// at once (skipWaiting + clients.claim) and removes the old cache. Pages are served network-first, so a fresh copy is used
// whenever the network is available.
const VERSION = "2026-12-02";
const CACHE = `verioax-shell-${VERSION}`;
const SHELL = ["./", "index.html", "app.js", "styles.css", "offline.html", "privacy.html", "manifest.json", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL.map((path) => new Request(path, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("verioax-shell-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;          // the Verioax app and anything else from another origin: untouched
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === "navigate") return (await caches.match("offline.html")) || Response.error();
        return Response.error();
      })
  );
});
