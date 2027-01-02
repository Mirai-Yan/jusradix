"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { aiPost, aiStatus, type AiStatus } from "@/lib/ai/client";
import type { CaseBrief as Brief, CaseResult } from "@/lib/ai/schemas";
import type { Bundle } from "@/lib/bundle";
import { answerLabel, theoryAnswer, type Index } from "@/lib/graph";
import CaseBrief, { type BriefTurn, type EditableFact } from "./CaseBrief";
import PageToc from "./PageToc";
import QuestionWorkbench, { useBundleIndex } from "./QuestionWorkbench";
import { BundleGate } from "./useBundle";
import { InlineRich } from "./RichText";
import { LevelBadge, StatusBadge } from "./ui";
import { IconAlert, IconCheck, IconChevron, IconSparkle } from "./icons";

type Demo = { id: string; title: string; text: string; result?: CaseResult };
type Out = { source: "ai" | "cache" | "demo"; model?: string; result: CaseResult };
type BriefReply = { source: "ai" | "cache" | "demo"; model?: string; brief: Brief };
type Stage = "input" | "brief" | "result";
type Confirmed = { restated: string; facts: { text: string }[] };

const SOURCE_LABEL: Record<Out["source"], string> = {
  ai: "实时 AI 分析",
  cache: "AI 分析（读取自本地缓存）",
  demo: "预置演示结果（非实时 AI 输出）",
};
const STAGES: { id: Stage; label: string }[] = [
  { id: "input", label: "描述案情" },
  { id: "brief", label: "确认案情" },
  { id: "result", label: "争点分析" },
];
const STORE = "fm-case";

type Saved = { stage: Stage; text: string; turns: BriefTurn[]; brief: Brief | null; briefSource?: string; facts: EditableFact[]; confirmed: Confirmed | null; out: Out | null };

/** 上一轮整理结果写进对话历史时只留模型需要的部分 */
const briefForHistory = (b: Brief) =>
  JSON.stringify({ restated: b.restated, facts: b.facts.map((f) => ({ text: f.text, source: f.source })), questions: b.questions.map((q) => ({ ask: q.ask, options: q.options })), ready: b.ready });

export default function CaseClient({ bundle, demos, sample }: { bundle?: Bundle; demos: Demo[]; sample?: Demo }) {
  return <BundleGate initial={bundle}>{(b) => <CaseClientInner bundle={b} demos={demos} sample={sample} />}</BundleGate>;
}

type CasePresetCat = "all" | "general" | "stages" | "special";

const CASE_CAT_LABELS: { id: CasePresetCat; label: string }[] = [
  { id: "all", label: "全部经典案" },
  { id: "general", label: "归责与防卫避险" },
  { id: "stages", label: "未遂与共犯" },
  { id: "special", label: "财产与前沿实务" },
];

