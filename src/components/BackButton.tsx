"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const HISTORY_KEY = "fm:nav-trail";

/** 当用户从外部直接打开深层页面（无站内上一页记录）时，提供合理的上级兜底路由 */
export function fallbackParentPath(pathname: string): string {
  const norm = pathname.endsWith("/") ? pathname : `${pathname}/`;
  if (norm.startsWith("/scholar/")) return "/scholars/";
  if (norm.startsWith("/crime/")) return "/crimes/";
  if (norm.startsWith("/concept/")) return "/explore/";
  if (norm.startsWith("/question/")) return "/ask/";
  if (norm.startsWith("/jurisdiction/")) return "/jurisdictions/";
  if (norm.startsWith("/spectrum/")) return "/spectrum/";
  if (norm.startsWith("/library/read")) return "/library/";
  if (norm.startsWith("/scholars/") || norm.startsWith("/compare/") || norm.startsWith("/lens/") || norm.startsWith("/jurisdictions/")) {
    return "/schools/";
  }
  if (norm.startsWith("/graph/") || norm.startsWith("/concepts/")) return "/explore/";
  return "/";
}

export default function BackButton() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const normPath = pathname.endsWith("/") ? pathname : `${pathname}/`;

  // 记录站内访问轨迹，区分「站内跳转来的上一页」与「新标签直达」，并对浏览器/按钮回退保持栈同步
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(HISTORY_KEY);
      const trail: string[] = raw ? JSON.parse(raw) : [];
      if (trail[trail.length - 1] === normPath) return;
      if (trail.length >= 2 && trail[trail.length - 2] === normPath) {
        trail.pop();
      } else {
        trail.push(normPath);
        if (trail.length > 30) trail.splice(0, trail.length - 30);
      }
      window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(trail));
    } catch {
      // sessionStorage 不可用时静默忽略
    }
  }, [normPath]);

  if (normPath === "/") return null;

  const handleBack = () => {
    let canGoBackInApp = false;
    try {
      const raw = window.sessionStorage.getItem(HISTORY_KEY);
      const trail: string[] = raw ? JSON.parse(raw) : [];
      if (trail.length > 1) {
        canGoBackInApp = true;
      } else if (document.referrer) {
        const refOrigin = new URL(document.referrer).origin;
        if (refOrigin === window.location.origin) canGoBackInApp = true;
      }
    } catch {
      canGoBackInApp = window.history.length > 1;
    }

    if (canGoBackInApp && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackParentPath(normPath));
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="返回上一页"
      title="返回上一页"
      className="glass-pill inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-xs text-ink-2 transition-colors hover:text-ink sm:px-2.5"
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span className="hidden sm:inline">返回</span>
    </button>
  );
}
