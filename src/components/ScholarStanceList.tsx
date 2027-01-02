"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type ScholarStanceItem = {
  questionId: string;
  questionText: string;
  conceptId: string;
  conceptName: string;
  answerLabel: string;
  deviatesFromName: string;
  note?: string;
};

const INITIAL_LIMIT = 8;

export default function ScholarStanceList({ items }: { items: ScholarStanceItem[] }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.conceptName.toLowerCase().includes(q) ||
        it.questionText.toLowerCase().includes(q) ||
        it.answerLabel.toLowerCase().includes(q) ||
        it.deviatesFromName.toLowerCase().includes(q) ||
        (it.note?.toLowerCase().includes(q) ?? false),
    );
  }, [items, query]);

  const isSearching = query.trim().length > 0;
  const visible = isSearching || expanded ? filtered : filtered.slice(0, INITIAL_LIMIT);
  const hiddenCount = filtered.length - visible.length;

  if (items.length === 0) {
    return <p className="text-sm text-ink-3">暂未收录具名争点立场。</p>;
  }

  return (
    <div className="space-y-4">
      {items.length > INITIAL_LIMIT && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`筛选 ${items.length} 条争点立场（专题、问题或关键词）`}
              aria-label="筛选学者争点立场"
              className="glass-input w-full rounded-full px-4 py-1.5 text-sm text-ink placeholder:text-ink-3"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-ink-3">
            <span className="font-mono tabular-nums">
              {isSearching ? `命中 ${filtered.length} / ${items.length} 条` : `共 ${items.length} 条具名立场`}
            </span>
            {isSearching && (
              <>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-ink underline underline-offset-4 hover:opacity-80"
                >
                  清除筛选
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface-2/50 px-4 py-6 text-center text-sm text-ink-3">
          未找到包含「{query.trim()}」的争点立场。
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((d) => (
            <li key={d.questionId} className="card flex flex-col justify-between p-4 text-sm">
              <div>
                <div className="flex flex-wrap items-center gap-y-1 text-xs text-ink-3">
                  <Link href={`/concept/${d.conceptId}/`} className="hover:text-ink hover:underline">
                    {d.conceptName}
                  </Link>
                  <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                  <span>不同于{d.deviatesFromName}</span>
                </div>
                <Link
                  href={`/question/${d.questionId}/`}
                  className="mt-1.5 block font-serif text-[15px] font-medium leading-snug text-ink hover:underline underline-offset-4"
                >
                  {d.questionText}
                </Link>
                <div className="mt-2 inline-flex items-center gap-1.5 text-xs">
                  <span className="text-ink-3">主张</span>
                  <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                  <span className="font-serif font-medium text-accent-ink">「{d.answerLabel}」</span>
                </div>
                {d.note && (
                  <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{d.note}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!isSearching && items.length > INITIAL_LIMIT && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="glass-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
          >
            <span>{expanded ? `收起至前 ${INITIAL_LIMIT} 条` : `展开其余 ${hiddenCount} 条争点立场`}</span>
            <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
            <span className="font-mono tabular-nums opacity-75">共 {items.length} 条</span>
          </button>
        </div>
      )}
    </div>
  );
}
