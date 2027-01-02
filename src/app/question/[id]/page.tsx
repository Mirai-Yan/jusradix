import Link from "next/link";
import { notFound } from "next/navigation";
import BookViews from "@/components/BookViews";
import BookmarkButton from "@/components/BookmarkButton";
import LearningGuide from "@/components/LearningGuide";
import MyLibraryPanel from "@/components/MyLibraryPanel";
import PrintButton from "@/components/PrintButton";
import QuestionViewShell from "@/components/QuestionViewShell";
import QuestionWorkbench from "@/components/QuestionWorkbench";
import ReportLink from "@/components/ReportLink";
import { InlineRich, RichText, termScope } from "@/components/RichText";
import TocLayout from "@/components/TocLayout";
import { LevelBadge, SectionTitle, StatusBadge } from "@/components/ui";
import { sliceBundleForQuestion } from "@/lib/bundle";
import { COMPARE_MATRIX } from "@/lib/compare-matrix";
import { getIndex } from "@/lib/content";
import { findConceptPlacement } from "@/lib/crime-system-tree";
import { casesForQuestion } from "@/lib/demo-cases";
import { ONLINE_DEMO } from "@/lib/deploy";
import { WIKI_RE, answerLabel, theoryAnswer } from "@/lib/graph";
import { guideData } from "@/lib/guide";

export const dynamicParams = false;

