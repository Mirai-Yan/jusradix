"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type GlossaryItem = {
  id: string;
  term: string;
  short: string;
  definition: string;
  original?: { de?: string; ja?: string; en?: string };
  conceptId?: string;
  conceptName?: string;
};

type LangFilter = "all" | "de" | "ja" | "en";

const TERMS_DEFAULT_CAP = 30;

export default function GlossaryBrowser({
  terms,
  topicSlot,
  conceptCount,
  questionCount,
}: {
  terms: GlossaryItem[];
  topicSlot: React.ReactNode;
  conceptCount: number;
  questionCount: number;
}) {
  const [tab, setTab] = useState<"topics" | "terms">("topics");
  const [q, setQ] = useState("");
  const [lang, setLang] = useState<LangFilter>("all");
  const [termsExpanded, setTermsExpanded] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("tab");
    if (p === "terms") setTab("terms");
  }, []);

  const counts = useMemo(
    () => ({
      de: terms.filter((t) => Boolean(t.original?.de)).length,
      ja: terms.filter((t) => Boolean(t.original?.ja)).length,
      en: terms.filter((t) => Boolean(t.original?.en)).length,
    }),
    [terms],
  );

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return terms.filter((t) => {
      if (lang === "de" && !t.original?.de) return false;
      if (lang === "ja" && !t.original?.ja) return false;
      if (lang === "en" && !t.original?.en) return false;
      if (!s) return true;
      return (
        t.term.toLowerCase().includes(s) ||
        t.short.toLowerCase().includes(s) ||
        t.definition.toLowerCase().includes(s) ||
        (t.original?.de?.toLowerCase().includes(s) ?? false) ||
        (t.original?.ja?.toLowerCase().includes(s) ?? false) ||
        (t.original?.en?.toLowerCase().includes(s) ?? false) ||
        (t.conceptName?.toLowerCase().includes(s) ?? false)
      );
    });
  }, [terms, q, lang]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="glass-pill inline-flex items-center gap-0.5 rounded-full p-1 text-xs" role="tablist" aria-label="索引视图切换">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "topics"}
            onClick={() => setTab("topics")}
            className={`inline-flex items-center rounded-full px-3.5 py-1.5 transition-colors ${tab === "topics" ? "pill-active" : "text-ink-2 hover:text-ink"}`}
          >
            <span>{conceptCount} 专题</span>
            <span aria-hidden className={`mx-2 inline-block h-2.5 w-px ${tab === "topics" ? "bg-current opacity-35" : "bg-border-2"}`} />
            <span>{questionCount} 问</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "terms"}
            onClick={() => setTab("terms")}
            className={`rounded-full px-3.5 py-1.5 transition-colors ${tab === "terms" ? "pill-active" : "text-ink-2 hover:text-ink"}`}
          >
            刑法术语辞典 ({terms.length})
          </button>
        </div>
      </div>

      {tab === "topics" ? (
        topicSlot
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-search flex w-full max-w-md items-center gap-2.5 rounded-2xl px-3.5 py-2">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
                <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
                <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                autoComplete="off"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="搜中文术语或德/日/英原词，如 Rechtsgut、排他的支配、自洗钱"
                aria-label="搜索刑法术语"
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
              {(
                [
                  ["all", `全部 ${terms.length}`],
                  ["de", `德语原词 (${counts.de})`],
                  ["ja", `日语原词 (${counts.ja})`],
                  ["en", `英语原词 (${counts.en})`],
                ] as [LangFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLang(id)}
                  className={`rounded-full px-3 py-1 transition-colors ${lang === id ? "pill-active" : "text-ink-2 hover:text-ink"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <span className="font-mono text-xs tabular-nums text-ink-3">
              {filtered.length} / {terms.length}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="card p-6 text-center text-sm text-ink-3">
              没有匹配的术语。
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setLang("all");
                }}
                className="link ml-2"
              >
                重置筛选
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                {(termsExpanded || q.trim().length > 0 || lang !== "all" ? filtered : filtered.slice(0, TERMS_DEFAULT_CAP)).map((t) => {
                  const origs: [string, string][] = [
                    ...(t.original?.de ? ([["德", t.original.de]] as [string, string][]) : []),
                    ...(t.original?.ja ? ([["日", t.original.ja]] as [string, string][]) : []),
                    ...(t.original?.en ? ([["英", t.original.en]] as [string, string][]) : []),
                  ];
                  return (
                    <article key={t.id} className="card p-4.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="font-serif text-base font-bold text-ink">{t.term}</h2>
                        {t.conceptId && t.conceptName && (
                          <Link href={`/concept/${t.conceptId}/`} prefetch={false} className="link text-xs">
                            {t.conceptName} →
                          </Link>
                        )}
                      </div>
                      {origs.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[11px] text-ink-3">
                          {origs.map(([langLabel, word]) => (
                            <span key={`${langLabel}-${word}`} className="inline-flex items-center rounded bg-surface-2 px-2 py-0.5">
                              <span className="font-sans text-ink-3">{langLabel}</span>
                              <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2" />
                              <span className="text-ink-2">{word}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink">{t.short}</p>
                      <p className="mt-1.5 text-sm leading-[1.85] text-ink-2">{t.definition}</p>
                    </article>
                  );
                })}
              </div>
              {!termsExpanded && q.trim().length === 0 && lang === "all" && filtered.length > TERMS_DEFAULT_CAP && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setTermsExpanded(true)}
                    className="glass-pill rounded-full px-5 py-2 text-xs text-ink-2 transition-colors hover:text-ink"
                  >
                    展开其余 {filtered.length - TERMS_DEFAULT_CAP} 条刑法术语（共 {filtered.length} 条）
                  </button>
                </div>
              )}
              {termsExpanded && q.trim().length === 0 && lang === "all" && filtered.length > TERMS_DEFAULT_CAP && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setTermsExpanded(false)}
                    className="glass-pill rounded-full px-4 py-1.5 text-xs text-ink-3 transition-colors hover:text-ink"
                  >
                    收起至前 {TERMS_DEFAULT_CAP} 条术语
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
