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
};

/** 罪名索引：按分则章、节分组，可按罪名、条文号或是否含深度争议焦点筛选 */
export default function CrimeIndex({ rows }: { rows: CrimeRow[] }) {
  const [q, setQ] = useState("");
  const [onlyDisputes, setOnlyDisputes] = useState(false);

  const disputeTotal = useMemo(() => rows.filter((r) => (r.disputeCount ?? 0) > 0).length, [rows]);

  const filtered = useMemo(() => {
    const s = normalizeArticleQuery(q);
    return rows.filter((r) => {
      if (onlyDisputes && !(r.disputeCount && r.disputeCount > 0)) return false;
      if (!s) return true;
      return r.name.includes(s) || r.article?.includes(s);
    });
  }, [q, rows, onlyDisputes]);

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
      <div className="mb-6 flex flex-wrap items-center gap-3">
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
            placeholder="搜索罪名或条文号，如 诈骗、264"
            aria-label="搜索罪名"
            className="bare-input min-w-0 flex-1 text-sm text-ink placeholder:text-ink-3"
          />
        </div>
        {disputeTotal > 0 && (
          <div className="glass-pill inline-flex items-center gap-0.5 rounded-full p-1 text-xs">
            <button
              type="button"
              onClick={() => setOnlyDisputes(false)}
              className={`rounded-full px-3 py-1 transition-colors ${!onlyDisputes ? "pill-active" : "text-ink-2 hover:text-ink"}`}
            >
              全部 {rows.length} 罪
            </button>
            <button
              type="button"
              onClick={() => setOnlyDisputes(true)}
              className={`rounded-full px-3 py-1 transition-colors ${onlyDisputes ? "pill-active" : "text-ink-2 hover:text-ink"}`}
            >
              重点争议与实务 ({disputeTotal})
            </button>
          </div>
        )}
        <span className="font-mono text-xs tabular-nums text-ink-3">
          {filtered.length} / {rows.length}
        </span>
      </div>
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
    </div>
  );
}