export function generateStaticParams() {
  return getIndex().db.questions.map((q) => ({ id: q.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = getIndex().question.get(id);
  const desc = q?.summary?.replace(WIKI_RE, (_m, _k, wid, label) => label ?? wid).slice(0, 140);
  return {
    title: q ? q.text : "问题",
    ...(desc ? { description: desc } : {}),
  };
}

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ix = getIndex();
  const q = ix.question.get(id);
  if (!q) notFound();
  const concept = ix.concept.get(q.concept)!;
  const bundle = sliceBundleForQuestion(ix, q.id);
  const guide = guideData(ix, q.id)!;

  const stances = ix.db.theories
    .map((t) => ({ t, ta: theoryAnswer(ix, t.id, q.id) }))
    .filter((x) => x.ta);
  const deviations = ix.db.scholarPositions.filter((sp) => sp.question === q.id);
  const linkedCases = casesForQuestion(q.id);
  const placement = findConceptPlacement(concept.id);
  const linkedCompares = COMPARE_MATRIX.filter((r) => r.conceptId === concept.id);
  const hasBook = (ix.bookViewsOfQuestion.get(q.id) ?? []).length > 0;

  const headTerms = termScope();
  const answerTerms = termScope();
  const stanceTerms = termScope();

  const toc = [
    { id: "answers", label: "可能的答案" },
    { id: "prereq", label: "先决问题" },
    { id: "hooks", label: "学习顺序与挂钩" },
    ...(hasBook ? [{ id: "book", label: "教科书观点" }] : []),
    { id: "stances", label: "各家立场" },
    ...(ONLINE_DEMO ? [] : [{ id: "library", label: "我的资料" }]),
  ];

  const referenceView = (
    <TocLayout items={toc}>
      <section id="answers" className="mb-12">
        <SectionTitle sub="围绕这个问题的几种回答">可能的答案</SectionTitle>
        <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {q.answers.map((a) => (
            <li key={a.id} className="card p-4">
              <div className="font-serif text-[15px] font-semibold text-ink">{a.label}</div>
              {a.summary && (
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                  <InlineRich text={a.summary} ix={ix} terms={answerTerms} />
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section id="prereq" className="mb-10">
        <QuestionWorkbench bundle={bundle} questionId={q.id} hooksId="hooks" />
      </section>

      <BookViews ix={ix} views={ix.bookViewsOfQuestion.get(q.id) ?? []} terms={termScope()} />

      <section id="stances" className="mb-10">
        <SectionTitle sub="点学说名进入透镜，查看它在其他问题上的一贯立场">各家立场</SectionTitle>
        {stances.length === 0 ? (
          <p className="text-sm text-ink-3">暂时还没有收录各学说在这个问题上的立场。</p>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {stances.map(({ t, ta }) => (
              <div key={t.id} className="py-4">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link href={`/lens/?theory=${t.id}`} className="font-serif text-base font-semibold hover:underline">
                    {t.name}
                  </Link>
                  <span className="font-serif text-sm font-medium text-accent-ink">{answerLabel(ix, q.id, ta!.answer)}</span>
                  {ta!.own && <span className="text-xs text-ink-3">该学说本身的主张</span>}
                  {ta!.position && <StatusBadge item={ta!.position} compact />}
                  {ta!.position && <ReportLink target={`positions:${t.id}@${q.id}`} />}
                </div>
                {ta!.position?.derivation.length ? (
                  <ol className="chain mt-2.5">
                    {ta!.position.derivation.map((d, i) => (
                      <li key={i} className={i === ta!.position!.derivation.length - 1 ? "chain-end text-sm text-ink-2" : "chain-link text-sm text-ink-2"}>
                        <InlineRich text={d} ix={ix} terms={stanceTerms} />
                      </li>
                    ))}
                  </ol>
                ) : null}
                {ta!.position?.note && (
                  <p className="mt-1.5 text-xs text-ink-3">
                    <InlineRich text={ta!.position.note} ix={ix} />
                  </p>
                )}
                {ta!.position?.alternatives.map((a, i) => (
                  <p key={i} className="mt-1 text-xs text-ink-3">
                    阵营内另说「{answerLabel(ix, q.id, a.answer)}」 <InlineRich text={a.note} ix={ix} />
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
        {deviations.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-2.5 text-sm font-semibold">代表学者个人立场（{deviations.length} 位）</h3>
            <ul className="space-y-2.5 text-sm">
              {deviations.map((d) => (
                <li key={d.scholar} className="card p-3.5">
                  <div className="flex flex-wrap items-center gap-y-1">
                    <Link href={`/scholar/${d.scholar}/`} className="font-serif font-semibold text-ink hover:underline">
                      {ix.scholar.get(d.scholar)?.name}
                    </Link>
                    <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                    <span className="text-xs text-ink-3">不同于{ix.theory.get(d.deviatesFrom)?.name}</span>
                    <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                    <span className="font-serif text-[13px] font-medium text-accent-ink">
                      主张「{answerLabel(ix, q.id, d.answer)}」
                    </span>
                    <span className="ml-2">
                      <StatusBadge item={d} compact />
                    </span>
                  </div>
                  {d.note && <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{d.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <MyLibraryPanel questionId={q.id} query={q.text} />
    </TocLayout>
  );

  return (
    <div>
      {/* 极简单行面包屑与状态栏 */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 text-xs text-ink-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/concept/${concept.id}/`} className="hover:text-ink hover:underline">
            {concept.name}
          </Link>
          <span>/</span>
          <LevelBadge level={q.level} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge item={q} />
          <BookmarkButton href={`/question/${q.id}/`} title={q.text} kind="问题" />
          <PrintButton ariaLabel={`打印或导出问题页为 PDF`} />
          <ReportLink target={`questions:${q.id}`} />
        </div>
      </div>

      <header className="mb-9 border-b border-border pb-7">
        <h1 className="font-serif text-2xl font-bold leading-snug sm:text-[32px]">{q.text}</h1>
        {q.summary && (
          <div className="mt-4 max-w-3xl border-l-2 border-border-2 pl-4">
            <RichText text={q.summary} ix={ix} terms={headTerms} className="prose-cn text-[15px] text-ink-2" />
          </div>
        )}
        {(placement || linkedCompares.length > 0 || linkedCases.length > 0) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            {placement && (
              <Link
                href={`/system/?focus=${concept.id}`}
                className="glass-pill inline-flex items-center rounded-full px-3 py-1 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
              >
                <span className="text-[10px] text-ink-3">罗克辛阶层</span>
                <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2" />
                <span className="font-mono text-[11px] opacity-75">{placement.tierNumeral}</span>
                <span className="ml-1 font-serif text-ink">
                  {placement.tierTitle.replace(/^第.+?阶层：/, "").replace(/（.+?）$/, "")}
                </span>
                <span aria-hidden className="ml-1.5 opacity-60">→</span>
              </Link>
            )}
            {linkedCompares.length > 0 && (
              <Link
                href={`/compare/?concept=${concept.id}`}
                className="glass-pill inline-flex items-center rounded-full px-3 py-1 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
              >
                <span className="text-[10px] text-ink-3">六法域对照</span>
                <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2" />
                <span className="font-serif text-ink">{linkedCompares.length} 项同题对比</span>
                <span aria-hidden className="ml-1.5 opacity-60">→</span>
              </Link>
            )}
            {linkedCases.map((cs) => (
              <Link
                key={cs.id}
                href={`/case/?demo=${cs.id}`}
                className="glass-pill inline-flex items-center rounded-full px-3 py-1 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
              >
                <span className="text-[10px] text-ink-3">典型案例</span>
                <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2" />
                <span className="font-serif text-ink">{cs.title}</span>
                <span aria-hidden className="ml-1.5 opacity-60">↗</span>
              </Link>
            ))}
          </div>
        )}
      </header>

      <QuestionViewShell
        reference={referenceView}
        guided={
          <div className="max-w-3xl">
            <LearningGuide bundle={bundle} data={guide} />
          </div>
        }
      />
    </div>
  );
}
