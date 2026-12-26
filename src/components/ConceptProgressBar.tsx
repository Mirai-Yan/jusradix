"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconCheck } from "./icons";

const STORAGE_KEY = "fm-roadmap-done";

export type AdjacentConcept = {
  id: string;
  name: string;
};

export default function ConceptProgressBar({
  conceptId,
  stageLabel,
  position,
  totalInStage,
  prev,
  next,
}: {
  conceptId: string;
  stageLabel?: string;
  position?: number;
  totalInStage?: number;
  prev?: AdjacentConcept;
  next?: AdjacentConcept;
}) {
  const [done, setDone] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.includes(conceptId)) setDone(true);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, [conceptId]);

  const toggle = () => {
    const nextDone = !done;
    setDone(nextDone);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const set = new Set<string>(raw ? JSON.parse(raw) : []);
      if (nextDone) set.add(conceptId);
      else set.delete(conceptId);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <section
      aria-label="学习进度与切换专题"
      className="glass-card mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={done}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm transition-colors ${
            hydrated && done
              ? "bg-accent font-medium text-[var(--primary-ink)]"
              : "glass-pill text-ink hover:bg-surface-2"
          }`}
        >
          <IconCheck size={14} />
          <span>{hydrated && done ? "已学完本专题" : "标记本专题已学"}</span>
        </button>
        {stageLabel && position && totalInStage ? (
          <Link href="/roadmap/" className="text-xs text-ink-3 hover:text-ink hover:underline">
            循序路线：{stageLabel}（第 {position} / {totalInStage} 节）
          </Link>
        ) : (
          <Link href="/roadmap/" className="text-xs text-ink-3 hover:text-ink hover:underline">
            查看全部学习进度
          </Link>
        )}
      </div>

      <nav className="flex flex-wrap items-center gap-2 text-sm" aria-label="相邻专题">
        {prev && (
          <Link href={`/concept/${prev.id}/`} className="glass-pill rounded-full px-3.5 py-1.5 text-xs text-ink-2 hover:text-ink">
            ← {prev.name}
          </Link>
        )}
        {next && (
          <Link href={`/concept/${next.id}/`} className="btn btn-primary !rounded-full !px-4 !py-1.5 !text-xs">
            下一专题：{next.name} →
          </Link>
        )}
      </nav>
    </section>
  );
}
