const scope = self.registration.scope;
const cachePrefix = `heckmeck-pwa:${scope}:`;
const cacheName = `${cachePrefix}6`;
const appUrl = new URL("heckmeck.html", scope).href;
const rulebookUrl = new URL("Heckmeck_Persian.pdf", scope).href;
const pageUrls = new Set(["", "index.html", "heckmeck", "heckmeck.html"].map(path => new URL(path, scope).href));
const shell = new Set([
  "heckmeck.css",
  "heckmeck-motion.css",
  "heckmeck-tutorial.css",
  "heckmeck-tutorial.js",
  "heckmeck-theme.css",
  "heckmeck-theme.js",
  "heckmeck.js",
  "pwa.js",
  "manifest.webmanifest",
  "chickens-cinematic.jpg",
  "worm-mascot.png",
  "favicon.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png"
].map(path => new URL(path, scope).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const page = await fetch(appUrl, {cache: "reload"});
    if (!page.ok || !pageUrls.has(page.url)) throw new Error("The game page could not be saved for offline play.");

    // A static host may redirect .html to its extensionless address.
    let offlinePage = page;
    if (page.redirected) {
      const headers = new Headers(page.headers);
      headers.delete("Content-Length");
      headers.delete("Content-Encoding");
      offlinePage = new Response(page.body, {headers});
    }
    await cache.addAll(Array.from(shell, url => new Request(url, {cache: "reload", redirect: "error"})));
    await cache.put(appUrl, offlinePage);
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function loadResource(request, key) {
  let response;
  try {
    response = await fetch(request);
  } catch {
    return await caches.match(key, {cacheName}) ?? Response.error();
  }

  if (response.status === 200 && !response.redirected && !new URL(request.url).search) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(key, response.clone());
    } catch {
      // Storage failures should not prevent a working network response.
    }
  }
  return response;
}

self.addEventListener("fetch", event => {
  const {request} = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const resource = `${url.origin}${url.pathname}`;
  if (shell.has(resource) || resource === rulebookUrl) {
    event.respondWith(loadResource(request, resource));
  } else if (pageUrls.has(resource) && (request.mode === "navigate" || resource === appUrl)) {
    event.respondWith(loadResource(request, appUrl));
  }
});
