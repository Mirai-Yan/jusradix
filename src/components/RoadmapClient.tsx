"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildObsidianRoadmapMd, downloadTextFile } from "@/lib/export-notes";
import { readSrsStore } from "@/lib/srs";

export type RoadmapConceptItem = {
  id: string;
  name: string;
  foundation: boolean;
  questionCount: number;
  summary: string;
};

export type RoadmapSpectrumLink = {
  id: string;
  title: string;
};

export type RoadmapDialogueLink = {
  id: string;
  title: string;
  conceptId: string;
};

export type RoadmapStageData = {
  id: string;
  num: string;
  title: string;
  subtitle: string;
  goal: string;
  primaryArea?: string;
  concepts: RoadmapConceptItem[];
  spectra: RoadmapSpectrumLink[];
  dialogues: RoadmapDialogueLink[];
};

const STORAGE_KEY = "fm-roadmap-done";

export default function RoadmapClient({
  stages,
  stats,
}: {
  stages: RoadmapStageData[];
  stats: { concepts: number; questions: number; theories: number; scholars: number; crimes: number };
}) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);
  const [activeStage, setActiveStage] = useState<string>("all");
  const [onlyTodo, setOnlyTodo] = useState(false);
  const [query, setQuery] = useState("");
  const [expandedSpectra, setExpandedSpectra] = useState<Set<string>>(new Set());
  const [expandedDialogues, setExpandedDialogues] = useState<Set<string>>(new Set());
  const [srsDue, setSrsDue] = useState(0);

  const toggleSpectrumExpand = (stageId: string) => {
    setExpandedSpectra((prev) => {
      const next = new Set(prev);
      if (next.has(stageId)) next.delete(stageId);
      else next.add(stageId);
      return next;
    });
  };

  const toggleDialogueExpand = (stageId: string) => {
    setExpandedDialogues((prev) => {
      const next = new Set(prev);
      if (next.has(stageId)) next.delete(stageId);
      else next.add(stageId);
      return next;
    });
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) setDone(new Set(arr.filter((x) => typeof x === "string")));
      }
      const srs = readSrsStore();
      const now = Date.now();
      setSrsDue(Object.values(srs).filter((c) => c.due <= now).length);
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  const persist = (next: Set<string>) => {
    setDone(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
    } catch {
      // ignore storage errors
    }
  };

  const toggleConcept = (id: string) => {
    const next = new Set(done);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    persist(next);
  };

  const toggleStageAll = (stage: RoadmapStageData) => {
    const allDone = stage.concepts.every((c) => done.has(c.id));
    const next = new Set(done);
    for (const c of stage.concepts) {
      if (allDone) next.delete(c.id);
      else next.add(c.id);
    }
    persist(next);
  };

  const totalConcepts = useMemo(() => stages.reduce((acc, s) => acc + s.concepts.length, 0), [stages]);
  const completedCount = useMemo(
    () => stages.reduce((acc, s) => acc + s.concepts.filter((c) => done.has(c.id)).length, 0),
    [stages, done],
  );
  const overallPct = totalConcepts > 0 ? Math.round((completedCount / totalConcepts) * 100) : 0;

  const nextRecommended = useMemo(() => {
    for (const s of stages) {
      for (const c of s.concepts) {
        if (!done.has(c.id)) return { stage: s, concept: c };
      }
    }
    return null;
  }, [stages, done]);

  const normQuery = query.trim().toLowerCase();
  const visibleStages = useMemo(() => {
    const base = activeStage === "all" ? stages : stages.filter((s) => s.id === activeStage);
    if (!normQuery) return base;
    return base
      .map((s) => ({
        ...s,
        concepts: s.concepts.filter(
          (c) =>
            c.name.toLowerCase().includes(normQuery) ||
            c.summary.toLowerCase().includes(normQuery) ||
            s.title.toLowerCase().includes(normQuery),
        ),
      }))
      .filter((s) => s.concepts.length > 0);
  }, [stages, activeStage, normQuery]);

  return (
    <div className="space-y-10">
      {/* 顶部总进度与下一站推荐 */}
      <section className="glass-card rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs text-ink-3">学习进度（自动保存在本地浏览器）</div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                {hydrated ? completedCount : 0}
              </span>
              <span className="font-mono text-sm tabular-nums text-ink-3">/ {totalConcepts} 专题</span>
              <span className="font-mono text-xs tabular-nums text-ink-2">{hydrated ? overallPct : 0}%</span>
              <span className="hidden text-xs text-ink-3 sm:inline-flex sm:items-center">
                <span aria-hidden className="mr-3 inline-block h-3 w-px bg-border-2" />
                {stats.questions} 核心问题
                <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                {stats.crimes} 分则罪名
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-3">
            <Link
              href="/system/"
              className="rounded-full border border-border px-3 py-1 text-ink-2 transition-colors hover:border-border-2 hover:text-ink"
            >
              阶层知识树 →
            </Link>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  "jusradix-master-roadmap.md",
                  buildObsidianRoadmapMd(stages, done),
                  "text/markdown;charset=utf-8",
                )
              }
              className="rounded-full border border-border px-3 py-1 text-ink-2 transition-colors hover:border-border-2 hover:text-ink"
            >
              导出路线
            </button>
            {hydrated && srsDue > 0 && (
              <Link
                href="/practice/"
                className="rounded-full bg-accent px-3 py-1 font-medium text-[var(--primary-ink)]"
              >
                {srsDue} 题待复习
              </Link>
            )}
            {hydrated && completedCount > 0 && (
              <button
                type="button"
                onClick={() => persist(new Set())}
                className="rounded-full border border-border px-3 py-1 text-ink-3 transition-colors hover:border-border-2 hover:text-ink"
              >
                重置
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${hydrated ? overallPct : 0}%` }}
          />
        </div>

        {/* 下一站推荐 */}
        {hydrated && nextRecommended ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
                <span>下一站推荐</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span>{nextRecommended.stage.subtitle} {nextRecommended.stage.title}</span>
              </div>
              <Link
                href={`/concept/${nextRecommended.concept.id}/`}
                className="mt-1 inline-block font-serif text-base font-semibold text-ink hover:underline underline-offset-4"
              >
                {nextRecommended.concept.name}
              </Link>
              {nextRecommended.concept.summary && (
                <p className="mt-0.5 line-clamp-1 text-xs text-ink-2">{nextRecommended.concept.summary}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => toggleConcept(nextRecommended.concept.id)}
                className="glass-pill rounded-full px-3.5 py-1.5 text-xs text-ink-2 hover:text-ink"
              >
                标为已学
              </button>
              <Link href={`/concept/${nextRecommended.concept.id}/`} className="btn btn-primary !rounded-full !px-4 !py-1.5 text-xs">
                开始学习
              </Link>
            </div>
          </div>
        ) : hydrated ? (
          <div className="mt-5 border-t border-border pt-4 text-sm text-ink-2">
            全部 {totalConcepts} 个核心专题都已经学完，可以去{" "}
            <Link href="/practice/" className="link">
              学说推演检验
            </Link>{" "}
            或{" "}
            <Link href="/case/" className="link">
              案例分析
            </Link>{" "}
            测试掌握程度。
          </div>
        ) : null}
      </section>

      {/* 阶段切换条 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto text-xs">
          <button
            type="button"
            onClick={() => setActiveStage("all")}
            className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
              activeStage === "all"
                ? "bg-accent font-medium text-[var(--primary-ink)]"
                : "text-ink-2 hover:bg-accent-soft hover:text-ink"
            }`}
          >
            全部五部分
          </button>
          {stages.map((s) => {
            const on = activeStage === s.id;
            const sDone = s.concepts.filter((c) => done.has(c.id)).length;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveStage(s.id)}
                className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
                  on
                    ? "bg-accent font-medium text-[var(--primary-ink)]"
                    : "text-ink-2 hover:bg-accent-soft hover:text-ink"
                }`}
              >
                {s.num} {s.title}
                <span className={`ml-1.5 font-mono text-[11px] tabular-nums ${on ? "opacity-80" : "text-ink-3"}`}>
                  {hydrated ? sDone : 0}/{s.concepts.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-search flex w-56 items-center gap-2 rounded-2xl px-3 py-1.5 sm:w-64">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
              <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
              <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="筛选专题，如 正当防卫、共犯"
              aria-label="在学习路线中筛选专题"
              className="bare-input min-w-0 flex-1 text-xs text-ink placeholder:text-ink-3"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="rounded px-1 text-[11px] text-ink-3 hover:text-ink"
              >
                清空
              </button>
            )}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-2 select-none">
            <input
              type="checkbox"
              checked={onlyTodo}
              onChange={(e) => setOnlyTodo(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border accent-[var(--accent)]"
            />
            仅看未学专题
          </label>
        </div>
      </div>

      {/* 各阶段详细卡片 */}
      {visibleStages.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-ink-3">
          没有匹配「{query}」的路线专题。
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveStage("all");
              setOnlyTodo(false);
            }}
            className="link ml-2"
          >
            重置筛选
          </button>
        </div>
      ) : (
      <div className="space-y-14">
        {visibleStages.map((s, stageIdx) => {
          const sDone = s.concepts.filter((c) => done.has(c.id)).length;
          const sPct = s.concepts.length > 0 ? Math.round((sDone / s.concepts.length) * 100) : 0;
          const allDone = s.concepts.length > 0 && sDone === s.concepts.length;
          const list = onlyTodo ? s.concepts.filter((c) => !done.has(c.id)) : s.concepts;
          const showAllSp = expandedSpectra.has(s.id);
          const visibleSps = showAllSp ? s.spectra : s.spectra.slice(0, 6);
          const hiddenSpCount = Math.max(0, s.spectra.length - visibleSps.length);
          const showAllDlg = expandedDialogues.has(s.id);
          const visibleDlgs = showAllDlg ? s.dialogues : s.dialogues.slice(0, 4);
          const hiddenDlgCount = Math.max(0, s.dialogues.length - visibleDlgs.length);

          return (
            <section
              key={s.id}
              className={`space-y-6 ${stageIdx > 0 ? "border-t border-border/70 pt-10" : ""}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs tabular-nums text-ink-3">{s.num}</span>
                    <span aria-hidden className="h-3 w-px bg-border-2" />
                    <span className="text-xs text-ink-3">{s.subtitle}</span>
                    <h2 className="font-serif text-xl font-bold text-ink">{s.title}</h2>
                  </div>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">{s.goal}</p>
                </div>
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-mono tabular-nums text-ink-3">
                    {hydrated ? sDone : 0} / {s.concepts.length} ({hydrated ? sPct : 0}%)
                  </span>
                  {s.primaryArea && (
                    <Link
                      href={`/practice/?area=${s.primaryArea}`}
                      className="rounded-full border border-border px-3 py-1 text-ink-2 transition-colors hover:border-border-2 hover:text-ink"
                    >
                      测一测这部分 →
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleStageAll(s)}
                    className="rounded-full border border-border px-3 py-1 text-ink-3 transition-colors hover:border-border-2 hover:text-ink"
                  >
                    {allDone ? "取消已学标记" : "全部标为已学"}
                  </button>
                </div>
              </div>

              {/* 专题网格 */}
              {list.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((c) => {
                    const checked = hydrated && done.has(c.id);
                    return (
                      <div
                        key={c.id}
                        className={`glass-card group flex items-start gap-3 rounded-xl px-4 py-3.5 transition-opacity ${
                          checked ? "opacity-65" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleConcept(c.id)}
                          aria-pressed={checked}
                          aria-label={checked ? `取消标记 ${c.name}` : `标记已学 ${c.name}`}
                          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            checked
                              ? "border-accent bg-accent text-[var(--primary-ink)]"
                              : "border-border-2 bg-transparent hover:border-ink"
                          }`}
                        >
                          {checked && (
                            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden>
                              <path
                                d="M2.5 6.2L5 8.6L9.5 3.6"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <Link
                              href={`/concept/${c.id}/`}
                              className={`font-serif text-[15px] font-medium leading-snug text-ink group-hover:underline underline-offset-4 ${
                                checked ? "line-through decoration-ink-3" : ""
                              }`}
                            >
                              {c.name}
                            </Link>
                            <span className="inline-flex shrink-0 items-center font-mono text-[11px] tabular-nums text-ink-3">
                              {c.foundation && (
                                <>
                                  <span className="font-sans text-ink-2">根基</span>
                                  <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2" />
                                </>
                              )}
                              {c.questionCount} 问
                            </span>
                          </div>
                          {c.summary && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-2">{c.summary}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-ink-3">
                  这一部分的专题都已经学完
                </div>
              )}

              {/* 这一部分对应的学术光谱与学者对话（分行舒展排布，竖线隔开标签与标题，长列表按需展开） */}
              {(s.spectra.length > 0 || s.dialogues.length > 0) && (
                <div className="space-y-3 rounded-xl border border-border/70 bg-surface-2/40 px-4 py-3.5 text-xs">
                  {s.spectra.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {visibleSps.map((sp) => (
                        <Link
                          key={sp.id}
                          href={`/spectrum/${sp.id}/`}
                          className="glass-pill inline-flex items-center rounded-full px-3 py-1 text-ink-2 transition-colors hover:text-ink"
                        >
                          <span className="shrink-0 text-ink-3">光谱</span>
                          <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                          <span className="text-ink">{sp.title}</span>
                        </Link>
                      ))}
                      {hiddenSpCount > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleSpectrumExpand(s.id)}
                          className="rounded-full border border-dashed border-border-2 px-3 py-1 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
                        >
                          展开其余 {hiddenSpCount} 张光谱
                        </button>
                      )}
                      {showAllSp && s.spectra.length > 6 && (
                        <button
                          type="button"
                          onClick={() => toggleSpectrumExpand(s.id)}
                          className="rounded-full border border-border px-3 py-1 text-ink-3 transition-colors hover:text-ink"
                        >
                          收起部分光谱
                        </button>
                      )}
                    </div>
                  )}
                  {s.dialogues.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {visibleDlgs.map((d) => (
                        <Link
                          key={d.id}
                          href={`/concept/${d.conceptId}/?tab=debate`}
                          className="glass-pill inline-flex items-center rounded-full px-3 py-1 text-ink-2 transition-colors hover:text-ink"
                        >
                          <span className="shrink-0 text-ink-3">对话</span>
                          <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                          <span className="text-ink">{d.title}</span>
                        </Link>
                      ))}
                      {hiddenDlgCount > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleDialogueExpand(s.id)}
                          className="rounded-full border border-dashed border-border-2 px-3 py-1 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
                        >
                          展开其余 {hiddenDlgCount} 场对话
                        </button>
                      )}
                      {showAllDlg && s.dialogues.length > 4 && (
                        <button
                          type="button"
                          onClick={() => toggleDialogueExpand(s.id)}
                          className="rounded-full border border-border px-3 py-1 text-ink-3 transition-colors hover:text-ink"
                        >
                          收起部分对话
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
      )}
    </div>
  );
}
