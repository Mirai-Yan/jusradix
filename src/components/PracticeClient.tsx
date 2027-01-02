"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Bundle } from "@/lib/bundle";
import { allQuizItems, filterQuiz, pickQuiz, QUIZ_KIND_LABEL, type QuizItem, type QuizKind } from "@/lib/quiz";
import { AREA_LABEL, AREA_ORDER, type Area } from "@/lib/schema";
import { readLocal, setSynced, SYNC_EVENT } from "@/lib/account";
import {
  buildAreaHeatmap,
  countDue,
  pickDueQueue,
  pickWeakQueue,
  previewSrsIntervals,
  readSrsStore,
  scheduleSrsCard,
  writeSrsStore,
  type SrsRating,
  type SrsStore,
} from "@/lib/srs";
import { buildAnkiTsv, buildObsidianQuizMd, downloadTextFile } from "@/lib/export-notes";
import { useBundleIndex } from "./QuestionWorkbench";
import { BundleGate } from "./useBundle";
import GlassSelect from "./GlassSelect";
import { InlineRich } from "./RichText";
import { IconCheck, IconX } from "./icons";

const LEGACY_STORE = "crimlaw-practice";

export type PracticeStats = { answered: number; correct: number; byArea: Record<string, { answered: number; correct: number }> };
type PracticeMode = "srs" | "weak" | "random";

export function readStats(): PracticeStats {
  const synced = readLocal<PracticeStats>("practice")?.value;
  if (synced && typeof synced.answered === "number") return synced;
  try {
    const s = JSON.parse(localStorage.getItem(LEGACY_STORE) ?? "");
    if (s && typeof s.answered === "number") return s;
  } catch {
    /* 没有记录或无法读取 */
  }
  return { answered: 0, correct: 0, byArea: {} };
}

function record(item: QuizItem, ok: boolean) {
  try {
    const s = readStats();
    s.answered++;
    if (ok) s.correct++;
    const k = item.area ?? "other";
    const a = (s.byArea[k] ??= { answered: 0, correct: 0 });
    a.answered++;
    if (ok) a.correct++;
    setSynced("practice", s);
  } catch {
    /* 无法保存时只是不记录进度 */
  }
}

const RATING_LABELS: { rating: SrsRating; label: string }[] = [
  { rating: 1, label: "重来" },
  { rating: 2, label: "模糊" },
  { rating: 3, label: "熟练" },
  { rating: 4, label: "精通" },
];

export default function PracticeClient({ bundle }: { bundle?: Bundle }) {
  return <BundleGate initial={bundle}>{(b) => <PracticeClientInner bundle={b} />}</BundleGate>;
}

