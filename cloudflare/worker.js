/**
 * 法脉 刑法学 · Cloudflare Workers 边缘入口
 * - 全站 789 个静态页面、/_next/static/*、/bundle.json、/search-index.json 直出 Cloudflare 全球边缘节点；
 * - 拦截 Next.js App Router 的 RSC 导航请求（RSC: 1）并返回预构建的 /__rsc/*.rsc，保持客户端秒切体验；
 * - 将 /api/* 动态 AI 接口透明反代至后端源站（默认 https://jusradix.netlify.app），无需重复配置密钥。
 */

const DEFAULT_API_ORIGIN = "https://jusradix.netlify.app";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function withSecurityHeaders(res, extra = {}) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  for (const [k, v] of Object.entries(extra)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. /api/* 透明转发至 AI 后端
    if (url.pathname.startsWith("/api/")) {
      const origin = (env && env.API_ORIGIN) || DEFAULT_API_ORIGIN;
      const upstream = new URL(url.pathname + url.search, origin);
      const fwdHeaders = new Headers(request.headers);
      fwdHeaders.delete("host");
      const init = {
        method: request.method,
        headers: fwdHeaders,
        redirect: "manual",
      };
      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = request.body;
      }
      const res = await fetch(upstream.toString(), init);
      return withSecurityHeaders(res);
    }

    // 2. Next.js App Router 客户端 SPA 路由（RSC 请求）直接从边缘资产返回 .rsc
    if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
      const clean = url.pathname.replace(/^\/+|\/+$/g, "") || "index";
      const rscUrl = new URL(`/__rsc/${clean}.rsc`, url.origin);
      const rscRes = await env.ASSETS.fetch(new Request(rscUrl.toString(), { method: "GET" }));
      if (rscRes.ok) {
        return withSecurityHeaders(rscRes, {
          "Content-Type": "text/x-component; charset=utf-8",
          "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
          Vary: "RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Url",
        });
      }
    }

    // 3. 静态页面与资源由 Cloudflare 全球边缘直出
    const assetRes = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetRes);
  },
};

export default worker;
