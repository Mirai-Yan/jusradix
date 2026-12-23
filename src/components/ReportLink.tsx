"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ONLINE_DEMO } from "@/lib/deploy";

const REPO_ISSUES = "https://github.com/Mirai-Yan/jusradix/issues/new";

/** 条目旁的纠错入口：本机版走站内反馈，Netlify 线上版直接打开预填好条目编号的 GitHub Issue */
export default function ReportLink({ target, label = "纠错" }: { target: string; label?: string }) {
  const page = usePathname();
  if (ONLINE_DEMO) {
    const body = [
      `条目编号 ${target}`,
      `所在页面 ${page}`,
      "",
      "发现的问题或建议补充的原始文献出处：",
      "",
    ].join("\n");
    const q = new URLSearchParams({
      title: `[内容纠错] ${target}`,
      labels: "content-correction",
      body,
    });
    return (
      <a
        href={`${REPO_ISSUES}?${q}`}
        target="_blank"
        rel="noreferrer"
        className="text-xs text-ink-3 underline-offset-4 hover:text-ink hover:underline"
        title="在 GitHub 上报告这条内容的勘误或补充出处"
      >
        {label}
      </a>
    );
  }
  const q = new URLSearchParams({ kind: "error", target, page });
  return (
    <Link href={`/feedback/?${q}`} className="text-xs text-ink-3 underline-offset-4 hover:text-ink hover:underline" title="这条内容有误？告诉我们">
      {label}
    </Link>
  );
}
