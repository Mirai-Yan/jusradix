"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type SpectrumCardItem = {
  id: string;
  title: string;
  description: string;
  axisLeft: string;
  axisRight: string;
  placementCount: number;
  conceptName: string;
  stageId: string;
  stageShort: string;
  scholarNames: string[];
};

export type StageTab = {
  id: string;
  short: string;
};

/** 学术光谱检索与按五部分阶段筛选视图（克制单色玻璃风格） */
export default function SpectraClient({
  items,
  stages,
}: {
  items: SpectrumCardItem[];
  stages: StageTab[];
}) {
  const [query, setQuery] = useState("");
  const [activeStage, setActiveStage] = useState<string>("all");

  const stageCounts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const counts = new Map<string, number>();
    for (const s of stages) counts.set(s.id, 0);
    for (const it of items) {
      if (q && !matchesQuery(it, q)) continue;
      counts.set(it.stageId, (counts.get(it.stageId) ?? 0) + 1);
    }
    return counts;
  }, [items, stages, query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (activeStage !== "all" && it.stageId !== activeStage) return false;
      if (!q) return true;
      return matchesQuery(it, q);
    });
  }, [items, activeStage, query]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="glass-search flex w-full max-w-md items-center gap-2.5 rounded-2xl px-3.5 py-2">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
            <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
            <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜光谱标题、专题、坐标轴或学者，如 因果、防卫、罗克辛"
            aria-label="筛选学术光谱"
            className="bare-input min-w-0 flex-1 text-sm text-ink placeholder:text-ink-3"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded px-1.5 py-0.5 text-xs text-ink-3 hover:bg-accent-soft hover:text-ink"
            >
              清空
            </button>
          )}
        </div>
        <span className="font-mono text-xs tabular-nums text-ink-3">
          {filtered.length} / {items.length} 张光谱
        </span>
      </div>

      {/* 按五部分学习阶段快捷筛选 */}
      <div className="no-scrollbar mb-6 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs" role="navigation" aria-label="按刑法体系阶段筛选光谱">
        <button
          type="button"
          onClick={() => setActiveStage("all")}
          className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 transition-colors ${
            activeStage === "all" ? "bg-accent font-medium text-[var(--primary-ink)]" : "glass-pill text-ink-2 hover:text-ink"
          }`}
        >
          <span>全部</span>
          <span aria-hidden className={`mx-1.5 inline-block h-2.5 w-px ${activeStage === "all" ? "bg-current opacity-35" : "bg-border-2"}`} />
          <span className="font-mono text-[10px] opacity-75">
            {Array.from(stageCounts.values()).reduce((a, b) => a + b, 0)}
          </span>
        </button>
        {stages.map((st) => {
          const active = activeStage === st.id;
          const cnt = stageCounts.get(st.id) ?? 0;
          return (
            <button
              key={st.id}
              type="button"
              disabled={cnt === 0 && !active}
              onClick={() => setActiveStage(active ? "all" : st.id)}
              className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 transition-colors ${
                active
                  ? "bg-accent font-medium text-[var(--primary-ink)]"
                  : cnt === 0
                    ? "glass-pill text-ink-3 opacity-45"
                    : "glass-pill text-ink-2 hover:text-ink"
              }`}
            >
              <span>{st.short}</span>
              <span aria-hidden className={`mx-1.5 inline-block h-2.5 w-px ${active ? "bg-current opacity-35" : "bg-border-2"}`} />
              <span className="font-mono text-[10px] opacity-75">{cnt}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center text-sm text-ink-3">
          当前筛选条件下没有匹配的学术光谱。
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveStage("all");
            }}
            className="link ml-2"
          >
            重置筛选
          </button>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((s) => (
            <Link key={s.id} href={`/spectrum/${s.id}/`} className="card block p-4 transition-colors hover:bg-surface-2">
              <div className="font-serif text-lg font-bold text-ink">{s.title}</div>
              <p className="mt-1.5 flex flex-wrap items-center text-sm text-ink-2">
                <span>
                  {s.axisLeft} ↔ {s.axisRight}
                </span>
                <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                <span className="font-mono text-xs text-ink-3">{s.placementCount} 个定位</span>
              </p>
              <p className="mt-1.5 inline-flex flex-wrap items-center text-xs text-ink-3">
                <span>{s.stageShort}</span>
                <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                <span className="text-ink-2">{s.conceptName}</span>
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function matchesQuery(it: SpectrumCardItem, q: string): boolean {
  return (
    it.title.toLowerCase().includes(q) ||
    it.description.toLowerCase().includes(q) ||
    it.axisLeft.toLowerCase().includes(q) ||
    it.axisRight.toLowerCase().includes(q) ||
    it.conceptName.toLowerCase().includes(q) ||
    it.scholarNames.some((n) => n.toLowerCase().includes(q))
  );
}
