"use client";

import Link from "next/link";
import { useState } from "react";

export type DirectoryConcept = {
  id: string;
  name: string;
  foundation: boolean;
  questionCount: number;
  summary: string;
};

export type DirectoryGroup = {
  area: string;
  label: string;
  items: DirectoryConcept[];
};

/** 首页犯罪论体系目录：左侧分卷，右侧书目引导线，一次只展开一章 */
export default function HomeDirectory({ groups }: { groups: DirectoryGroup[] }) {
  const [active, setActive] = useState(groups[0]?.area ?? "");
  const current = groups.find((g) => g.area === active) ?? groups[0];
  if (!current) return null;

  return (
    <div className="grid gap-8 md:grid-cols-[200px_minmax(0,1fr)]">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto pb-2 text-sm md:flex-col md:pb-0" role="tablist" aria-label="体系分卷">
        {groups.map((g) => {
          const on = g.area === current.area;
          return (
            <li key={g.area} className="shrink-0">
              <button
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActive(g.area)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-1.5 text-left transition-colors ${
                  on ? "bg-surface-2 font-medium text-ink" : "text-ink-2 hover:bg-surface-2/60 hover:text-ink"
                }`}
              >
                <span>{g.label}</span>
                <span className="font-mono text-xs tabular-nums text-ink-3">{g.items.length}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="divide-y divide-border" role="tabpanel">
        {current.items.map((c) => (
          <Link key={c.id} href={`/concept/${c.id}/`} prefetch={false} className="group flex items-baseline gap-4 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center">
                <span className="font-serif text-[16px] font-semibold text-ink group-hover:underline underline-offset-4">
                  {c.name}
                </span>
                {c.foundation && (
                  <>
                    <span aria-hidden className="mx-2.5 inline-block h-3 w-px bg-border-2" />
                    <span className="text-xs font-medium text-accent-ink">根据论</span>
                  </>
                )}
              </div>
              {c.summary && (
                <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{c.summary}</p>
              )}
            </div>
            <span className="shrink-0 font-mono text-xs tabular-nums text-ink-3">{c.questionCount} 问</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
