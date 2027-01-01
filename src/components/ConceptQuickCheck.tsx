"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { allQuizItems, QUIZ_KIND_LABEL, type QuizItem } from "@/lib/quiz";
import { pickDueQueue, previewSrsIntervals, readSrsStore, scheduleSrsCard, writeSrsStore, type SrsRating, type SrsStore } from "@/lib/srs";
import { useBundleIndex } from "./QuestionWorkbench";
import { BundleGate } from "./useBundle";
import { InlineRich } from "./RichText";
import { IconCheck, IconX } from "./icons";

const ROADMAP_KEY = "fm-roadmap-done";

const RATINGS: { rating: SrsRating; label: string }[] = [
  { rating: 1, label: "重来" },
  { rating: 2, label: "模糊" },
  { rating: 3, label: "熟练" },
  { rating: 4, label: "精通" },
];

export default function ConceptQuickCheck({
  conceptId,
  conceptName,
  questionIds,
}: {
  conceptId: string;
  conceptName: string;
  questionIds: string[];
}) {
  return (
    <BundleGate>
      {(b) => (
        <ConceptQuickCheckInner
          bundle={b}
          conceptId={conceptId}
          conceptName={conceptName}
          questionIds={questionIds}
        />
      )}
    </BundleGate>
  );
}