function classifyDemoId(id: string): Exclude<CasePresetCat, "all"> {
  if (
    [
      "berlin-wall-shooters",
      "rose-rosahl-instigation",
      "chloroform-commencement",
      "empty-bed",
      "neutral-platform-aiding",
      "jogee-joint-enterprise",
      "bath-tub-perpetrator",
      "successive-robbery-aid",
      "complicity-withdrawal-knives",
      "weber-burial-alive-case",
      "lederriemenfall-dolus-eventualis",
      "katzenkoenig-indirect-perpetration",
      "r-v-shivpuri-impossible-attempt",
      "bgh-one-sided-aiding-case",
      "staschynskij-subjective-perpetration-case",
      "r-v-gnango-shootout-case",
      "uk-r-v-geddes-attempt-boundary",
      "jp-osaka-nanko-withdrawal",
      "jp-winny-neutral-aiding",
      "us-state-v-tally-telegram",
      "us-pinkerton-conspiracy-liability",
      "jp-nerima-conspiracy-coprincipal",
      "us-rosemond-advance-knowledge",
      "jp-2012-successive-injury",
      "cn-mixed-status-embezzlement-case",
      "uk-sweet-v-parsley-strict-liability",
      "jp-2006-trunk-detention-death",
      "cn-closed-courtyard-drunk-moving",
      "uk-1971-tesco-corporate-liability",
      "cn-self-harboring-perjury-instigation",
      "cn-kidnapping-ransom-control-case",
      "cn-drug-agency-purchase-case",
      "us-enmund-tison-felony-murder",
      "uk-r-v-cunningham-subjective-recklessness",
      "de-bghst-40-138-continuous-crime",
      "de-second-bullet-fehlschlag-withdrawal",
      "de-stgb30-vs-tw-failed-instigation",
      "cn-provocateur-entrapment-instigation",
      "uk-dpp-v-majewski-voluntary-intoxication",
      "cn-mixed-official-private-bribery-complicity",
    ].includes(id)
  ) {
    return "stages";
  }
  if (
    [
      "qr-code-swap",
      "false-vat-no-loss",
      "atm-glitch-withdrawal",
      "delegated-bribe-embezzlement",
      "crawler-data-scraping",
      "mistaken-bank-transfer-case",
      "self-money-laundering-case",
      "triangle-litigation-fraud",
      "wechat-card-shortcut-theft",
      "sealed-suitcase-embezzlement",
      "excess-debt-extortion-boundary",
      "high-altitude-throwing-boundary",
      "corporate-compliance-firewall-case",
      "autonomous-driving-l3-crash-case",
      "virtual-currency-cold-wallet-theft",
      "option-bribery-post-retirement-case",
      "cn-marital-rape-divorce-case",
      "uk-ivey-v-genting-dishonesty",
      "uk-turner-no2-garage-car",
      "cn-zhao-chunhua-airgun-case",
      "de-putz-treatment-withdrawal",
      "tw-jyi-777-hit-run",
      "de-enclave-supermarket-theft",
      "us-kelly-bridgegate-fraud",
      "tw-jyi-630-quasi-robbery",
      "uk-r-v-brown-consented-injury",
      "jp-1983-bank-poster-trespass",
      "jp-2017-grand-bench-indecency",
      "cn-misappropriation-unused-case",
      "cn-false-accusation-exaggeration-case",
      "cn-abandonment-infant-omission-case",
      "jp-1950-independent-burning-arson",
      "us-skilling-enron-honest-services",
      "tw-jyi-791-adultery-decriminalization",
      "cn-biscuit-box-watch-disposal",
      "de-anstellungsbetrug-fake-diploma",
      "uk-r-v-andrewes-2022-fake-phd",
      "cn-taxi-backseat-forgotten-bag",
      "us-ciminelli-2023-right-to-control-fraud",
      "de-stgb258-6-mother-harboring-son",
      "drug-self-endangerment",
      "aiding-cybercrime",
    ].some((k) => id.includes(k))
  ) {
    return "special";
  }
  return "general";
}

