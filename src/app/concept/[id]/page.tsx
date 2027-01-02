import ReportLink from "@/components/ReportLink";
import Link from "next/link";
import { notFound } from "next/navigation";
import BookmarkButton from "@/components/BookmarkButton";
import ConceptGraph from "@/components/ConceptGraph";
import ConceptProgressBar from "@/components/ConceptProgressBar";
import ConceptQuickCheck from "@/components/ConceptQuickCheck";
import CopyStatuteButton from "@/components/CopyStatuteButton";
import PrintButton from "@/components/PrintButton";
import DialogueThread from "@/components/DialogueThread";
import EvolutionLanes from "@/components/EvolutionLanes";
import Genealogy from "@/components/Genealogy";
import QuestionWorkbench from "@/components/QuestionWorkbench";
import { InlineRich, RichText, termScope } from "@/components/RichText";
import SpectrumView from "@/components/SpectrumView";
import Tabs from "@/components/Tabs";
import { Empty, LevelBadge, PageHeader, SectionTitle, StatusBadge } from "@/components/ui";
import { sliceBundleForQuestion } from "@/lib/bundle";
import { COMPARE_MATRIX } from "@/lib/compare-matrix";
import { getIndex } from "@/lib/content";
import { findConceptPlacement } from "@/lib/crime-system-tree";
import { casesForConcept } from "@/lib/demo-cases";
import { WIKI_RE, answerLabel, plainWiki } from "@/lib/graph";
import { buildRoadmapSequence } from "@/lib/roadmap";
import { AREA_LABEL, RELATION_LABEL } from "@/lib/schema";
import { conceptGraphData, conceptLaneEvents, conceptScholarIds, genealogyData, spectrumEntities } from "@/lib/view";
import { IconStar } from "@/components/icons";

export const dynamicParams = false;

export function generateStaticParams() {
  return getIndex().db.concepts.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getIndex().concept.get(id);
  const desc = c?.summary?.replace(WIKI_RE, (_m, _k, wid, label) => label ?? wid).slice(0, 140);
  return {
    title: c?.name ?? "专题",
    ...(desc ? { description: desc } : {}),
  };
}

const TABS = [
  { id: "overview", label: "核心争点" },
  { id: "trace", label: "先决溯源" },
  { id: "debate", label: "学说争论" },
  { id: "check", label: "随堂检验" },
];

