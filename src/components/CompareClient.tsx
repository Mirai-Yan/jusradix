"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  COMPARE_CATEGORIES,
  COMPARE_JUR_ORDER,
  COMPARE_MATRIX,
  type CompareCategory,
  type JurId,
} from "@/lib/compare-matrix";
import { JurDot } from "./ui";

const PRESETS: { label: string; jurs: JurId[] }[] = [
  { label: "全部六法域", jurs: ["cn", "de", "jp", "tw", "uk-ew", "us"] },
  { label: "大陆法系（中德日台）", jurs: ["cn", "de", "jp", "tw"] },
  { label: "跨法系（中德英美）", jurs: ["cn", "de", "uk-ew", "us"] },
  { label: "中德日精读", jurs: ["cn", "de", "jp"] },
];

const VISIBLE_DEFAULT = 12;

export default function CompareClient() {
  const [cat, setCat] = useState<CompareCategory | "全部">("全部");
  const [selectedJurs, setSelectedJurs] = useState<JurId[]>(["cn", "de", "jp", "tw", "uk-ew", "us"]);
  const [query, setQuery] = useState("");
  const [conceptFilter, setConceptFilter] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const cid = sp.get("concept");
      const focus = sp.get("focus");
      if (cid && COMPARE_MATRIX.some((r) => r.conceptId === cid)) {
        setConceptFilter(cid);
      }
      if (focus && COMPARE_MATRIX.some((r) => r.id === focus)) {
        setExpanded(true);
        window.setTimeout(() => {
          const el = document.getElementById(`compare-${focus}`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 80);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const toggleJur = (id: JurId) => {
    setSelectedJurs((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev;
        return prev.filter((x) => x !== id);
      }
      const next = [...prev, id];
      return COMPARE_JUR_ORDER.map((j) => j.id).filter((j) => next.includes(j));
    });
  };

  const catCounts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const counts = new Map<CompareCategory | "全部", number>();
    counts.set("全部", 0);
    for (const c of COMPARE_CATEGORIES) counts.set(c, 0);
    for (const r of COMPARE_MATRIX) {
      if (conceptFilter && r.conceptId !== conceptFilter) continue;
      if (q) {
        const hit =
          r.title.toLowerCase().includes(q) ||
          r.coreDivergence.toLowerCase().includes(q) ||
          selectedJurs.some((j) => {
            const cell = r.cells[j];
            return (
              cell.statute.toLowerCase().includes(q) ||
              cell.stance.toLowerCase().includes(q) ||
              cell.detail.toLowerCase().includes(q)
            );
          });
        if (!hit) continue;
      }
      counts.set("全部", (counts.get("全部") ?? 0) + 1);
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    return counts;
  }, [query, selectedJurs, conceptFilter]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPARE_MATRIX.filter((r) => {
      if (conceptFilter && r.conceptId !== conceptFilter) return false;
      if (cat !== "全部" && r.category !== cat) return false;
      if (!q) return true;
      if (r.title.toLowerCase().includes(q) || r.coreDivergence.toLowerCase().includes(q)) return true;
      return selectedJurs.some((j) => {
        const c = r.cells[j];
        return (
          c.statute.toLowerCase().includes(q) ||
          c.stance.toLowerCase().includes(q) ||
          c.detail.toLowerCase().includes(q)
        );
      });
    });
  }, [cat, query, selectedJurs, conceptFilter]);

  const activeJurObjs = COMPARE_JUR_ORDER.filter((j) => selectedJurs.includes(j.id));
  const isFiltered = Boolean(conceptFilter || query.trim() || cat !== "全部");
  const showAll = expanded || isFiltered || rows.length <= VISIBLE_DEFAULT;
  const visibleRows = showAll ? rows : rows.slice(0, VISIBLE_DEFAULT);
  const hiddenCount = rows.length - visibleRows.length;

  const copyMarkdown = async () => {
    const header = `| 争点 | ${activeJurObjs.map((j) => j.name).join(" | ")} |`;
    const sep = `|---|${activeJurObjs.map(() => "---").join("|")}|`;
    const body = rows
      .map(
        (r) =>
          `| **${r.title}** | ${activeJurObjs
            .map((j) => {
              const c = r.cells[j.id];
              return `**${c.stance}**（${c.statute}）${c.detail}`;
            })
            .join(" | ")} |`,
      )
      .join("\n");
    const md = `# 六法域刑法教义学同题对照矩阵\n\n${header}\n${sep}\n${body}\n`;
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <div className="space-y-7">
      {/* 搜索与筛选控制栏 */}
      <section className="glass-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-search flex min-w-[220px] flex-1 items-center gap-2.5 rounded-xl px-3.5 py-2">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
              <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
              <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜争点、法条或判例，如 StGB、MPC、假想防卫、Jogee"
              className="bare-input min-w-0 flex-1 text-sm text-ink placeholder:text-ink-3"
              aria-label="筛选对照矩阵"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-xs text-ink-3 hover:text-ink"
              >
                清空
              </button>
            )}
          </div>
          <span className="shrink-0 font-mono text-xs tabular-nums text-ink-3">
            {rows.length} / {COMPARE_MATRIX.length} 项
          </span>
          <button
            type="button"
            onClick={copyMarkdown}
            className="glass-pill shrink-0 rounded-full px-3.5 py-2 text-xs text-ink-2 hover:text-ink"
          >
            {copied ? "已复制 Markdown 表格" : "复制为 Markdown"}
          </button>
        </div>

        {/* 分类筛选 */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto text-xs">
          {(["全部", ...COMPARE_CATEGORIES] as const).map((c) => {
            const on = cat === c;
            const n = catCounts.get(c) ?? 0;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 transition-colors ${
                  on ? "bg-accent font-medium text-[var(--primary-ink)]" : "glass-pill text-ink-2 hover:text-ink"
                }`}
              >
                <span>{c}</span>
                <span aria-hidden className={`mx-1.5 inline-block h-2.5 w-px ${on ? "bg-current opacity-35" : "bg-border-2"}`} />
                <span className="font-mono text-[11px] tabular-nums opacity-75">{n}</span>
              </button>
            );
          })}
        </div>

        {/* 法域列开关与预设 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-ink-3">对比法域</span>
            {COMPARE_JUR_ORDER.map((j) => {
              const on = selectedJurs.includes(j.id);
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => toggleJur(j.id)}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors ${
                    on
                      ? "border-border-2 bg-surface-2/80 font-medium text-ink"
                      : "border-border bg-transparent text-ink-3 opacity-60 hover:opacity-100"
                  }`}
                >
                  <JurDot id={j.id} size={7} />
                  <span>{j.name}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setSelectedJurs(p.jurs)}
                className="rounded-full px-2.5 py-0.5 text-ink-3 transition-colors hover:bg-accent-soft hover:text-ink"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
        <span>
          {conceptFilter
            ? `当前已按专题定位筛选出 ${rows.length} 项六法域同题对照。`
            : `共展示 ${rows.length} 项核心制度对照，点击争点标题可进入完整先决根系图与各家学说推演。`}
        </span>
        {conceptFilter && (
          <button
            type="button"
            onClick={() => setConceptFilter(null)}
            className="glass-pill rounded-full px-3 py-1 text-ink-2 transition-colors hover:text-ink"
          >
            显示全部 {COMPARE_MATRIX.length} 项对照
          </button>
        )}
      </div>

      {/* 对照卡片流：大屏多列矩阵、小屏自动折叠，未筛选时首屏精简展示 12 项以保持清爽阅读密度 */}
      <div className="space-y-6">
        {visibleRows.map((r, idx) => (
          <article key={r.id} id={`compare-${r.id}`} className="glass-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs tabular-nums text-ink-3">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-ink-2">
                    {r.category}
                  </span>
                  <Link
                    href={`/question/${r.questionId}/`}
                    className="font-serif text-lg font-bold text-ink hover:underline underline-offset-4"
                  >
                    {r.title}
                  </Link>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{r.coreDivergence}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5 text-xs">
                <Link href={`/concept/${r.conceptId}/`} className="text-ink-3 hover:text-ink hover:underline">
                  查看专题
                </Link>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <Link href={`/question/${r.questionId}/`} className="link">
                  追问先决链 →
                </Link>
              </div>
            </div>

            <div
              className={`grid divide-y divide-border sm:divide-y-0 ${
                activeJurObjs.length <= 3
                  ? "sm:grid-cols-3"
                  : activeJurObjs.length === 4
                    ? "sm:grid-cols-2 lg:grid-cols-4"
                    : "sm:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {activeJurObjs.map((j) => {
                const c = r.cells[j.id];
                return (
                  <div
                    key={j.id}
                    className="flex flex-col gap-1.5 border-border p-4 sm:border-b sm:border-r last:border-r-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/jurisdiction/${j.id}/`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:underline"
                      >
                        <JurDot id={j.id} size={7} />
                        <span>{j.name}</span>
                      </Link>
                      <span className="truncate font-mono text-[11px] text-ink-3" title={c.statute}>
                        {c.statute}
                      </span>
                    </div>
                    <div className="font-serif text-sm font-semibold text-ink">{c.stance}</div>
                    <p className="text-xs leading-relaxed text-ink-2">{c.detail}</p>
                  </div>
                );
              })}
            </div>
          </article>
        ))}

        {hiddenCount > 0 && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="glass-pill rounded-full px-5 py-2 text-xs text-ink-2 transition-colors hover:text-ink"
            >
              展开其余 {hiddenCount} 项六法域对照（共 {rows.length} 项）
            </button>
          </div>
        )}
        {!isFiltered && expanded && rows.length > VISIBLE_DEFAULT && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="glass-pill rounded-full px-4 py-1.5 text-xs text-ink-3 transition-colors hover:text-ink"
            >
              收起至前 {VISIBLE_DEFAULT} 项对照
            </button>
          </div>
        )}

        {rows.length === 0 && (
          <div className="glass-card rounded-2xl py-12 text-center text-sm text-ink-3">
            没有匹配的对照条目，试试换一个关键词或切换分类。
          </div>
        )}
      </div>
    </div>
  );
}