function ConceptQuickCheckInner({
  bundle,
  conceptId,
  conceptName,
  questionIds,
}: {
  bundle: Parameters<typeof useBundleIndex>[0];
  conceptId: string;
  conceptName: string;
  questionIds: string[];
}) {
  const ix = useBundleIndex(bundle);
  const qSet = useMemo(() => new Set(questionIds), [questionIds]);

  const pool = useMemo(() => {
    const all = allQuizItems(ix);
    return all.filter((it) => it.questions.some((q) => qSet.has(q)));
  }, [ix, qSet]);

  const [srs, setSrs] = useState<SrsStore>({});
  const [round, setRound] = useState<QuizItem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [markedDone, setMarkedDone] = useState(false);

  useEffect(() => {
    setSrs(readSrsStore());
    try {
      const raw = localStorage.getItem(ROADMAP_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.includes(conceptId)) setMarkedDone(true);
      }
    } catch {
      /* ignore */
    }
  }, [conceptId]);

  const start = () => {
    const picked = pickDueQueue(pool, readSrsStore(), Math.min(5, pool.length), Date.now());
    setRound(picked);
    setIdx(0);
    setChosen(null);
    setResults([]);
  };

  const rateAndNext = (item: QuizItem, rating: SrsRating) => {
    const nextStore: SrsStore = {
      ...srs,
      [item.id]: scheduleSrsCard(srs[item.id], item.id, rating, Date.now(), item.area),
    };
    setSrs(nextStore);
    writeSrsStore(nextStore);
    setIdx((n) => n + 1);
    setChosen(null);
  };

  const markConceptMastered = () => {
    try {
      const raw = localStorage.getItem(ROADMAP_KEY);
      const arr: string[] = raw ? JSON.parse(raw) : [];
      if (!arr.includes(conceptId)) arr.push(conceptId);
      localStorage.setItem(ROADMAP_KEY, JSON.stringify(arr));
      setMarkedDone(true);
    } catch {
      /* ignore */
    }
  };

  // 键盘快捷键：答题前 1-4 选选项；答后 1-4 标记 FSRS 掌握度并进入下一题
  useEffect(() => {
    if (!round || idx >= round.length) return;
    const cur = round[idx];
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        if (chosen === null) {
          const opt = cur.options[num - 1];
          if (opt) {
            e.preventDefault();
            setChosen(opt.id);
            setResults((r) => [...r, opt.id === cur.correct]);
          }
        } else {
          const r = RATINGS[num - 1];
          if (r) {
            e.preventDefault();
            const nextStore: SrsStore = {
              ...srs,
              [cur.id]: scheduleSrsCard(srs[cur.id], cur.id, r.rating, Date.now(), cur.area),
            };
            setSrs(nextStore);
            writeSrsStore(nextStore);
            setIdx((n) => n + 1);
            setChosen(null);
          }
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, idx, chosen, srs]);

  if (pool.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 text-sm text-ink-2">
        本专题暂未生成推演自测题，你可以前往{" "}
        <Link href="/practice/" className="link">
          综合检验
        </Link>{" "}
        或{" "}
        <Link href="/ask/" className="link">
          追问台
        </Link>{" "}
        展开推演。
      </div>
    );
  }

  if (!round) {
    return (
      <div className="glass-card space-y-4 rounded-2xl p-6">
        <div className="inline-flex items-center text-xs text-ink-3">
          <span>随堂微测</span>
          <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
          <span>检验「{conceptName}」是否真正掌握</span>
        </div>
        <p className="text-sm leading-relaxed text-ink-2">
          从本专题的 {pool.length} 道推演题中优先抽取 {Math.min(5, pool.length)} 道。作答结果自动计入 FSRS 遗忘曲线，与顶栏「检验」完全同步。
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="button" onClick={start} className="btn btn-primary !rounded-full !px-5">
            开始随堂检验
          </button>
          <Link href="/practice/" className="text-xs text-ink-3 hover:text-ink hover:underline">
            前往跨专题综合检验 →
          </Link>
        </div>
      </div>
    );
  }

  if (idx >= round.length) {
    const okCount = results.filter(Boolean).length;
    const passed = round.length > 0 && okCount / round.length >= 0.8;
    return (
      <div className="glass-card space-y-4 rounded-2xl p-6">
        <div className="text-xs text-ink-3">本专题随堂检验完成</div>
        <h3 className="font-serif text-2xl font-normal text-ink">
          答对 {okCount} / {round.length}
        </h3>
        <ul className="space-y-2 text-sm">
          {round.map((it, k) => (
            <li key={it.id} className="flex items-start gap-2">
              <span className="mt-0.5 text-ink-2">{results[k] ? <IconCheck size={15} /> : <IconX size={15} />}</span>
              <Link href={it.links[0].href} className="hover:underline">
                {it.prompt}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <button type="button" onClick={start} className="btn btn-primary !rounded-full !px-4">
            再测一组
          </button>
          {passed && !markedDone && (
            <button type="button" onClick={markConceptMastered} className="glass-pill rounded-full px-4 py-1.5 text-xs text-ink">
              在「循序」路线中标为已学
            </button>
          )}
          {markedDone && <span className="text-xs text-ink-3">已在「循序」路线中标为已学</span>}
        </div>
      </div>
    );
  }

  const it = round[idx];
  const answered = chosen !== null;
  const ok = chosen === it.correct;
  const previews = answered ? previewSrsIntervals(srs[it.id], it.id) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-ink-3">
        <span className="font-mono tabular-nums">
          第 {idx + 1} / {round.length} 题
        </span>
        <span className="chip">{QUIZ_KIND_LABEL[it.kind]}</span>
      </div>
      {it.context && <p className="text-sm text-ink-3">{it.context}</p>}
      <h3 className="font-serif text-xl font-normal leading-snug text-ink">{it.prompt}</h3>
      <ul className="space-y-2" role="list">
        {it.options.map((o) => {
          const isCorrect = o.id === it.correct;
          const isChosen = o.id === chosen;
          const style = answered
            ? isCorrect
              ? { borderColor: "var(--status-good)", background: "var(--status-good-soft)" }
              : isChosen
                ? { borderColor: "var(--status-serious)", background: "var(--status-serious-soft)" }
                : undefined
            : undefined;
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={answered}
                onClick={() => {
                  setChosen(o.id);
                  setResults((r) => [...r, o.id === it.correct]);
                }}
                className="flex w-full items-start gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-left font-serif transition-colors hover:bg-surface-2 disabled:cursor-default"
                style={style}
              >
                <span aria-hidden className="w-4 shrink-0 text-ink-3">
                  {answered && isCorrect ? <IconCheck size={15} /> : answered && isChosen ? <IconX size={15} /> : null}
                </span>
                {o.label}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && previews && (
        <div className="glass-card space-y-3 rounded-2xl p-5 text-sm">
          <div className="font-medium">{ok ? "推演正确" : "推演有偏差"}</div>
          <ol className="space-y-1 text-ink-2">
            {it.explain.map((e, k) => (
              <li key={k}>
                <InlineRich text={e} ix={ix} />
              </li>
            ))}
          </ol>
          <div className="border-t border-border pt-3">
            <div className="mb-2 text-xs text-ink-3">标记掌握程度并进入下一题</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RATINGS.map((r) => (
                <button
                  key={r.rating}
                  type="button"
                  onClick={() => rateAndNext(it, r.rating)}
                  className="glass-pill flex flex-col items-center rounded-xl px-3 py-2 text-center hover:border-border-2"
                >
                  <span className="font-medium text-ink">{r.label}</span>
                  <span className="mt-0.5 font-mono text-[10px] text-ink-3">{previews[r.rating]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