function CaseClientInner({ bundle, demos, sample }: { bundle: Bundle; demos: Demo[]; sample?: Demo }) {
  const ix = useBundleIndex(bundle);
  const [stage, setStage] = useState<Stage>("input");
  const [presetCat, setPresetCat] = useState<CasePresetCat>("all");
  const [presetQuery, setPresetQuery] = useState("");
  const [presetExpanded, setPresetExpanded] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [turns, setTurns] = useState<BriefTurn[]>([]);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [briefSource, setBriefSource] = useState<string>();
  const [facts, setFacts] = useState<EditableFact[]>([]);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [out, setOut] = useState<Out | null>(null);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    aiStatus().then(setStatus);
    // ?demo=<示例编号>：直接载入并分析某个示例（便于分享链接、展板二维码与截图）
    const id = new URLSearchParams(window.location.search).get("demo");
    const d = id ? demos.find((x) => x.id === id) : undefined;
    if (d) {
      setText(d.text);
      if (d.result) {
        setOut({ source: "demo", result: d.result });
        setStage("result");
      } else {
        analyze({ text: d.text });
      }
    } else {
      // 刷新页面时接着上次的进度
      try {
        const s = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as Saved | null;
        if (s) {
          setStage(s.stage);
          setText(s.text);
          setTurns(s.turns);
          setBrief(s.brief);
          setBriefSource(s.briefSource);
          setFacts(s.facts);
          setConfirmed(s.confirmed);
          setOut(s.out);
        }
      } catch {
        /* 没有保存的进度 */
      }
    }
    setRestored(true);
    // 只在首次进入页面时执行
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ stage, text, turns, brief, briefSource, facts, confirmed, out } satisfies Saved));
    } catch {
      /* 存不下只影响刷新后的恢复 */
    }
  }, [restored, stage, text, turns, brief, briefSource, facts, confirmed, out]);

  const go = (s: Stage) => {
    setStage(s);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** 整理一轮：第一轮只有原文；之后每轮带上此前的对话 */
  const runBrief = async (nextTurns: BriefTurn[]) => {
    setBusy(true);
    setError(null);
    const r = await aiPost<BriefReply>("/api/case/brief/", { text, turns: nextTurns });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setTurns(nextTurns);
    setBrief(r.data.brief);
    setBriefSource(r.data.source);
    // 用户改过的事实，如果 AI 原样保留了，继续标「你改过」
    setFacts((prev) => {
      const mine = new Map(prev.filter((f) => f.mine).map((f) => [f.text, f.mine]));
      return r.data.brief.facts.map((f) => ({ ...f, mine: mine.get(f.text) }));
    });
    if (stage !== "brief") go("brief");
  };

  const startBrief = () => {
    setConfirmed(null);
    setOut(null);
    setFacts([]);
    runBrief([]);
  };

  const reply = (answers: { ask: string; answer: string }[], note: string) => {
    if (!brief) return;
    const parts: string[] = [];
    if (answers.length) parts.push("【对问题的回答】", ...answers.map((a) => `问：${a.ask}\n答：${a.answer}`));
    const kept = facts.filter((f) => f.text.trim());
    if (kept.some((f) => f.mine) || kept.length !== brief.facts.length)
      parts.push("【我修改后的事实要点，以此为准】", ...kept.map((f, i) => `${i + 1}. ${f.text}`));
    if (note) parts.push("【补充或更正】", note);
    runBrief([...turns, { role: "assistant", content: briefForHistory(brief) }, { role: "user", content: parts.join("\n") }]);
  };

  const analyze = async (body: { text: string } | { confirmed: Confirmed }) => {
    setBusy(true);
    setError(null);
    setOut(null);
    const r = await aiPost<Out>("/api/case/", body);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setOut(r.data);
    go("result");
  };

  const confirm = (answers: { ask: string; answer: string }[], note: string) => {
    if (!brief) return;
    // 选了但还没提交的回答、写了但没发出的补充，也算用户确认过的事实
    const extra = [...answers.map((a) => `${a.ask.replace(/[？?]$/, "")}：${a.answer}`), ...(note ? [note] : [])];
    const c = { restated: brief.restated, facts: [...facts.filter((f) => f.text.trim()).map((f) => ({ text: f.text })), ...extra.map((text) => ({ text }))] };
    setConfirmed(c);
    analyze({ confirmed: c });
  };

  const reached: Record<Stage, boolean> = { input: true, brief: !!brief, result: !!out };

  return (
    <div className="space-y-8">
      {/* 三个阶段：描述 → 确认 → 分析；去过的阶段可以点回去 */}
      <ol className="case-steps" aria-label="案例分析的步骤">
        {STAGES.map((s, i) => (
          <li key={s.id}>
            <button className="case-step" data-state={stage === s.id ? "current" : reached[s.id] ? "done" : "todo"} disabled={!reached[s.id] || busy} aria-current={stage === s.id ? "step" : undefined} onClick={() => go(s.id)}>
              <span className="case-step-n">{reached[s.id] && stage !== s.id ? <IconCheck size={13} /> : i + 1}</span>
              {s.label}
            </button>
          </li>
        ))}
      </ol>

      {stage === "input" && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="glass-pill inline-flex flex-wrap items-center gap-0.5 rounded-full p-0.5" role="tablist" aria-label="经典研习案分类">
                {CASE_CAT_LABELS.map((cat) => {
                  const count = cat.id === "all" ? demos.length : demos.filter((d) => classifyDemoId(d.id) === cat.id).length;
                  const active = presetCat === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setPresetCat(cat.id);
                        setPresetExpanded(false);
                      }}
                      className={`inline-flex items-center rounded-full px-3 py-1 transition-colors ${active ? "pill-active" : "text-ink-2 hover:text-ink"}`}
                    >
                      <span>{cat.label}</span>
                      <span aria-hidden className={`mx-1.5 inline-block h-2.5 w-px ${active ? "bg-current opacity-35" : "bg-border-2"}`} />
                      <span className="font-mono text-[10px] opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>
              {sample && (
                <button
                  type="button"
                  className="glass-pill rounded-full px-3 py-1 font-medium text-accent-ink"
                  onClick={() => setText(sample.text)}
                  title="填入输入框后再整理案情"
                >
                  练手草稿：{sample.title.replace(/^口语化案情：/, "")}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="glass-search flex w-full max-w-xs items-center gap-2 rounded-full px-3 py-1.5">
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
                  <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
                  <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  autoComplete="off"
                  value={presetQuery}
                  onChange={(e) => setPresetQuery(e.target.value)}
                  placeholder="搜经典案名或争点，如 天狼星、Ivey、防卫"
                  aria-label="筛选经典研习案"
                  className="bare-input min-w-0 flex-1 text-xs text-ink placeholder:text-ink-3"
                />
                {presetQuery && (
                  <button
                    type="button"
                    onClick={() => setPresetQuery("")}
                    className="rounded px-1 text-[11px] text-ink-3 hover:bg-accent-soft hover:text-ink"
                  >
                    清空
                  </button>
                )}
              </div>
              {(() => {
                const q = presetQuery.trim().toLowerCase();
                const visibleDemos = demos.filter((d) => {
                  if (presetCat !== "all" && classifyDemoId(d.id) !== presetCat) return false;
                  if (!q) return true;
                  return (
                    d.title.toLowerCase().includes(q) ||
                    d.text.toLowerCase().includes(q) ||
                    (d.result?.summary ?? "").toLowerCase().includes(q)
                  );
                });
                if (visibleDemos.length === 0) {
                  return (
                    <span className="text-ink-3">
                      没有匹配的经典研习案。
                      <button
                        type="button"
                        onClick={() => {
                          setPresetQuery("");
                          setPresetCat("all");
                        }}
                        className="link ml-1.5"
                      >
                        重置筛选
                      </button>
                    </span>
                  );
                }
                const showAll = presetExpanded || q.length > 0;
                const INITIAL_LIMIT = 10;
                const shownDemos = showAll ? visibleDemos : visibleDemos.slice(0, INITIAL_LIMIT);
                const hiddenCount = visibleDemos.length - shownDemos.length;
                return (
                  <div className="flex w-full flex-wrap items-center gap-1.5 text-xs text-ink-3">
                    {shownDemos.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="glass-pill rounded-full px-3 py-1 text-ink-2 hover:text-ink"
                        onClick={() => {
                          setText(d.text);
                          setBrief(null);
                          setTurns([]);
                          if (d.result) {
                            setConfirmed(null);
                            setError(null);
                            setOut({ source: "demo", result: d.result });
                            go("result");
                          } else {
                            analyze({ text: d.text });
                          }
                        }}
                      >
                        {d.title}
                      </button>
                    ))}
                    {hiddenCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setPresetExpanded(true)}
                        className="rounded-full border border-border-2 bg-surface-2/80 px-3 py-1 font-medium text-ink transition-colors hover:bg-surface-2"
                      >
                        展开全部 {visibleDemos.length} 案（+{hiddenCount}）
                      </button>
                    )}
                    {presetExpanded && !q && visibleDemos.length > INITIAL_LIMIT && (
                      <button
                        type="button"
                        onClick={() => setPresetExpanded(false)}
                        className="rounded-full border border-border px-3 py-1 text-ink-3 transition-colors hover:text-ink"
                      >
                        收起列表
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="glass-search overflow-hidden rounded-2xl">
            <label htmlFor="case-text" className="sr-only">
              案情
            </label>
            <textarea
              id="case-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              maxLength={2000}
              placeholder="用自己的话说说发生了什么，不必讲究措辞（2000 字以内）"
              className="bare-input block w-full resize-y px-5 pb-3 pt-4 font-serif text-base leading-relaxed text-ink placeholder:text-ink-3"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-3 text-xs text-ink-3">
                <span className="font-mono tabular-nums">{text.length} / 2000</span>
                <span>
                  {status === null
                    ? ""
                    : !status.configured
                      ? "未配置模型，可点上方示例看预置结果"
                      : status.accessCodeRequired
                        ? "自定义案情需口令，内置示例可直接看"
                        : `已连接 ${status.model}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn !rounded-xl !px-3.5 !py-1.5"
                  disabled={busy || text.trim().length < 10}
                  onClick={() => analyze({ text })}
                >
                  直接分析
                </button>
                <button
                  type="button"
                  className="btn btn-primary !rounded-xl !px-4 !py-1.5"
                  disabled={busy || text.trim().length < 10}
                  onClick={startBrief}
                >
                  {busy ? "正在整理" : "先确认案情"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {stage === "brief" && brief && (
        <CaseBrief
          brief={brief}
          facts={facts}
          setFacts={setFacts}
          turns={turns}
          busy={busy}
          source={briefSource}
          onReply={reply}
          onConfirm={confirm}
          onBack={() => go("input")}
        />
      )}

      {error && (
        <div className="card p-4 text-sm" role="alert">
          <p className="font-medium">没能完成：{error}</p>
          <p className="mt-1 text-ink-3">可以先试试示例案情，或者到「提问」页直接检索相关问题。</p>
        </div>
      )}
      {busy && stage !== "input" && <p className="text-sm text-ink-3">{stage === "brief" ? "正在处理…" : "分析中…"}</p>}

      {stage === "result" && out && <CaseResultView ix={ix} bundle={bundle} out={out} confirmed={confirmed} onBack={brief ? () => go("brief") : undefined} />}
    </div>
  );
}

function caseToMarkdown(ix: Index, result: CaseResult, confirmed: Confirmed | null): string {
  const lines: string[] = ["# 案情争点剖析", ""];
  if (confirmed) {
    lines.push("## 已确认案情", "", confirmed.restated, "");
    confirmed.facts.forEach((f, i) => lines.push(`${i + 1}. ${f.text}`));
    lines.push("");
  }
  if (result.summary) lines.push(result.summary, "");
  result.issues.forEach((issue, idx) => {
    lines.push(`## 争点 ${idx + 1} ${issue.title}`, "");
    if (issue.facts) lines.push(`- 案情要点 ${issue.facts}`);
    if (issue.note) lines.push(`- 对应理由 ${issue.note}`);
    for (const qid of issue.questionIds) {
      const q = ix.question.get(qid);
      if (!q) continue;
      lines.push("", `### ${q.text}`);
      const rows = ix.db.theories.map((t) => ({ t, ta: theoryAnswer(ix, t.id, qid) })).filter((r) => r.ta);
      for (const { t, ta } of rows) {
        const deriv = ta!.position?.derivation.join(" → ");
        lines.push(`- **${t.name}** → ${answerLabel(ix, qid, ta!.answer)}${deriv ? `（${deriv}）` : ""}`);
      }
    }
    lines.push("");
  });
  return lines.join("\n");
}

function CaseResultView({ ix, bundle, out, confirmed, onBack }: { ix: Index; bundle: Bundle; out: Out; confirmed: Confirmed | null; onBack?: () => void }) {
  const { result } = out;
  const [showCase, setShowCase] = useState(false);
  const [copied, setCopied] = useState(false);
  const toc = [
    ...(confirmed ? [{ id: "case-confirmed", label: "已确认的案情" }] : []),
    ...result.issues.map((it, i) => ({ id: `issue-${i + 1}`, label: `争点 ${i + 1} ${it.title}` })),
  ];
  return (
    <div className="lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
      <PageToc items={toc} title="分析结果" />
      <section className="min-w-0 space-y-5" aria-live="polite">
        {confirmed && (
          <div id="case-confirmed" data-toc-target className="card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button className="inline-flex items-center gap-1 text-sm font-medium" aria-expanded={showCase} onClick={() => setShowCase((v) => !v)}>
                <IconChevron size={14} open={showCase} />
                据以分析的案情（已确认 {confirmed.facts.length} 条事实）
              </button>
              {onBack && (
                <button className="link ml-auto text-sm" onClick={onBack}>
                  回到确认
                </button>
              )}
            </div>
            {showCase && (
              <div className="mt-2 text-sm text-ink-2">
                <p className="prose-cn">{confirmed.restated}</p>
                <ol className="mt-2 list-decimal space-y-0.5 pl-5">
                  {confirmed.facts.map((f, i) => (
                    <li key={i}>{f.text}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-3">
          <span className="chip" style={out.source === "demo" ? { background: "var(--status-warning-soft)", borderColor: "transparent" } : undefined}>
            {SOURCE_LABEL[out.source]}
            {out.model && out.source !== "demo" ? ` ${out.model}` : ""}
          </span>
          <span>共 {result.issues.length} 个争点</span>
          <div className="no-print ml-auto flex items-center gap-2">
            <button
              type="button"
              className="btn !px-2.5 !py-1 !text-xs"
              onClick={async () => {
                await navigator.clipboard?.writeText(caseToMarkdown(ix, result, confirmed));
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              }}
            >
              {copied ? "已复制" : "复制 Markdown"}
            </button>
            <button type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => window.print()}>
              打印
            </button>
          </div>
        </div>
        {result.summary && (
          <p className="prose-cn">
            <span className="chip mr-2 align-middle" style={{ borderColor: "var(--accent)", color: "var(--accent-ink)" }}>
              <IconSparkle size={13} />
              AI
            </span>
            {result.summary}
          </p>
        )}
        {result.warnings.length > 0 && (
          <ul className="space-y-1 text-sm text-ink-3">
            {result.warnings.map((w, i) => (
              <li key={i}>
                <IconAlert size={13} className="mr-1 inline-block shrink-0 align-[-0.15em]" />
                {w}
              </li>
            ))}
          </ul>
        )}
        <ol className="space-y-4">
          {result.issues.map((issue, i) => (
            <IssueCard key={i} n={i + 1} ix={ix} bundle={bundle} issue={issue} />
          ))}
        </ol>
      </section>
    </div>
  );
}

function IssueCard({ n, ix, bundle, issue }: { n: number; ix: Index; bundle: Bundle; issue: CaseResult["issues"][number] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <li id={`issue-${n}`} data-toc-target className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="tabular-nums text-ink-3">争点 {n}</span>
        <h3 className="font-serif text-lg font-bold">{issue.title}</h3>
      </div>
      {(issue.facts || issue.note) && (
        <div className="mt-2 space-y-1 rounded-md bg-surface-2 p-3 text-sm">
          {issue.facts && (
            <p>
              <span className="text-ink-3">案情要点（AI）：</span>
              {issue.facts}
            </p>
          )}
          {issue.note && (
            <p>
              <span className="text-ink-3">对应理由（AI）：</span>
              {issue.note}
            </p>
          )}
        </div>
      )}

      {issue.questionIds.length === 0 ? (
        <div className="mt-3 text-sm">
          <span className="chip" style={{ borderColor: "var(--accent)", color: "var(--accent-ink)" }}>
            <IconSparkle size={13} />
            AI 推测·库中暂无对应问题
          </span>
          <Link href={`/ask/?q=${encodeURIComponent(issue.title)}`} className="link ml-2">
            去提问台交给 AI 起草先决问题 →
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {issue.questionIds.map((qid) => {
            const q = ix.question.get(qid)!;
            return (
              <div key={qid} className="border-t border-border pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <LevelBadge level={q.level} />
                  <Link href={`/question/${qid}/`} className="font-serif font-semibold hover:underline">
                    {q.text}
                  </Link>
                </div>
                <TheoryVerdicts ix={ix} qid={qid} />
                <button className="mt-2 inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink" aria-expanded={open === qid} onClick={() => setOpen(open === qid ? null : qid)}>
                  <IconChevron size={14} open={open === qid} />
                  {open === qid ? "收起先决树与分岔推演" : "展开先决树与分岔推演"}
                </button>
                {open === qid && (
                  <div className="mt-3">
                    <QuestionWorkbench bundle={bundle} questionId={qid} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </li>
  );
}

/** 各学说在某个问题上的结论（全部取自知识库） */
export function TheoryVerdicts({ ix, qid }: { ix: Index; qid: string }) {
  const rows = ix.db.theories.map((t) => ({ t, ta: theoryAnswer(ix, t.id, qid) })).filter((r) => r.ta);
  if (rows.length === 0) return <p className="mt-2 text-sm text-ink-3">知识库尚未收录各学说在这个问题上的立场。</p>;
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="text-xs text-ink-3">
          <tr>
            <th className="py-1 pr-3 font-normal">学说</th>
            <th className="py-1 pr-3 font-normal">结论（来自知识库）</th>
            <th className="py-1 font-normal">推演</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ t, ta }) => (
            <tr key={t.id} className="border-t border-border align-top">
              <td className="whitespace-nowrap py-1.5 pr-3">
                <Link href={`/lens/?theory=${t.id}`} className="hover:underline">
                  {t.name}
                </Link>
              </td>
              <td className="min-w-[9rem] py-1.5 pr-3">
                <span className={ta!.answer ? "font-medium text-accent-ink" : "text-ink-3"}>{answerLabel(ix, qid, ta!.answer)}</span> <StatusBadge item={ta!.position ?? t} compact />
              </td>
              <td className="py-1.5 text-ink-2">
                {ta!.position?.derivation.length ? (
                  <InlineRich text={ta!.position.derivation.join(" → ")} ix={ix} />
                ) : ta!.own ? (
                  "这是该学说本身的主张"
                ) : (
                  <span className="text-ink-3">{ta!.position?.note ?? "—"}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
