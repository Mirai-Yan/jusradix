"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readSrsStore } from "@/lib/srs";

const ROADMAP_KEY = "fm-roadmap-done";

export type ConceptBrief = {
  id: string;
  name: string;
};

/** 仅当浏览器已有学习或复习记录时才显示的极简续学条，首次访问零视觉干扰 */
export default function HomeContinueBanner({ orderedConcepts }: { orderedConcepts: ConceptBrief[] }) {
  const [doneCount, setDoneCount] = useState(0);
  const [nextConcept, setNextConcept] = useState<ConceptBrief | null>(null);
  const [dueCount, setDueCount] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ROADMAP_KEY);
      const arr: string[] = raw ? JSON.parse(raw) : [];
      const doneSet = new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : []);
      const srs = readSrsStore();
      const now = Date.now();
      const due = Object.values(srs).filter((c) => c.due <= now).length;
      const hasSrs = Object.keys(srs).length > 0;

      if (doneSet.size > 0 || hasSrs) {
        setDoneCount(doneSet.size);
        setDueCount(due);
        const next = orderedConcepts.find((c) => !doneSet.has(c.id)) ?? null;
        setNextConcept(next);
        setVisible(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [orderedConcepts]);

  if (!visible) return null;

  const total = orderedConcepts.length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  return (
    <section className="border-b border-border py-5" aria-label="上次学习进度">
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-3.5 text-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs text-ink-3">上次进度</span>
          <span className="font-mono text-xs tabular-nums text-ink">
            已学 {doneCount} / {total} 专题（{pct}%）
          </span>
          {dueCount > 0 && (
            <span className="font-mono text-xs tabular-nums text-ink-2">
              待复习 {dueCount} 题
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {nextConcept && (
            <Link href={`/concept/${nextConcept.id}/`} className="btn btn-primary !rounded-full !px-4 !py-1.5 !text-xs">
              继续学：{nextConcept.name} →
            </Link>
          )}
          {dueCount > 0 && (
            <Link href="/practice/" className="glass-pill rounded-full px-3.5 py-1.5 text-ink-2 hover:text-ink">
              去复习到期题
            </Link>
          )}
          <Link href="/roadmap/" className="glass-pill rounded-full px-3.5 py-1.5 text-ink-2 hover:text-ink">
            学习路线
          </Link>
        </div>
      </div>
    </section>
  );
}