function PracticeClientInner({ bundle }: { bundle: Bundle }) {
  const ix = useBundleIndex(bundle);
  const all = useMemo(() => allQuizItems(ix), [ix]);
  const [area, setArea] = useState<Area | "all">("all");
  const [foundation, setFoundation] = useState<string>("all");
  const [kind, setKind] = useState<QuizKind | "all">("all");
  const [showCustom, setShowCustom] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [round, setRound] = useState<QuizItem[] | null>(null);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [rated, setRated] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [stats, setStats] = useState<PracticeStats | null>(null);
  const [srs, setSrs] = useState<SrsStore>({});
  const [nowTs, setNowTs] = useState<number>(0);

  // 支持从「循序」路线带 ?area=xxx 或从「阶层树」带 ?kind=system-tier 一键验收
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const a = sp.get("area");
      const k = sp.get("kind") as QuizKind | null;
      if (a && AREA_ORDER.includes(a as Area)) {
        setArea(a as Area);
        setShowCustom(true);
      }
      if (k && k in QUIZ_KIND_LABEL) {
        setKind(k);
        setShowCustom(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setStats(readStats());
    setSrs(readSrsStore());
    setNowTs(Date.now());
  }, [round, i]);

  useEffect(() => {
    const on = (e: Event) => (e as CustomEvent).detail?.key === "practice" && setStats(readStats());
    window.addEventListener(SYNC_EVENT, on);
    return () => window.removeEventListener(SYNC_EVENT, on);
  }, []);

  const pool = useMemo(
    () =>
      filterQuiz(all, {
        area,
        foundation,
        kinds: kind === "all" ? undefined : [kind],
        verifiedOnly: false,
      }),
    [all, area, foundation, kind],
  );
  const foundations = useMemo(() => [...new Set(ix.db.theories.map((t) => t.question))], [ix.db.theories]);
  const dueCount = useMemo(() => (nowTs ? countDue(all, srs, nowTs) : 0), [all, srs, nowTs]);
  const heatmap = useMemo(
    () => buildAreaHeatmap(all, srs, stats?.byArea ?? {}, nowTs || Date.now()),
    [all, srs, stats, nowTs],
  );

  const startWith = (useMode: PracticeMode, customArea?: Area | "all") => {
    const targetArea = customArea ?? area;
    if (customArea !== undefined) setArea(customArea);
    const targetPool = filterQuiz(all, {
      area: targetArea,
      foundation,
      kinds: customArea === undefined && kind !== "all" ? [kind] : undefined,
      verifiedOnly: false,
    });
    const now = Date.now();
    const nextRound =
      useMode === "srs"
        ? pickDueQueue(targetPool, srs, 10, now)
        : useMode === "weak"
          ? pickWeakQueue(targetPool, srs, 10)
          : pickQuiz(targetPool, 10, now & 0xffffffff);
    setRound(nextRound);
    setI(0);
    setChosen(null);
    setRated(false);
    setResults([]);
  };

  const commitRating = (item: QuizItem, rating: SrsRating) => {
    const now = Date.now();
    const nextStore: SrsStore = {
      ...srs,
      [item.id]: scheduleSrsCard(srs[item.id], item.id, rating, now, item.area),
    };
    setSrs(nextStore);
    writeSrsStore(nextStore);
    setRated(true);
  };

  const advance = (item: QuizItem, wasCorrect: boolean) => {
    if (!rated) commitRating(item, wasCorrect ? 3 : 1);
    setI((prev) => prev + 1);
    setChosen(null);
    setRated(false);
  };

  // 键盘快捷键：答题前 1-4 选选项；答题后 1-4 选 FSRS 熟练度，Enter/Space 下一题
  useEffect(() => {
    if (!round || i >= round.length) return;
    const cur = round[i];
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (chosen === null) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < cur.options.length) {
          e.preventDefault();
          const opt = cur.options[idx];
          setChosen(opt.id);
          const good = opt.id === cur.correct;
          setResults((r) => [...r, good]);
          record(cur, good);
        }
      } else {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          const good = chosen === cur.correct;
          const now = Date.now();
          if (!rated) {
            const nextStore: SrsStore = {
              ...srs,
              [cur.id]: scheduleSrsCard(srs[cur.id], cur.id, good ? 3 : 1, now, cur.area),
            };
            setSrs(nextStore);
            writeSrsStore(nextStore);
          }
          setI((prev) => prev + 1);
          setChosen(null);
          setRated(false);
        } else if (["1", "2", "3", "4"].includes(e.key)) {
          e.preventDefault();
          const rVal = Number(e.key) as SrsRating;
          const now = Date.now();
          const nextStore: SrsStore = {
            ...srs,
            [cur.id]: scheduleSrsCard(srs[cur.id], cur.id, rVal, now, cur.area),
          };
          setSrs(nextStore);
          writeSrsStore(nextStore);
          setI((prev) => prev + 1);
          setChosen(null);
          setRated(false);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, i, chosen, rated, srs]);

  if (!round)
    return (
      <div className="space-y-8">
        {/* 极简三张验收卡：直接点击开测，零多余控件 */}
        <section className="grid gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => startWith("srs", "all")}
            className="glass-card group flex flex-col justify-between rounded-2xl p-6 text-left transition-transform hover:-translate-y-0.5"
          >
            <div>
              <div className="flex items-center justify-between font-mono text-xs text-ink-3">
                <span>01</span>
                <span>{dueCount > 0 ? `${dueCount} 题到期` : "FSRS 排程"}</span>
              </div>
              <div className="mt-3 font-serif text-xl font-normal text-ink group-hover:underline underline-offset-4">
                今日待复习
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-2">
                按遗忘曲线自动挑出快要忘掉的推演题，每组 10 题，保持长期记忆不生锈。
              </p>
            </div>
            <div className="mt-5 text-xs font-medium text-ink">立即开始 →</div>
          </button>

          <button
            type="button"
            onClick={() => startWith("weak", "all")}
            className="glass-card group flex flex-col justify-between rounded-2xl p-6 text-left transition-transform hover:-translate-y-0.5"
          >
            <div>
              <div className="flex items-center justify-between font-mono text-xs text-ink-3">
                <span>02</span>
                <span>易错优先</span>
              </div>
              <div className="mt-3 font-serif text-xl font-normal text-ink group-hover:underline underline-offset-4">
                专攻薄弱处
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-2">
                专门把答错过、回忆模糊的高难争点拎出来反复打磨，补齐体系短板。
              </p>
            </div>
            <div className="mt-5 text-xs font-medium text-ink">直击薄弱 →</div>
          </button>

          <button
            type="button"
            onClick={() => setShowCustom((v) => !v)}
            className="glass-card group flex flex-col justify-between rounded-2xl p-6 text-left transition-transform hover:-translate-y-0.5"
          >
            <div>
              <div className="flex items-center justify-between font-mono text-xs text-ink-3">
                <span>03</span>
                <span>{all.length} 题库</span>
              </div>
              <div className="mt-3 font-serif text-xl font-normal text-ink group-hover:underline underline-offset-4">
                按卷抽测与导出
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-2">
                指定某一分卷或根据论学说抽题验收，并可一键导出 Anki 卡片或 Obsidian 笔记。
              </p>
            </div>
            <div className="mt-5 text-xs font-medium text-ink">{showCustom ? "收起筛选" : "展开范围 →"}</div>
          </button>
        </section>

        {/* 按需展开的自定义范围与导出 */}
        {showCustom && (
          <section className="glass-card space-y-4 rounded-2xl p-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex min-w-0 max-w-full items-center gap-2 text-sm">
                <span className="shrink-0 text-ink-2">体系分卷</span>
                <GlassSelect
                  value={area}
                  onChange={(v) => setArea(v as Area | "all")}
                  ariaLabel="体系分卷"
                  options={[
                    { value: "all", label: "全部" },
                    ...AREA_ORDER.map((a) => ({ value: a, label: AREA_LABEL[a] })),
                  ]}
                />
              </div>
              <div className="flex min-w-0 max-w-full items-center gap-2 text-sm">
                <span className="shrink-0 text-ink-2">根据论</span>
                <GlassSelect
                  value={foundation}
                  onChange={(v) => setFoundation(v)}
                  ariaLabel="根据论"
                  options={[
                    { value: "all", label: "不限" },
                    ...foundations.map((q) => ({ value: q, label: ix.question.get(q)?.text ?? q })),
                  ]}
                  menuClassName="min-w-[18rem]"
                />
              </div>
              <div className="flex min-w-0 max-w-full items-center gap-2 text-sm">
                <span className="shrink-0 text-ink-2">题型</span>
                <GlassSelect
                  value={kind}
                  onChange={(v) => setKind(v as QuizKind | "all")}
                  ariaLabel="题型"
                  options={[
                    { value: "all", label: "全部八种题型" },
                    ...(Object.entries(QUIZ_KIND_LABEL) as [QuizKind, string][]).map(([k, label]) => ({
                      value: k,
                      label,
                    })),
                  ]}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5 text-xs">
              <span className="text-ink-3">当前条件共 {pool.length} 题</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={pool.length === 0}
                  onClick={() => downloadTextFile("jusradix-anki.tsv", buildAnkiTsv(pool.slice(0, 120), ix), "text/tab-separated-values;charset=utf-8")}
                  className="glass-pill rounded-full px-3 py-1.5 text-ink-2 hover:text-ink disabled:opacity-40"
                >
                  导出 Anki
                </button>
                <button
                  type="button"
                  disabled={pool.length === 0}
                  onClick={() => downloadTextFile("jusradix-obsidian.md", buildObsidianQuizMd(pool.slice(0, 60), ix), "text/markdown;charset=utf-8")}
                  className="glass-pill rounded-full px-3 py-1.5 text-ink-2 hover:text-ink disabled:opacity-40"
                >
                  导出 Obsidian
                </button>
                <button
                  type="button"
                  disabled={pool.length === 0}
                  onClick={() => startWith("random")}
                  className="btn btn-primary !rounded-full !px-5"
                >
                  开始抽测
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 精简状态栏 + 折叠式 16 卷热力图 */}
        <section className="border-t border-border pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center font-mono tabular-nums text-ink-3">
              {stats && stats.answered > 0 ? (
                <>
                  <span>累计检验 {stats.answered} 题</span>
                  <span aria-hidden className="mx-2.5 inline-block h-2.5 w-px bg-border-2" />
                  <span>正确率 {Math.round((stats.correct / stats.answered) * 100)}%</span>
                  <span aria-hidden className="mx-2.5 inline-block h-2.5 w-px bg-border-2" />
                  <span>已入库 {Object.keys(srs).length} 张记忆卡</span>
                </>
              ) : (
                "尚未开始检验，记录自动保存在本地浏览器"
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowHeatmap((v) => !v)}
              className="text-ink-2 hover:text-ink hover:underline"
            >
              {showHeatmap ? "收起各卷掌握热力图" : "查看 16 卷掌握热力图"}
            </button>
          </div>

          {showHeatmap && (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {heatmap.map((h) => (
                <div key={h.area} className="glass-card flex flex-col justify-between gap-2 rounded-xl p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif text-sm text-ink">{AREA_LABEL[h.area]}</span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-3">
                      {h.accuracy !== null ? `${h.accuracy}%` : `${h.reviewed}/${h.total}`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-300"
                      style={{ width: `${Math.max(h.reviewed > 0 ? 6 : 0, h.mastery)}%`, opacity: 0.35 + (h.mastery / 100) * 0.65 }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-ink-3">
                    <span className="font-mono tabular-nums">
                      {h.due > 0 ? `${h.due} 待复习` : h.lapses > 0 ? `错 ${h.lapses} 次` : `${h.total} 题`}
                    </span>
                    <button
                      type="button"
                      onClick={() => startWith("weak", h.area)}
                      className="text-ink-2 hover:text-ink hover:underline"
                    >
                      测此卷 →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );

  if (i >= round.length) {
    const ok = results.filter(Boolean).length;
    const wrongItems = round.filter((_, k) => !results[k]);
    return (
      <div className="glass-card rounded-2xl p-6">
        <div className="text-xs text-ink-3">本组检验完成，记忆曲线已更新</div>
        <h2 className="mt-1 font-serif text-2xl font-normal">
          答对 {ok} / {round.length}
        </h2>
        <ul className="mt-4 space-y-2 text-sm">
          {round.map((it, k) => (
            <li key={it.id} className="flex gap-2">
              <span className="mt-0.5 text-ink-2">{results[k] ? <IconCheck size={15} /> : <IconX size={15} />}</span>
              <span className="sr-only">{results[k] ? "答对" : "答错"}</span>
              <Link href={it.links[0].href} className="hover:underline">
                {it.prompt}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
          <button className="btn btn-primary !rounded-full !px-5" onClick={() => startWith("srs")}>
            再来一组
          </button>
          <button className="btn !rounded-full" onClick={() => setRound(null)}>
            返回检验页
          </button>
          {wrongItems.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  const retry = pickQuiz(wrongItems, wrongItems.length, Date.now() & 0xffffffff);
                  setRound(retry);
                  setI(0);
                  setChosen(null);
                  setRated(false);
                  setResults([]);
                }}
                className="btn !rounded-full !border-ink/40"
              >
                只重做这 {wrongItems.length} 道错题
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    "jusradix-wrong-anki.tsv",
                    buildAnkiTsv(wrongItems, ix),
                    "text/tab-separated-values;charset=utf-8",
                  )
                }
                className="glass-pill rounded-full px-3.5 py-1.5 text-xs text-ink-2 hover:text-ink"
              >
                导出 {wrongItems.length} 道错题至 Anki
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    "jusradix-wrong-review.md",
                    buildObsidianQuizMd(wrongItems, ix),
                    "text/markdown;charset=utf-8",
                  )
                }
                className="glass-pill rounded-full px-3.5 py-1.5 text-xs text-ink-2 hover:text-ink"
              >
                导出错题复盘 Markdown
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const it = round[i];
  const answered = chosen !== null;
  const ok = chosen === it.correct;
  const previews = answered ? previewSrsIntervals(srs[it.id], it.id) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-3">
        <div className="flex flex-wrap items-center text-xs">
          <span className="font-mono tabular-nums text-ink-2">
            第 {i + 1} / {round.length} 题
          </span>
          <span aria-hidden className="mx-2.5 inline-block h-3 w-px bg-border-2" />
          <span className="chip">{QUIZ_KIND_LABEL[it.kind]}</span>
        </div>
        <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">
          {answered ? "按 1–4 评分，回车下一题" : "按数字键 1–4 快速作答"}
        </span>
      </div>
      {it.context && <p className="text-sm text-ink-3">{it.context}</p>}
      <h2 className="font-serif text-xl font-normal leading-snug">{it.prompt}</h2>
      <ul className="space-y-2" role="list">
        {it.options.map((o, idx) => {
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
                disabled={answered}
                onClick={() => {
                  setChosen(o.id);
                  const good = o.id === it.correct;
                  setResults((r) => [...r, good]);
                  record(it, good);
                }}
                className="flex w-full items-start gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-left font-serif transition-colors hover:bg-surface-2 disabled:cursor-default"
                style={style}
              >
                <span aria-hidden className="mt-0.5 w-4 shrink-0 font-mono text-xs text-ink-3">
                  {answered && isCorrect ? <IconCheck size={15} /> : answered && isChosen ? <IconX size={15} /> : idx + 1}
                </span>
                {o.label}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div className="glass-card space-y-3 rounded-2xl p-5 text-sm" aria-live="polite">
          <div className="font-medium">{ok ? "推演正确" : "推演有偏差"}</div>
          <ol className="space-y-1 text-ink-2">
            {it.explain.map((e, k) => (
              <li key={k}>
                <InlineRich text={e} ix={ix} />
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3 pt-1 text-xs">
            {it.links.map((l) => (
              <Link key={l.href} href={l.href} className="link">
                {l.label} →
              </Link>
            ))}
          </div>

          {previews && (
            <div className="border-t border-border pt-3.5">
              <div className="mb-2 text-xs text-ink-3">选择回忆流畅度，自动排程下次复习</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RATING_LABELS.map((r) => (
                  <button
                    key={r.rating}
                    type="button"
                    onClick={() => {
                      commitRating(it, r.rating);
                      setI((prev) => prev + 1);
                      setChosen(null);
                      setRated(false);
                    }}
                    className="glass-pill flex flex-col items-center rounded-xl px-3 py-2 text-center transition-colors hover:border-border-2"
                  >
                    <span className="font-medium text-ink">{r.label}</span>
                    <span className="mt-0.5 font-mono text-[10px] text-ink-3">{previews[r.rating]}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button className="btn btn-primary !rounded-full !px-5" onClick={() => advance(it, ok)}>
              {i + 1 < round.length ? "直接下一题" : "查看结果"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
