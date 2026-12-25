"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Bundle } from "@/lib/bundle";
import { allQuizItems, filterQuiz, pickQuiz, QUIZ_KIND_LABEL, type QuizItem } from "@/lib/quiz";
import { AREA_LABEL, AREA_ORDER, type Area } from "@/lib/schema";
import { readLocal, setSynced, SYNC_EVENT } from "@/lib/account";
import { ONLINE_DEMO } from "@/lib/deploy";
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
import { IconCheck, IconClock, IconX } from "./icons";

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

const RATING_LABELS: { rating: SrsRating; label: string; hint: string }[] = [
  { rating: 1, label: "重来", hint: "完全忘了" },
  { rating: 2, label: "模糊", hint: "勉强想起" },
  { rating: 3, label: "熟练", hint: "清晰推演" },
  { rating: 4, label: "精通", hint: "一眼直觉" },
];

export default function PracticeClient({ bundle }: { bundle?: Bundle }) {
  return <BundleGate initial={bundle}>{(b) => <PracticeClientInner bundle={b} />}</BundleGate>;
}

function PracticeClientInner({ bundle }: { bundle: Bundle }) {
  const ix = useBundleIndex(bundle);
  const all = useMemo(() => allQuizItems(ix), [ix]);
  const [mode, setMode] = useState<PracticeMode>("srs");
  const [area, setArea] = useState<Area | "all">("all");
  const [foundation, setFoundation] = useState<string>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [round, setRound] = useState<QuizItem[] | null>(null);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [rated, setRated] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [stats, setStats] = useState<PracticeStats | null>(null);
  const [srs, setSrs] = useState<SrsStore>({});
  const [nowTs, setNowTs] = useState<number>(0);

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
    () => filterQuiz(all, { area, foundation, verifiedOnly }),
    [all, area, foundation, verifiedOnly],
  );
  const foundations = useMemo(() => [...new Set(ix.db.theories.map((t) => t.question))], [ix.db.theories]);
  const dueCount = useMemo(() => (nowTs ? countDue(pool, srs, nowTs) : 0), [pool, srs, nowTs]);
  const heatmap = useMemo(
    () => buildAreaHeatmap(all, srs, stats?.byArea ?? {}, nowTs || Date.now()),
    [all, srs, stats, nowTs],
  );

  const startWith = (customMode?: PracticeMode, customArea?: Area | "all") => {
    const useMode = customMode ?? mode;
    const useArea = customArea ?? area;
    if (customArea !== undefined) setArea(customArea);
    if (customMode !== undefined) setMode(customMode);
    const targetPool = filterQuiz(all, { area: useArea, foundation, verifiedOnly });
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
    if (!rated) {
      commitRating(item, wasCorrect ? 3 : 1);
    }
    setI((prev) => prev + 1);
    setChosen(null);
    setRated(false);
  };

  if (!round)
    return (
      <div className="space-y-8">
        {/* 练习模式切换（FSRS 间隔复习 / 薄弱专攻 / 自由推演） */}
        <div className="glass-card space-y-5 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(
              [
                { id: "srs", label: "间隔复习", badge: dueCount > 0 ? `${dueCount} 待复习` : "智能排程" },
                { id: "weak", label: "薄弱专攻", badge: "易错优先" },
                { id: "random", label: "自由推演", badge: "随机抽题" },
              ] as const
            ).map((m) => {
              const on = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors ${
                    on ? "bg-accent font-medium text-[var(--primary-ink)]" : "glass-pill text-ink-2 hover:text-ink"
                  }`}
                >
                  <span>{m.label}</span>
                  <span className={`font-mono text-[10px] ${on ? "opacity-80" : "text-ink-3"}`}>{m.badge}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-0 max-w-full items-center gap-2 text-sm">
              <span className="shrink-0 text-ink-2">体系位置</span>
              <GlassSelect
                value={area}
                onChange={(v) => setArea(v as Area | "all")}
                ariaLabel="体系位置"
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
            <label className="flex items-center gap-1.5 text-sm text-ink-2">
              <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
              只用已核实的内容出题
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-ink-3">
              当前题池共 {pool.length} 道推演题，每组抽取 10 道。
              {mode === "srs" && "依据 FSRS 遗忘曲线自动优先推送到期与未学卡片。"}
              {mode === "weak" && "优先聚焦历史答错与难度最高的薄弱争点。"}
              {foundation !== "all" && "（选定根据论时不出先决问题题型）"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pool.length === 0}
                onClick={() => downloadTextFile("jusradix-anki.tsv", buildAnkiTsv(pool.slice(0, 120), ix), "text/tab-separated-values;charset=utf-8")}
                className="glass-pill rounded-full px-3 py-1.5 text-xs text-ink-2 hover:text-ink disabled:opacity-40"
              >
                导出 Anki 卡片
              </button>
              <button
                type="button"
                disabled={pool.length === 0}
                onClick={() => downloadTextFile("jusradix-obsidian.md", buildObsidianQuizMd(pool.slice(0, 60), ix), "text/markdown;charset=utf-8")}
                className="glass-pill rounded-full px-3 py-1.5 text-xs text-ink-2 hover:text-ink disabled:opacity-40"
              >
                导出 Obsidian 笔记
              </button>
              <button className="btn btn-primary !rounded-full !px-5" disabled={pool.length === 0} onClick={() => startWith()}>
                开始本组训练
              </button>
            </div>
          </div>
          {pool.length === 0 && verifiedOnly && (
            <p className="text-xs text-ink-3">目前还没有已核实的内容可以出题，取消勾选后即可开始全库推演。</p>
          )}
        </div>

        {/* 体系薄弱点掌握热力图 */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg font-bold text-ink">各卷掌握度与薄弱热力图</h2>
              <p className="mt-0.5 text-xs text-ink-3">
                结合答题正确率与 FSRS 记忆稳定性实时生成，点右侧按钮直接专攻薄弱分卷
              </p>
            </div>
            {stats && stats.answered > 0 && (
              <div className="font-mono text-xs tabular-nums text-ink-2">
                累计 {stats.answered} 题 &nbsp; 正确率 {Math.round((stats.correct / stats.answered) * 100)}%
                &nbsp; 已建卡 {Object.keys(srs).length}
              </div>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {heatmap.map((h) => (
              <div key={h.area} className="glass-card flex flex-col justify-between gap-2.5 rounded-xl p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-serif text-sm font-semibold text-ink">{AREA_LABEL[h.area]}</span>
                  <span className="font-mono text-[11px] tabular-nums text-ink-3">
                    {h.accuracy !== null ? `正确 ${h.accuracy}%` : `${h.reviewed}/${h.total} 题`}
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
                    {h.due > 0 ? `${h.due} 待复习` : h.lapses > 0 ? `错 ${h.lapses} 次` : `共 ${h.total} 题`}
                  </span>
                  <button
                    type="button"
                    onClick={() => startWith("weak", h.area)}
                    className="text-ink-2 hover:text-ink hover:underline"
                  >
                    专攻此卷 →
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-3">
            学习记录与记忆曲线保存在本地浏览器{ONLINE_DEMO ? "。" : <>，<a href="/login/" className="link">登录</a>后可跨设备同步。</>}
          </p>
        </section>
      </div>
    );

  if (i >= round.length) {
    const ok = results.filter(Boolean).length;
    const wrongItems = round.filter((_, k) => !results[k]);
    return (
      <div className="space-y-5">
        <div className="glass-card rounded-2xl p-6">
          <div className="text-xs text-ink-3">本组训练完成 · FSRS 复习队列已更新</div>
          <h2 className="mt-1 font-serif text-2xl font-bold">
            本组答对 {ok} / {round.length}
          </h2>
          <ul className="mt-4 space-y-2 text-sm">
            {round.map((it, k) => (
              <li key={it.id} className="flex gap-2">
                <span className="mt-0.5" style={{ color: results[k] ? "var(--status-good)" : "var(--status-serious)" }}>
                  {results[k] ? <IconCheck size={15} /> : <IconX size={15} />}
                </span>
                <span className="sr-only">{results[k] ? "答对" : "答错"}</span>
                <Link href={it.links[0].href} className="hover:underline">
                  {it.prompt}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <button className="btn btn-primary !rounded-full !px-5" onClick={() => startWith()}>
              再来一组
            </button>
            <button className="btn !rounded-full" onClick={() => setRound(null)}>
              返回仪表盘
            </button>
            {wrongItems.length > 0 && (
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
                导出本组 {wrongItems.length} 道错题至 Anki
              </button>
            )}
          </div>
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
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-3">
        <span className="font-mono tabular-nums">
          第 {i + 1} / {round.length} 题
        </span>
        <span className="chip">{QUIZ_KIND_LABEL[it.kind]}</span>
        {!it.verified && (
          <span
            className="chip"
            style={{ background: "var(--status-warning-soft)", borderColor: "transparent", color: "var(--status-warning)" }}
          >
            <IconClock size={13} />
            依据的内容待核实
          </span>
        )}
      </div>
      {it.context && <p className="text-sm text-ink-3">{it.context}</p>}
      <h2 className="font-serif text-xl font-bold leading-snug">{it.prompt}</h2>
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
                disabled={answered}
                onClick={() => {
                  setChosen(o.id);
                  const good = o.id === it.correct;
                  setResults((r) => [...r, good]);
                  record(it, good);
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

          {/* FSRS 记忆评级条：一键记录熟练度并安排下次复习 */}
          {previews && (
            <div className="border-t border-border pt-3.5">
              <div className="mb-2 text-xs text-ink-3">选择回忆流畅度，安排下次 FSRS 间隔复习</div>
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
              {i + 1 < round.length ? "直接下一题" : "查看本组结果"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
