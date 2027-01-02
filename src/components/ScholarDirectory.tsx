"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { JurDot } from "./ui";

export type ScholarRow = {
  id: string;
  name: string;
  nameOriginal?: string;
  jurisdiction: string;
  born?: number;
  died?: number;
  affiliations: string[];
  teacherNames: string[];
  linkCount: number;
};

export type JurisdictionTab = {
  id: string;
  name: string;
};

export default function ScholarDirectory({
  jurisdictions,
  scholars,
}: {
  jurisdictions: JurisdictionTab[];
  scholars: ScholarRow[];
}) {
  const [q, setQ] = useState("");
  const [jur, setJur] = useState<string>("all");
  const [onlyLineage, setOnlyLineage] = useState(false);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return scholars.filter((sc) => {
      if (jur !== "all" && sc.jurisdiction !== jur) return false;
      if (onlyLineage && sc.teacherNames.length === 0) return false;
      if (!s) return true;
      const hay = `${sc.name} ${sc.nameOriginal ?? ""} ${sc.affiliations.join(" ")} ${sc.teacherNames.join(" ")}`.toLowerCase();
      return hay.includes(s);
    });
  }, [scholars, q, jur, onlyLineage]);

  const visibleJurs = useMemo(
    () => jurisdictions.filter((j) => filtered.some((s) => s.jurisdiction === j.id)),
    [jurisdictions, filtered],
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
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
            placeholder="筛选学者、外文名、院校或导师，如 罗克辛、清华、韦尔策尔"
            aria-label="筛选学者"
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

        <button
          type="button"
          onClick={() => setOnlyLineage((v) => !v)}
          className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
            onlyLineage ? "bg-accent font-medium text-[var(--primary-ink)]" : "glass-pill text-ink-2 hover:text-ink"
          }`}
        >
          仅看有师承记录
        </button>

        <span className="font-mono text-xs tabular-nums text-ink-3">
          {filtered.length} / {scholars.length}
        </span>
      </div>

      <div className="no-scrollbar mb-6 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs" role="navigation" aria-label="按法域筛选学者">
        <button
          type="button"
          onClick={() => setJur("all")}
          className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
            jur === "all" ? "bg-accent font-medium text-[var(--primary-ink)]" : "glass-pill text-ink-2 hover:text-ink"
          }`}
        >
          全部法域
        </button>
        {jurisdictions.map((j) => {
          const active = jur === j.id;
          const cnt = scholars.filter((s) => s.jurisdiction === j.id).length;
          return (
            <button
              key={j.id}
              type="button"
              onClick={() => setJur(active ? "all" : j.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 transition-colors ${
                active ? "bg-accent font-medium text-[var(--primary-ink)]" : "glass-pill text-ink-2 hover:text-ink"
              }`}
            >
              <JurDot id={j.id} size={7} />
              <span>{j.name}</span>
              <span aria-hidden className={`mx-0.5 inline-block h-2.5 w-px ${active ? "bg-current opacity-35" : "bg-border-2"}`} />
              <span className="font-mono text-[10px] opacity-75">{cnt}</span>
            </button>
          );
        })}
      </div>

      {visibleJurs.length === 0 ? (
        <div className="card p-6 text-center text-sm text-ink-3">
          没有符合条件的学者。
          <button
            type="button"
            onClick={() => {
              setQ("");
              setJur("all");
              setOnlyLineage(false);
            }}
            className="link ml-2"
          >
            重置筛选
          </button>
        </div>
      ) : (
        <div className={`grid gap-8 ${visibleJurs.length === 1 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
          {visibleJurs.map((j) => {
            const list = filtered.filter((s) => s.jurisdiction === j.id);
            return (
              <section key={j.id}>
                <h2 className="mb-2.5 flex items-center gap-2 font-serif text-lg font-bold">
                  <JurDot id={j.id} size={10} />
                  <Link href={`/jurisdiction/${j.id}/`} className="hover:underline">
                    {j.name}
                  </Link>
                  <span className="font-mono text-xs font-normal text-ink-3">{list.length}</span>
                </h2>
                <ul className="space-y-2 text-sm">
                  {list.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-baseline gap-y-0.5 leading-snug">
                      <Link href={`/scholar/${s.id}/`} prefetch={false} className="link font-medium">
                        {s.name}
                      </Link>
                      {s.nameOriginal && s.nameOriginal !== s.name && (
                        <>
                          <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px self-center bg-border-2" />
                          <span className="text-xs text-ink-3">{s.nameOriginal}</span>
                        </>
                      )}
                      {s.born && (
                        <>
                          <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px self-center bg-border-2" />
                          <span className="font-mono text-xs tabular-nums text-ink-3">
                            {s.born}–{s.died ?? ""}
                          </span>
                        </>
                      )}
                      {s.teacherNames.length > 0 && (
                        <>
                          <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px self-center bg-border-2" />
                          <span className="text-xs text-ink-3">师从 {s.teacherNames.join("、")}</span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
