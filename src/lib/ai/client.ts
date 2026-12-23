"use client";

/**
 * 浏览器端调用 AI 接口：自动附带访问口令（如服务器要求）。
 * 收到 401 时唤起站内口令弹窗（替代原生 window.prompt），支持密码遮掩与清除重填。
 */
const CODE_KEY = "crimlaw-access-code";

type PromptResolver = (code: string | null) => void;
let pendingResolver: PromptResolver | null = null;
const PROMPT_EVENT = "fm:access-code-request";

export function subscribeAccessCodePrompt(cb: (reason: string) => void) {
  const on = (e: Event) => cb((e as CustomEvent<{ reason: string }>).detail?.reason ?? "");
  window.addEventListener(PROMPT_EVENT, on);
  return () => window.removeEventListener(PROMPT_EVENT, on);
}

export function resolveAccessCodePrompt(code: string | null) {
  const fn = pendingResolver;
  pendingResolver = null;
  fn?.(code);
}

export function clearStoredAccessCode() {
  try {
    localStorage.removeItem(CODE_KEY);
  } catch {
    /* ignore */
  }
}

function storedCode(): string {
  try {
    return localStorage.getItem(CODE_KEY) ?? "";
  } catch {
    return "";
  }
}

function requestAccessCode(reason: string): Promise<string | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    pendingResolver = resolve;
    window.dispatchEvent(new CustomEvent(PROMPT_EVENT, { detail: { reason } }));
  });
}

export async function aiPost<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; error: string; configured?: boolean }> {
  const send = (code: string) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(code ? { "x-access-code": code } : {}) },
      body: JSON.stringify(body),
    });
  try {
    const prev = storedCode();
    let res = await send(prev);
    if (res.status === 401) {
      if (prev) clearStoredAccessCode();
      const code = await requestAccessCode(prev ? "之前保存的口令已失效，请重新输入" : "实时 AI 功能需要输入访问口令");
      if (!code) return { ok: false, error: "已取消输入访问口令" };
      try {
        localStorage.setItem(CODE_KEY, code);
      } catch {
        /* 无法保存时下次再问 */
      }
      res = await send(code);
      if (res.status === 401) clearStoredAccessCode();
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error ?? `请求失败（${res.status}）`, configured: data.configured };
    return { ok: true, data: data as T };
  } catch (e) {
    return { ok: false, error: `网络错误 ${(e as Error).message}` };
  }
}

export type AiStatus = { configured: boolean; model: string; accessCodeRequired: boolean };

export async function aiStatus(): Promise<AiStatus | null> {
  try {
    const res = await fetch("/api/status/", { cache: "no-store" });
    return res.ok ? ((await res.json()) as AiStatus) : null;
  } catch {
    return null;
  }
}
