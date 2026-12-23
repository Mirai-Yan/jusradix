"use client";

import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl py-20">
      <div className="font-mono text-xs text-accent-ink">出错了</div>
      <h1 className="mt-2 font-serif text-2xl font-bold">页面加载中断</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-2">
        {error.message || "刚才的请求没有顺利完成，可以重试一次，或者先回到首页。"}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          重试
        </button>
        <Link href="/" className="btn">
          回到首页
        </Link>
      </div>
    </div>
  );
}
