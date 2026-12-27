"use client";

import { useEffect, useState } from "react";

/**
 * PWA：注册 Service Worker，支持新版本静默激活后的极简刷新提示，以及在浏览器允许时显示「安装为 App」。
 */

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: InstallEvent | null = null;
const INSTALL_EVENT = "fm:installable";

export function PwaRegister() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
      return;
    }

    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloaded = false;
    const onControllerChange = () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      try {
        const key = "fm-sw-reloaded-at";
        const last = Number(sessionStorage.getItem(key) || "0");
        if (Date.now() - last < 15000) return;
        sessionStorage.setItem(key, String(Date.now()));
      } catch {
        /* ignore */
      }
      window.location.reload();
    };
    const onMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === "SW_UPDATED") setUpdateReady(true);
    };
    const safeReloadOnce = (key: string) => {
      try {
        const last = Number(sessionStorage.getItem(key) || "0");
        if (Date.now() - last < 15000) return;
        sessionStorage.setItem(key, String(Date.now()));
      } catch {
        /* ignore */
      }
      window.location.reload();
    };
    const onChunkError = (e: Event) => {
      const errEvt = e as ErrorEvent;
      const msg = String(errEvt?.message || "");
      const target = e.target as HTMLScriptElement | null;
      const src = target && target.tagName === "SCRIPT" ? target.src : "";
      if (msg.includes("ChunkLoadError") || msg.includes("Loading chunk") || src.includes("/_next/static/chunks/")) {
        safeReloadOnce("fm-chunk-reloaded-at");
      }
    };
    const onUnhandled = (e: PromiseRejectionEvent) => {
      const msg = String((e.reason as { name?: string; message?: string } | null)?.name || "") + String((e.reason as { message?: string } | null)?.message || e.reason || "");
      if (msg.includes("ChunkLoadError") || msg.includes("Loading chunk")) {
        safeReloadOnce("fm-chunk-reloaded-at");
      }
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    navigator.serviceWorker.addEventListener("message", onMessage);
    window.addEventListener("error", onChunkError, true);
    window.addEventListener("unhandledrejection", onUnhandled);

    if (window.isSecureContext) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      navigator.serviceWorker.removeEventListener("message", onMessage);
      window.removeEventListener("error", onChunkError, true);
      window.removeEventListener("unhandledrejection", onUnhandled);
    };
  }, []);

  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      deferred = e as InstallEvent;
      window.dispatchEvent(new Event(INSTALL_EVENT));
    };
    const done = () => {
      deferred = null;
      window.dispatchEvent(new Event(INSTALL_EVENT));
    };
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  if (!updateReady) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="glass-modal fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 !rounded-full px-4 py-2 text-xs text-ink shadow-lg"
    >
      <span>知识库已更新至最新版</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-full bg-accent px-3 py-1 font-medium text-[var(--primary-ink)] transition-opacity hover:opacity-90"
      >
        刷新查看
      </button>
      <button
        type="button"
        aria-label="稍后再说"
        onClick={() => setUpdateReady(false)}
        className="px-1 text-ink-3 hover:text-ink"
      >
        ×
      </button>
    </div>
  );
}

/** 「安装为 App」：Chrome / Edge 弹出安装对话框；iPhone、iPad 的 Safari 给出「添加到主屏幕」的提示；已安装时不显示 */
export function InstallButton({ className = "" }: { className?: string }) {
  const [state, setState] = useState<"none" | "prompt" | "ios">("none");
  const [tip, setTip] = useState(false);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const update = () => setState(standalone ? "none" : deferred ? "prompt" : ios ? "ios" : "none");
    update();
    window.addEventListener(INSTALL_EVENT, update);
    return () => window.removeEventListener(INSTALL_EVENT, update);
  }, []);
  if (state === "none") return null;
  return (
    <span className={className}>
      <button
        type="button"
        className="underline"
        onClick={async () => {
          if (state === "ios") return setTip((v) => !v);
          await deferred?.prompt();
          deferred = null;
          setState("none");
        }}
      >
        安装为 App
      </button>
      {tip && <span className="ml-2">在 Safari 中点「分享」→「添加到主屏幕」。</span>}
    </span>
  );
}
