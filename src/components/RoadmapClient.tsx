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
  const [srsDue, setSrsDue] = useState(0);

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

  const visibleStages = activeStage === "all" ? stages : stages.filter((s) => s.id === activeStage);

  return (
    <div className="space-y-10">
      {/* 顶部总进度与下一站推荐 */}
      <section className="glass-card rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs text-ink-3">修炼进度（自动保存在本地浏览器）</div>
            <div className="mt-1.5 flex items-baseline gap-3">
              <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                {hydrated ? completedCount : 0}
              </span>
              <span className="font-mono text-sm tabular-nums text-ink-3">/ {totalConcepts} 专题</span>
              <span className="font-mono text-xs tabular-nums text-ink-2">{hydrated ? overallPct : 0}%</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-3 font-mono tabular-nums">
            <span>{stats.questions} 问题</span>
            <span>{stats.theories} 学说</span>
            <span>{stats.scholars} 学者</span>
            <span>{stats.crimes} 罪名</span>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  "jusradix-master-roadmap.md",
                  buildObsidianRoadmapMd(stages, done),
                  "text/markdown;charset=utf-8",
                )
              }
              className="rounded-full border border-border px-2.5 py-0.5 font-sans text-ink-2 transition-colors hover:border-border-2 hover:text-ink"
            >
              导出 Obsidian 路线
            </button>
            {hydrated && srsDue > 0 && (
              <Link
                href="/practice/"
                className="rounded-full bg-accent px-2.5 py-0.5 font-sans font-medium text-[var(--primary-ink)]"
              >
                {srsDue} 题待复习
              </Link>
            )}
            {hydrated && completedCount > 0 && (
              <button
                type="button"
                onClick={() => persist(new Set())}
                className="ml-1 rounded-full border border-border px-2.5 py-0.5 font-sans text-ink-3 transition-colors hover:border-border-2 hover:text-ink"
              >
                重置进度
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
              <div className="text-xs text-ink-3">
                下一站推荐 &nbsp; {nextRecommended.stage.subtitle} {nextRecommended.stage.title}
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
                标为已修
              </button>
              <Link href={`/concept/${nextRecommended.concept.id}/`} className="btn btn-primary !rounded-full !px-4 !py-1.5 text-xs">
                进入研读
              </Link>
            </div>
          </div>
        ) : hydrated ? (
          <div className="mt-5 border-t border-border pt-4 text-sm text-ink-2">
            全部 {totalConcepts} 个核心专题均已修习完毕，前往{" "}
            <Link href="/practice/" className="link">
              学说推演练习
            </Link>{" "}
            或{" "}
            <Link href="/case/" className="link">
              案例争点解剖
            </Link>{" "}
            检验功力。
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
            全部五境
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

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-2 select-none">
          <input
            type="checkbox"
            checked={onlyTodo}
            onChange={(e) => setOnlyTodo(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-border accent-[var(--accent)]"
          />
          仅看未修专题
        </label>
      </div>

      {/* 各阶段详细卡片 */}
      <div className="space-y-12">
        {visibleStages.map((s) => {
          const sDone = s.concepts.filter((c) => done.has(c.id)).length;
          const sPct = s.concepts.length > 0 ? Math.round((sDone / s.concepts.length) * 100) : 0;
          const allDone = s.concepts.length > 0 && sDone === s.concepts.length;
          const list = onlyTodo ? s.concepts.filter((c) => !done.has(c.id)) : s.concepts;

          return (
            <section key={s.id} className="space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs tabular-nums text-ink-3">{s.num}</span>
                    <span className="text-xs text-ink-3">{s.subtitle}</span>
                    <h2 className="font-serif text-xl font-bold text-ink">{s.title}</h2>
                  </div>
                  <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-ink-2">{s.goal}</p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono tabular-nums text-ink-3">
                    {hydrated ? sDone : 0} / {s.concepts.length} ({hydrated ? sPct : 0}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleStageAll(s)}
                    className="rounded-full border border-border px-2.5 py-0.5 text-ink-3 transition-colors hover:border-border-2 hover:text-ink"
                  >
                    {allDone ? "取消本境" : "本境全标已修"}
                  </button>
                </div>
              </div>

              {/* 专题网格 */}
              {list.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((c) => {
                    const checked = hydrated && done.has(c.id);
                    return (
                      <div
                        key={c.id}
                        className={`glass-card group flex items-start gap-3 rounded-xl px-3.5 py-3 transition-opacity ${
                          checked ? "opacity-65" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleConcept(c.id)}
                          aria-pressed={checked}
                          aria-label={checked ? `取消标记 ${c.name}` : `标记已修 ${c.name}`}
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
                              className={`font-serif text-[15px] font-medium text-ink group-hover:underline underline-offset-4 ${
                                checked ? "line-through decoration-ink-3" : ""
                              }`}
                            >
                              {c.name}
                            </Link>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-3">
                              {c.questionCount} 问
                            </span>
                          </div>
                          {c.summary && (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-3">{c.summary}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-ink-3">
                  本境所有专题均已修习完成
                </div>
              )}

              {/* 本境配套学术光谱与经典对话 */}
              {(s.spectra.length > 0 || s.dialogues.length > 0) && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  {s.spectra.map((sp) => (
                    <Link
                      key={sp.id}
                      href={`/spectrum/${sp.id}/`}
                      className="glass-pill rounded-full px-3 py-1 text-ink-2 hover:text-ink"
                    >
                      光谱 {sp.title}
                    </Link>
                  ))}
                  {s.dialogues.map((d) => (
                    <Link
                      key={d.id}
                      href={`/concept/${d.conceptId}/`}
                      className="glass-pill rounded-full px-3 py-1 text-ink-2 hover:text-ink"
                    >
                      对话 {d.title}
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* 底部实战验收入口 */}
      <section className="grid gap-4 border-t border-border pt-10 sm:grid-cols-3">
        <Link href="/lens/" className="glass-card rounded-xl p-5 transition-transform hover:-translate-y-0.5">
          <div className="font-serif text-base font-semibold text-ink">根据论透镜</div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
            任选 {stats.theories} 个核心学说阵营之一，观察它如何在 {stats.questions} 道问题中推演出一套自洽结论。
          </p>
        </Link>
        <Link href="/practice/" className="glass-card rounded-xl p-5 transition-transform hover:-translate-y-0.5">
          <div className="font-serif text-base font-semibold text-ink">学说推演自测</div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
            隐去结论自行推演立场，把被动记忆转化为真正的教义学推理肌肉。
          </p>
        </Link>
        <Link href="/case/" className="glass-card rounded-xl p-5 transition-transform hover:-translate-y-0.5">
          <div className="font-serif text-base font-semibold text-ink">实战案情解剖</div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
            输入真实疑难案情，让系统定位争点并对照结果无价值、行为无价值与客观归责各说。
          </p>
        </Link>
      </section>
    </div>
  );
}