export default async function ConceptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ix = getIndex();
  const c = ix.concept.get(id);
  if (!c) notFound();

  const levelRank = { applied: 0, intermediate: 1, foundation: 2 } as const;
  const questions = [...(ix.questionsOfConcept.get(id) ?? [])];
  const questionIdSet = new Set(questions.map((q) => q.id));
  const linkedCrimes = ix.db.crimes.filter(
    (cr) =>
      cr.issues.some((qid) => questionIdSet.has(qid)) ||
      cr.disputes.some((d) => d.questionId && questionIdSet.has(d.questionId)),
  );
  const linkedCases = casesForConcept(questions.map((q) => q.id));
  const mainQ = [...questions].sort((a, b) => levelRank[a.level] - levelRank[b.level])[0];
  const theories = ix.db.theories.filter((t) => questions.some((q) => q.id === t.question));
  const dialogues = ix.db.dialogues.filter((d) => d.concept === id);
  const spectra = ix.db.spectra.filter((s) => s.concept === id);
  const laneEvents = conceptLaneEvents(ix, id);
  const gen = genealogyData(ix, conceptScholarIds(ix, id));
  const local = conceptGraphData(ix, id);
  const origin = ix.db.events.find((e) => e.originOf === id);
  const placement = findConceptPlacement(id);
  const linkedCompares = COMPARE_MATRIX.filter((r) => r.conceptId === id);
  const directRelations = ix.db.relations.filter((r) => r.from === id || r.to === id);

  const upstream = new Map<string, number>();
  const downstreamC = new Map<string, number>();
  for (const p of ix.db.prerequisites) {
    const a = ix.question.get(p.requires)?.concept;
    const b = ix.question.get(p.question)?.concept;
    if (!a || !b || a === b) continue;
    if (b === id) upstream.set(a, (upstream.get(a) ?? 0) + 1);
    if (a === id) downstreamC.set(b, (downstreamC.get(b) ?? 0) + 1);
  }

  const orig = [c.original.de && `德 ${c.original.de}`, c.original.ja && `日 ${c.original.ja}`, c.original.en && `英 ${c.original.en}`].filter(Boolean);
  const seq = buildRoadmapSequence(ix.db.concepts, (cid) => ix.questionsOfConcept.get(cid)?.length ?? 0);
  const seqIdx = seq.findIndex((item) => item.id === id);
  const curStep = seqIdx >= 0 ? seq[seqIdx] : undefined;
  const prevStep = seqIdx > 0 ? seq[seqIdx - 1] : undefined;
  const nextStep = seqIdx >= 0 && seqIdx < seq.length - 1 ? seq[seqIdx + 1] : undefined;

  const conceptMdLines: string[] = [
    "---",
    `title: ${c.name}`,
    `area: ${AREA_LABEL[c.area]}`,
    "tags:",
    "  - 刑法学",
    "  - 法脉",
    "---",
    "",
    `# ${c.name}`,
    ...(orig.length ? [`> ${orig.join(" / ")}`] : []),
    "",
    plainWiki(ix, c.summary),
    ...(origin ? ["", `**学说起点**：${origin.year}${origin.circa ? "（约）" : ""} ${ix.jurisdiction.get(origin.jurisdiction)?.name ?? ""} ${origin.title}`] : []),
    "",
    "## 核心问题",
    ...questions.map((q, idx) => `${idx + 1}. **${q.text}**（${q.answers.map((a) => a.label).join(" / ")}）`),
    ...(theories.length
      ? [
          "",
          "## 代表学说",
          ...theories.map((t) => `- **${t.name}** → ${answerLabel(ix, t.question, t.answer)}：${plainWiki(ix, t.thesis)}`),
        ]
      : []),
    ...(linkedCrimes.length
      ? [
          "",
          "## 关联分则罪名",
          linkedCrimes.map((cr) => `${cr.name}${cr.article ? `（${cr.article}）` : ""}`).join("、"),
        ]
      : []),
  ];
  const conceptMarkdown = conceptMdLines.join("\n");

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <span>{AREA_LABEL[c.area]}</span>
            <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
            <span>{c.kind === "foundation" ? "根据论" : "专题"}</span>
          </span>
        }
        title={c.name}
      >
        <div className="flex flex-wrap items-center gap-2">
          {orig.map((o) => (
            <span key={o as string} className="chip">
              {o}
            </span>
          ))}
          <StatusBadge item={c} />
          <BookmarkButton href={`/concept/${c.id}/`} title={c.name} kind="专题" />
          <CopyStatuteButton
            payload={conceptMarkdown}
            label="复制笔记"
            ariaLabel={`复制${c.name} Obsidian 笔记`}
          />
          <PrintButton ariaLabel={`打印或导出${c.name}专题讲义为 PDF`} />
          <ReportLink target={`concepts:${c.id}`} />
        </div>
        <RichText text={c.summary} ix={ix} terms={termScope()} className="prose-cn mt-3 max-w-3xl text-ink-2" />
        {origin && (
          <p className="mt-3 text-sm">
            <span className="inline-flex items-center gap-1 text-accent-ink">
              <IconStar size={13} filled />
              起点
            </span>{" "}
            <span className="font-mono text-xs">{origin.year}{origin.circa ? "（约）" : ""}</span>{" "}
            {ix.jurisdiction.get(origin.jurisdiction)?.name} {origin.title}
          </p>
        )}
        {(placement || linkedCompares.length > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {placement && (
              <Link
                href={`/system/?focus=${c.id}`}
                className="glass-pill inline-flex flex-wrap items-center gap-2 rounded-full px-3.5 py-1 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
              >
                <span className="font-medium text-ink">罗克辛阶层定位</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span className="font-mono text-[11px] opacity-75">{placement.tierNumeral}</span>
                <span>{placement.tierTitle.replace(/^第.+?阶层：/, "").replace(/（.+?）$/, "")}</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span>{placement.branchCode} {placement.branchTitle}</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span className="text-ink">查看阶层树 →</span>
              </Link>
            )}
            {linkedCompares.length > 0 && (
              <Link
                href={`/compare/?concept=${c.id}`}
                className="glass-pill inline-flex flex-wrap items-center gap-2 rounded-full px-3.5 py-1 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
              >
                <span className="font-medium text-ink">六法域对照</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span className="font-mono text-[11px] tabular-nums opacity-75">{linkedCompares.length} 项同题对比</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span className="text-ink">中德日台英美 →</span>
              </Link>
            )}
            {placement?.disputeNote && (
              <span className="text-ink-3">（{placement.disputeNote}）</span>
            )}
          </div>
        )}
      </PageHeader>

      <Tabs tabs={TABS} vertical>
        {/* 1. 核心争点（原 概览） */}
        <div className="space-y-10">
          <section>
            <SectionTitle sub="从根据论读起，再到中间问题和具体问题，点进任意一问展开完整根系">研读顺序</SectionTitle>
            <ol className="ladder">
              {[...questions]
                .sort((a, b) => levelRank[b.level] - levelRank[a.level] || (ix.questionOrder.get(a.id) ?? 0) - (ix.questionOrder.get(b.id) ?? 0))
                .map((q, i) => {
                  const pre = ix.prereqsOf.get(q.id)?.length ?? 0;
                  return (
                    <li key={q.id} className="rung" data-state={i === 0 ? "done" : "current"}>
                      <span className="rung-n" aria-hidden>
                        {i + 1}
                      </span>
                      <div className="card min-w-0 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {i === 0 && (
                            <span className="chip" style={{ background: "var(--accent-soft)", borderColor: "transparent", color: "var(--accent-ink)" }}>
                              从这里开始
                            </span>
                          )}
                          <LevelBadge level={q.level} />
                          <Link href={`/question/${q.id}/`} className="font-serif text-base font-medium leading-snug text-ink hover:underline underline-offset-4">
                            {q.text}
                          </Link>
                        </div>
                        {q.summary && (
                          <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-ink-2">
                            {plainWiki(ix, q.summary)}
                          </p>
                        )}
                        <div className="mt-2.5 flex flex-wrap items-center gap-y-1 text-xs text-ink-3">
                          {q.answers.map((a, ai) => (
                            <span key={a.id} className="inline-flex items-center">
                              {ai > 0 && <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />}
                              <span>{a.label}</span>
                            </span>
                          ))}
                          <span aria-hidden className="mx-2.5 inline-block h-3 w-px bg-border" />
                          <span className="font-mono text-[11px]">{pre ? `先决 ${pre} 问` : "起点问题"}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
            </ol>
          </section>

          {theories.length > 0 && (
            <section>
              <SectionTitle sub="以本专题的根据论问题为出发点的学说">代表学说</SectionTitle>
              <div className="grid gap-3 md:grid-cols-2">
                {theories.map((t) => (
                  <div key={t.id} className="card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/lens/?theory=${t.id}`} className="font-serif text-lg font-normal hover:underline">
                        {t.name}
                      </Link>
                      <span className="text-xs text-ink-3">→ {answerLabel(ix, t.question, t.answer)}</span>
                    </div>
                    <p className="prose-cn mt-1.5 text-sm text-ink-2">
                      <InlineRich text={t.thesis} ix={ix} />
                    </p>
                    <Link href={`/lens/?theory=${t.id}`} className="link mt-2 inline-block text-xs">
                      用透镜看它在各问题上的推演 →
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          {linkedCases.length > 0 && (
            <section>
              <SectionTitle sub="点击直达 0ms 交互式案情剖析与争点拆解">典型研习案</SectionTitle>
              <div className="grid gap-3 md:grid-cols-2">
                {linkedCases.map((cs) => (
                  <Link
                    key={cs.id}
                    href={`/case/?demo=${cs.id}`}
                    className="card group block p-4 transition-colors hover:bg-surface-2/60"
                  >
                    <div className="flex items-center gap-2 text-xs text-ink-3">
                      <span>经典案例</span>
                      <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                      <span>0ms 秒开剖析</span>
                    </div>
                    <div className="mt-1.5 font-serif text-base font-medium text-ink group-hover:underline underline-offset-4">
                      {cs.title}
                    </div>
                    {cs.summary && (
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-2">
                        {cs.summary}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {linkedCrimes.length > 0 && (
            <section>
              <SectionTitle sub={`本专题争议问题直接适用的 ${linkedCrimes.length} 个分则罪名`}>
                关联分则罪名
              </SectionTitle>
              <div className="flex flex-wrap gap-2">
                {linkedCrimes.map((cr) => (
                  <Link
                    key={cr.id}
                    href={`/crime/${cr.id}/`}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-ink transition-colors hover:border-ink/40"
                  >
                    {cr.article && <span className="font-mono text-[11px] text-ink-3">{cr.article}</span>}
                    <span className="font-serif text-[13px]">{cr.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* 2. 先决溯源（合并原 先决与挂钩 + 溯源 + 概念关系） */}
        <div className="space-y-12">
          {mainQ && (
            <section>
              <div className="mb-1 text-xs text-ink-3">以本专题核心问题为例展开先决根系</div>
              <QuestionWorkbench bundle={sliceBundleForQuestion(ix, mainQ.id)} questionId={mainQ.id} showHeader />
              {questions.length > 1 && (
                <p className="mt-4 text-sm text-ink-2">
                  本专题其他问题{" "}
                  {questions
                    .filter((q) => q.id !== mainQ.id)
                    .map((q, i) => (
                      <span key={q.id}>
                        {i > 0 && " / "}
                        <Link href={`/question/${q.id}/`} className="link">
                          {q.text}
                        </Link>
                      </span>
                    ))}
                </p>
              )}
            </section>
          )}

          <section>
            <SectionTitle sub="横轴是年份，每条泳道是一个法域，点任意事件可回溯至起源">演化与溯源</SectionTitle>
            {laneEvents.length === 0 ? (
              <Empty>还没有收录演化事件。</Empty>
            ) : (
              <EvolutionLanes events={laneEvents} jurisdictions={ix.db.jurisdictions} conceptId={id} />
            )}
          </section>

          <section className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <SectionTitle sub="本专题的问题依赖这些上游专题">上游专题</SectionTitle>
                {upstream.size === 0 ? (
                  <Empty>没有上游专题，这是一个起点。</Empty>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {[...upstream].map(([cid, n]) => (
                      <li key={cid}>
                        <Link href={`/concept/${cid}/`} className="link">
                          {ix.concept.get(cid)?.name}
                        </Link>
                        <span className="text-xs text-ink-3">（{n} 条先决关系）</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <SectionTitle sub="这些下游专题受本专题立场牵动">下游专题</SectionTitle>
                {downstreamC.size === 0 ? (
                  <Empty>没有下游专题。</Empty>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {[...downstreamC].map(([cid, n]) => (
                      <li key={cid}>
                        <Link href={`/concept/${cid}/`} className="link">
                          {ix.concept.get(cid)?.name}
                        </Link>
                        <span className="text-xs text-ink-3">（{n} 条先决关系）</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {directRelations.length > 0 && (
              <ul className="grid gap-2 sm:grid-cols-2">
                {directRelations.map((r, i) => {
                  const other = r.from === id ? r.to : r.from;
                  return (
                    <li key={i} className="card p-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="chip">{RELATION_LABEL[r.type]}</span>
                        <Link href={`/concept/${other}/`} className="font-serif hover:underline">
                          {ix.concept.get(other)?.name}
                        </Link>
                        <StatusBadge item={r} compact />
                      </div>
                      {r.description && (
                        <p className="mt-1 text-xs text-ink-2">
                          <InlineRich text={r.description} ix={ix} />
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {local.nodes.length > 1 && <ConceptGraph nodes={local.nodes} edges={local.edges} height={380} />}
          </section>
        </div>

        {/* 3. 学说争论（合并原 对话 + 光谱 + 学者谱系） */}
        <div className="space-y-12">
          <section className="space-y-4">
            <SectionTitle sub="谁提出主张、谁作出回应">经典对话</SectionTitle>
            {dialogues.length === 0 ? (
              <Empty>还没有收录这个专题下的学者对话。</Empty>
            ) : (
              dialogues.map((d) => <DialogueThread key={d.id} d={d} ix={ix} />)
            )}
          </section>

          {spectra.length > 0 && (
            <section className="space-y-6">
              {spectra.map((s) => (
                <div key={s.id}>
                  <SectionTitle sub={s.description}>{s.title}</SectionTitle>
                  <SpectrumView spectrum={s} entities={spectrumEntities(ix, s)} jurisdictions={ix.db.jurisdictions} />
                </div>
              ))}
            </section>
          )}

          <section>
            <SectionTitle sub="与本专题相关的学者及其师承与思想渊源">学者谱系</SectionTitle>
            <Genealogy scholars={gen.scholars} edges={gen.edges} theories={gen.theories} jurisdictions={ix.db.jurisdictions} />
          </section>
        </div>

        {/* 4. 检验本专题（随堂 FSRS 自测） */}
        <section>
          <ConceptQuickCheck
            conceptId={id}
            conceptName={c.name}
            questionIds={questions.map((q) => q.id)}
          />
        </section>
      </Tabs>

      <ConceptProgressBar
        conceptId={id}
        stageLabel={curStep?.stageLabel}
        position={curStep?.positionInStage}
        totalInStage={curStep?.totalInStage}
        prev={prevStep ? { id: prevStep.id, name: prevStep.name } : undefined}
        next={nextStep ? { id: nextStep.id, name: nextStep.name } : undefined}
      />
    </>
  );
}
