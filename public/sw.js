/*
 * 法脉 刑法学 Service Worker
 * - 页面导航（HTML）：联网优先（附短超时兜底），上线新版本后刷新即见最新版，断网或弱网时自动回退本地缓存；
 * - /_next/static/：文件名带内容哈希，缓存优先；
 * - 字体分片（jsDelivr / Google Fonts）：持久缓存优先，二次访问零延迟；
 * - /api/、登录与后台：一律走网络、不缓存。
 * 改动这个文件时把 VERSION 加一，旧缓存会在新版本激活时清掉。
 */
const VERSION = "v137";
const PAGES = `fm-pages-${VERSION}`;
const STATIC = `fm-static-${VERSION}`;
const ASSETS = `fm-assets-${VERSION}`;
const FONTS = `fm-fonts-v1`;
const KEEP = [PAGES, STATIC, ASSETS, FONTS];
const OFFLINE = "/offline.html";
const NETWORK_ONLY = [/^\/api\//, /^\/admin\//, /^\/login\//, /^\/review\//, /^\/account\//, /^\/library\//];
const LIMIT = { [PAGES]: 250, [STATIC]: 600, [ASSETS]: 300, [FONTS]: 500 };

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const assets = await caches.open(ASSETS);
      await assets.addAll([OFFLINE, "/icons/icon-192.png", "/manifest.webmanifest"]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      let upgraded = false;
      for (const key of await caches.keys()) {
        if (key.startsWith("fm-") && !KEEP.includes(key)) {
          await caches.delete(key);
          upgraded = true;
        }
      }
      await self.clients.claim();
      if (upgraded) {
        const list = await self.clients.matchAll({ type: "window" });
        for (const client of list) client.postMessage({ type: "SW_UPDATED", version: VERSION });
      }
    })(),
  );
});

async function trim(name) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - LIMIT[name]; i++) await cache.delete(keys[i]);
}

function cacheable(res) {
  return res && res.ok && res.type === "basic" && !res.redirected;
}

/** 页面导航：联网优先（绕过浏览器旧盘缓存，超时回退 SW 缓存），保证每次发版后立即看到最新版本 */
async function networkFirstPage(request) {
  const cache = await caches.open(PAGES);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(request, { cache: "no-store", signal: ctrl.signal });
    clearTimeout(timer);
    if (cacheable(res)) {
      await cache.put(request, res.clone());
      trim(PAGES);
    }
    return res;
  } catch {
    clearTimeout(timer);
    const hit =
      (await cache.match(request, { ignoreVary: true })) ||
      (await cache.match(request, { ignoreVary: true, ignoreSearch: true }));
    return hit || (await caches.match(OFFLINE)) || Response.error();
  }
}

async function cacheFirst(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (cacheable(res)) {
    await cache.put(request, res.clone());
    trim(name);
  }
  return res;
}

async function networkFirstAsset(request) {
  const cache = await caches.open(ASSETS);
  try {
    const res = await fetch(request, { cache: "no-cache" });
    if (cacheable(res)) {
      await cache.put(request, res.clone());
      trim(ASSETS);
    }
    return res;
  } catch {
    return (await cache.match(request)) || Response.error();
  }
}

function cacheableFont(res) {
  return res && (res.ok || res.type === "opaque");
}

async function cacheFontSlice(request) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (cacheableFont(res)) {
    await cache.put(request, res.clone());
    trim(FONTS);
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (
    (url.hostname === "cdn.jsdelivr.net" || url.hostname === "fonts.gstatic.com" || url.hostname === "fonts.googleapis.com") &&
    (/\.(woff2|woff)$/i.test(url.pathname) || url.pathname.includes("result.css") || url.hostname === "fonts.googleapis.com")
  ) {
    event.respondWith(cacheFontSlice(request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (NETWORK_ONLY.some((re) => re.test(url.pathname))) return;
  if (url.searchParams.has("_rsc") || request.headers.get("RSC")) return;

  if (url.pathname.startsWith("/_next/static/")) event.respondWith(cacheFirst(request, STATIC));
  else if (request.mode === "navigate") event.respondWith(networkFirstPage(request));
  else if (url.pathname === "/bundle.json" || url.pathname === "/search-index.json") event.respondWith(networkFirstAsset(request));
  else if (/^\/(icons|scholars)\//.test(url.pathname) || ["image", "font"].includes(request.destination)) event.respondWith(networkFirstAsset(request));
});
