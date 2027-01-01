"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { normalizeArticleQuery } from "@/lib/article-num";

export type CrimeRow = {
  id: string;
  name: string;
  chapter: string;
  section?: string;
  article?: string;
  pages?: string;
  done: boolean;
  hasStatute?: boolean;
  interpCount?: number;
  disputeCount?: number;
  issueCount?: number;
};

type CrimeFilter = "all" | "interp" | "core";

/** 罪名索引：按分则章、节分组，支持按罪名/条文号、分则章节与司法解释/核心高频罪名筛选 */
export default function CrimeIndex({ rows }: { rows: CrimeRow[] }) {
  const [q, setQ] = useState("");
  const [mode, setMode] = useState<CrimeFilter>("all");
  const [activeChapter, setActiveChapter] = useState<string>("all");

  const isCore = (r: CrimeRow) => (r.disputeCount ?? 0) >= 2 || (r.issueCount ?? 0) >= 3;
  const multiInterpTotal = useMemo(() => rows.filter((r) => (r.interpCount ?? 0) >= 2).length, [rows]);
  const coreTotal = useMemo(() => rows.filter(isCore).length, [rows]);

  // 全部章节顺序及在当前搜索/筛选模式下的命中数
  const chapters = useMemo(() => {
    const s = normalizeArticleQuery(q);
    const order: string[] = [];
    const counts = new Map<string, number>();
    for (const r of rows) {
      if (!counts.has(r.chapter)) {
        order.push(r.chapter);
        counts.set(r.chapter, 0);
      }
      if (mode === "interp" && !((r.interpCount ?? 0) >= 2)) continue;
      if (mode === "core" && !isCore(r)) continue;
      if (s && !r.name.includes(s) && !r.article?.includes(s)) continue;
      counts.set(r.chapter, (counts.get(r.chapter) ?? 0) + 1);
    }
    return order.map((name) => ({ name, count: counts.get(name) ?? 0 }));
  }, [rows, q, mode]);

  const filtered = useMemo(() => {
    const s = normalizeArticleQuery(q);
    return rows.filter((r) => {
      if (activeChapter !== "all" && r.chapter !== activeChapter) return false;
      if (mode === "interp" && !((r.interpCount ?? 0) >= 2)) return false;
      if (mode === "core" && !isCore(r)) return false;
      if (!s) return true;
      return r.name.includes(s) || r.article?.includes(s);
    });
  }, [q, rows, mode, activeChapter]);

  const groups = useMemo(() => {
    const m = new Map<string, Map<string, CrimeRow[]>>();
    for (const r of filtered) {
      const ch = m.get(r.chapter) ?? new Map<string, CrimeRow[]>();
      const sec = r.section ?? "";
      ch.set(sec, [...(ch.get(sec) ?? []), r]);
      m.set(r.chapter, ch);
    }
    return m;
  }, [filtered]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="glass-search flex w-full max-w-sm items-center gap-2.5 rounded-2xl px-3.5 py-2">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
            <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
            <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索罪名或条文号，如 诈骗、264、第二百六十四条"
            aria-label="搜索罪名"
            className="bare-input min-w-0 flex-1 text-sm text-ink placeholder:text-ink-3"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              className="rounded px-1.5 py-0.5 text-xs text-ink-3 hover:bg-accent-soft hover:text-ink"
            >
              清空
            </button>
          )}
        </div>
        <div className="glass-pill inline-flex flex-wrap items-center gap-0.5 rounded-full p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("all")}
            className={`rounded-full px-3 py-1 transition-colors ${mode === "all" ? "pill-active" : "text-ink-2 hover:text-ink"}`}
          >
            全部 {rows.length} 罪
          </button>
          {multiInterpTotal > 0 && (
            <button
              type="button"
              onClick={() => setMode("interp")}
              className={`rounded-full px-3 py-1 transition-colors ${mode === "interp" ? "pill-active" : "text-ink-2 hover:text-ink"}`}
            >
              多件司法解释 ({multiInterpTotal})
            </button>
          )}
          {coreTotal > 0 && (
            <button
              type="button"
              onClick={() => setMode("core")}
              className={`rounded-full px-3 py-1 transition-colors ${mode === "core" ? "pill-active" : "text-ink-2 hover:text-ink"}`}
            >
              核心高频罪名 ({coreTotal})
            </button>
          )}
        </div>
        <span className="font-mono text-xs tabular-nums text-ink-3">
          {filtered.length} / {rows.length}
        </span>
      </div>

      {/* 分则十章快捷定位胶囊 */}
      <div className="no-scrollbar mb-7 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs" role="navigation" aria-label="按分则章节筛选">
        <button
          type="button"
          onClick={() => setActiveChapter("all")}
          className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
            activeChapter === "all" ? "bg-accent font-medium text-[var(--primary-ink)]" : "glass-pill text-ink-2 hover:text-ink"
          }`}
        >
          全部章节
        </button>
        {chapters.map((ch) => {
          const active = activeChapter === ch.name;
          const empty = ch.count === 0;
          return (
            <button
              key={ch.name}
              type="button"
              disabled={empty && !active}
              onClick={() => setActiveChapter(active ? "all" : ch.name)}
              className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 transition-colors ${
                active
                  ? "bg-accent font-medium text-[var(--primary-ink)]"
                  : empty
                    ? "glass-pill text-ink-3 opacity-45"
                    : "glass-pill text-ink-2 hover:text-ink"
              }`}
            >
              <span>{ch.name.replace(/罪$/, "")}</span>
              <span aria-hidden className={`mx-1.5 inline-block h-2.5 w-px ${active ? "bg-current opacity-35" : "bg-border-2"}`} />
              <span className="font-mono text-[10px] opacity-75">{ch.count}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center text-sm text-ink-3">
          当前筛选条件下没有匹配的罪名。
          <button
            type="button"
            onClick={() => {
              setQ("");
              setMode("all");
              setActiveChapter("all");
            }}
            className="link ml-2"
          >
            重置筛选
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {[...groups].map(([chapter, secs]) => (
            <section key={chapter}>
              <h2 className="section-title mb-3">{chapter}</h2>
              <div className="space-y-4">
                {[...secs].map(([sec, list]) => (
                  <div key={sec}>
                    {sec && <h3 className="mb-1.5 text-sm font-semibold text-ink-2">{sec}</h3>}
                    <ul className="flex flex-wrap gap-1.5">
                      {list.map((r) => {
                        const rich = (r.disputeCount ?? 0) > 0;
                        return (
                          <li key={r.id}>
                            <Link
                              href={`/crime/${r.id}/`}
                              prefetch={false}
                              className={`chip hover:bg-surface-2 ${rich ? "border-border-2 font-medium text-ink" : ""}`}
                              title={`${r.article ? `刑法${r.article} ` : ""}${r.interpCount ? `${r.interpCount}件解释 ` : ""}${rich ? `${r.disputeCount}项争议焦点 ` : ""}《刑法学》第 ${r.pages} 页`}
                            >
                              {r.name}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
