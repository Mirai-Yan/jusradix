import { createHash, timingSafeEqual } from "node:crypto";

/** API 路由公共防护：访问口令（恒定时间校验）、可信 IP 识别、带过期清理的限流 */

const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 30;
const MAX_BUCKETS = 2000;

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function accessCodeRequired(): boolean {
  return !!process.env.ACCESS_CODE;
}

function secretEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function clientIp(req: Request): string {
  // Netlify 注入的可信客户端 IP 优先，避免被伪造的 x-forwarded-for 绕过限流
  const nf = req.headers.get("x-nf-client-connection-ip")?.trim();
  if (nf) return nf;
  const xff = req.headers.get("x-forwarded-for")?.split(",")[0].trim();
  return xff || "local";
}

function prune(now: number) {
  if (hits.size < MAX_BUCKETS) return;
  for (const [k, times] of hits) {
    const kept = times.filter((t) => now - t < WINDOW_MS);
    if (kept.length) hits.set(k, kept);
    else hits.delete(k);
  }
}

/** 通过返回 null；否则返回应当直接发回的错误响应 */
export function guard(req: Request): Response | null {
  const code = process.env.ACCESS_CODE;
  if (code) {
    const provided = req.headers.get("x-access-code") ?? "";
    if (!provided || !secretEqual(provided, code)) {
      return json({ error: "需要访问口令", needCode: true }, 401);
    }
  }
  const ip = clientIp(req);
  const now = Date.now();
  prune(now);
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) return json({ error: "请求过于频繁，请稍后再试" }, 429);
  list.push(now);
  hits.set(ip, list);
  return null;
}
