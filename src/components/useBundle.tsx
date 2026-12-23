"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Bundle } from "@/lib/bundle";

let cached: Bundle | null = null;
let inflight: Promise<Bundle> | null = null;

/** 拉取并内存缓存全站共享的知识库数据包（单次会话只下载一次） */
export function loadSharedBundle(): Promise<Bundle> {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = fetch("/bundle.json", { credentials: "same-origin" })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<Bundle>;
      })
      .then((data) => {
        cached = data;
        return data;
      })
      .catch((err) => {
        inflight = null;
        throw err;
      });
  }
  return inflight;
}

/** 空闲或悬停时低优先级预热共享数据包，点开提问/案例/练习/透镜时直接命中内存 */
export function warmSharedBundle() {
  if (typeof window === "undefined" || cached || inflight) return;
  loadSharedBundle().catch(() => {});
}

export function BundleGate({
  initial,
  children,
}: {
  initial?: Bundle;
  children: (bundle: Bundle) => ReactNode;
}) {
  const [bundle, setBundle] = useState<Bundle | null>(initial ?? cached);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (bundle) return;
    let alive = true;
    loadSharedBundle()
      .then((b) => {
        if (alive) setBundle(b);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [bundle]);

  if (bundle) return <>{children(bundle)}</>;
  if (error) {
    return (
      <div className="card p-6 text-sm text-ink-2">
        <p>知识库数据加载失败，请检查网络后重试。</p>
        <button
          type="button"
          className="btn mt-3"
          onClick={() => {
            setError(false);
            loadSharedBundle()
              .then(setBundle)
              .catch(() => setError(true));
          }}
        >
          重新加载
        </button>
      </div>
    );
  }
  return (
    <div className="card space-y-3 p-6">
      <div className="h-4 w-40 animate-pulse rounded bg-accent-soft" />
      <div className="h-10 w-full animate-pulse rounded-xl bg-accent-soft" />
      <div className="h-4 w-2/3 animate-pulse rounded bg-accent-soft" />
    </div>
  );
}
