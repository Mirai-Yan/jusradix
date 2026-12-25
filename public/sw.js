/*
 * 法脉·刑法学 · Service Worker
 * - 静态知识页：优先秒开本地缓存并在后台静默刷新（stale-while-revalidate），显著消除反复点击导航的等待转圈；
 *   若本地尚无缓存，则直接走网络并写入缓存；离线且未命中缓存时显示离线页。
 * - /_next/static/：文件名带内容哈希，永不变化，缓存优先。
 * - 图片、图标：先用缓存，后台更新。
 * - /api/、登录与后台：一律走网络、不缓存，个人数据不进缓存。
 * 改动这个文件时请把 VERSION 加一，旧缓存会在新版本激活时清掉。
 */
const VERSION = "v14";
const PAGES = `fm-pages-${VERSION}`;
const STATIC = `fm-static-${VERSION}`;
const ASSETS = `fm-assets-${VERSION}`;
const FONTS = `fm-fonts-v1`;
const KEEP = [PAGES, STATIC, ASSETS, FONTS];
const OFFLINE = "/offline.html";
// 预缓存首页与核心入口页面外壳，首次点按同样流畅
const CORE = ["/", "/roadmap/", "/explore/", "/schools/", "/ask/", "/practice/"];
const NETWORK_ONLY = [/^\/api\//, /^\/admin\//, /^\/login\//, /^\/review\//, /^\/account\//, /^\/library\//];
const LIMIT = { [PAGES]: 250, [STATIC]: 600, [ASSETS]: 300, [FONTS]: 500 };

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const assets = await caches.open(ASSETS);
      await assets.addAll([OFFLINE, "/icons/icon-192.png", "/manifest.webmanifest"]);
      const pages = await caches.open(PAGES);
      const statics = await caches.open(STATIC);
      // 仅阻塞预缓存首页；其余核心页在后台非阻塞预热
      await Promise.allSettled(
        CORE.slice(0, 1).map(async (path) => {
          const res = await fetch(path, { credentials: "same-origin" });
          if (!res.ok) return;
          const html = await res.clone().text();
          await pages.put(path, res);
          const urls = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])];
          await Promise.allSettled(urls.map((u) => statics.match(u).then((hit) => hit || statics.add(u))));
        }),
      );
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

/** 静态知识页：命中本地缓存立刻秒开，并在后台静默更新最新版本 */
async function staleWhileRevalidatePage(request, event) {
  const cache = await caches.open(PAGES);
  const hit = await cache.match(request, { ignoreVary: true });
  const networkFetch = fetch(request)
    .then(async (res) => {
      if (cacheable(res)) {
        await cache.put(request, res.clone());
        trim(PAGES);
      }
      return res;
    })
    .catch(() => null);

  if (hit) {
    event.waitUntil(networkFetch);
    return hit;
  }

  const fresh = await networkFetch;
  if (fresh) return fresh;

  const fallback = await cache.match(request, { ignoreVary: true, ignoreSearch: true });
  return fallback || (await caches.match(OFFLINE)) || Response.error();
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

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  const update = fetch(request)
    .then(async (res) => {
      if (cacheable(res)) {
        await cache.put(request, res.clone());
        trim(ASSETS);
      }
      return res;
    })
    .catch(() => hit);
  if (hit) {
    event.waitUntil(update);
    return hit;
  }
  return (await update) || Response.error();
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
  // 对刻本字体分片（jsDelivr / Google Fonts）采用持久缓存优先，二次访问 0ms 瞬显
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
  else if (url.pathname === "/bundle.json" || url.pathname === "/search-index.json") event.respondWith(staleWhileRevalidate(request, event));
  else if (request.mode === "navigate" || request.headers.get("X-Warm") === "1") event.respondWith(staleWhileRevalidatePage(request, event));
  else if (/^\/(icons|scholars)\//.test(url.pathname) || ["image", "font"].includes(request.destination)) event.respondWith(staleWhileRevalidate(request, event));
});
