import Link from "next/link";
import { notFound } from "next/navigation";
import CopyStatuteButton from "@/components/CopyStatuteButton";
import PrintButton from "@/components/PrintButton";
import ReportLink from "@/components/ReportLink";
import { InlineRich, termScope } from "@/components/RichText";
import TocLayout from "@/components/TocLayout";
import { LevelBadge, PageHeader, SectionTitle, StatusBadge } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { casesForConcept } from "@/lib/demo-cases";
import { NORMATIVE_DOC_KIND_LABEL } from "@/lib/schema";
import { workCitation } from "@/lib/view";

export const dynamicParams = false;

export function generateStaticParams() {
  return getIndex().db.crimes.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getIndex().crime.get(id)?.name ?? "罪名" };
}

export default async function CrimePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ix = getIndex();
  const c = ix.crime.get(id);
  if (!c) notFound();
  const all = ix.db.crimes;
  const i = all.findIndex((x) => x.id === id);
  const prev = all[i - 1];
  const next = all[i + 1];

  const directRelIds = new Set(c.related.map((r) => r.crime));
  const reverseRelated = all
    .filter((other) => other.id !== id && !directRelIds.has(other.id) && other.related.some((r) => r.crime === id))
    .map((other) => {
      const hit = other.related.find((r) => r.crime === id)!;
      return { crime: other.id, note: hit.note };
    });
  const hasRelated = c.related.length > 0 || reverseRelated.length > 0;
  const crimeQuestionIds = [
    ...c.issues,
    ...c.disputes.map((d) => d.questionId).filter((qid): qid is string => Boolean(qid)),
  ];
  const linkedCases = casesForConcept(crimeQuestionIds);
  const linkedConceptIds = [
    ...new Set(
      crimeQuestionIds
        .map((qid) => ix.question.get(qid)?.concept)
        .filter((cid): cid is string => Boolean(cid)),
    ),
  ];

  const mdLines: string[] = [
    `# ${c.name}${c.article ? `（刑法${c.article}）` : ""}`,
    `- 所属章节：${c.chapter}${c.section ? ` / ${c.section}` : ""}`,
  ];
  if (c.statuteText) mdLines.push("", "## 现行刑法条文", c.statuteText.trim());
  if (c.legalInterest) mdLines.push("", "## 保护法益", c.legalInterest);
  if (c.elements.length > 0) mdLines.push("", "## 构成要件", ...c.elements.map((e) => `- ${e}`));
  if (c.interpretations.length > 0) {
    mdLines.push(
      "",
      "## 司法解释与规范性文件",
      ...c.interpretations.map((d) => `- ${d.title}${d.docNo ? `（${d.docNo}）` : ""}`),
    );
  }
  if (c.practiceStance) mdLines.push("", "## 实务通行口径", c.practiceStance);
  if (c.disputes.length > 0) {
    mdLines.push("", "## 核心争议焦点");
    for (const d of c.disputes) {
      mdLines.push(`### ${d.title}`);
      for (const v of d.views) mdLines.push(`- **${v.school}**：${v.stance}`);
      mdLines.push(`- **实务立场**：${d.practice}`);
    }
  }
  const studyMarkdown = mdLines.join("\n");

  const terms = termScope();
  const toc = [
    ...(c.statuteText ? [{ id: "statute", label: "现行刑法条文" }] : []),
    { id: "interest", label: "保护法益" },
    { id: "elements", label: "构成要件" },
    ...(c.interpretations.length > 0 ? [{ id: "interpretations", label: "司法解释与规范性文件" }] : []),
    ...(c.practiceStance || c.disputes.length > 0 ? [{ id: "disputes", label: "争议焦点与实务立场" }] : []),
    ...(hasRelated ? [{ id: "related", label: "此罪与彼罪" }] : []),
    ...(linkedCases.length ? [{ id: "cases", label: "典型研习案" }] : []),
    ...(c.issues.length ? [{ id: "issues", label: "关联先决问题" }] : []),
  ];

  return (
    <TocLayout items={toc}>
      <PageHeader
        eyebrow={
          <Link href="/crimes/" className="inline-flex flex-wrap items-center gap-2 hover:underline">
            <span>分则罪名</span>
            <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
            <span>{c.chapter}</span>
            {c.section && (
              <>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span>{c.section}</span>
              </>
            )}
          </Link>
        }
        title={c.name}
      >
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {c.article ? (
            <span className="chip font-mono">刑法{c.article}</span>
          ) : (
            <span className="chip text-ink-3">条文号待补</span>
          )}
          {c.interpretations.length > 0 && (
            <span className="chip font-mono">{c.interpretations.length} 件司法解释与规定</span>
          )}
          {c.disputes.length > 0 && (
            <span className="chip font-mono">{c.disputes.length} 项争议焦点</span>
          )}
          <StatusBadge item={c} />
          <CopyStatuteButton
            payload={studyMarkdown}
            label="复制罪名精要"
            ariaLabel={`复制${c.name} Markdown 笔记`}
          />
          <PrintButton ariaLabel={`打印或导出${c.name}学习卡片为 PDF`} />
          <ReportLink target={`crimes:${c.id}`} />
        </div>
        {c.editorNote && <p className="mt-2 text-sm text-ink-3">编者注：{c.editorNote}</p>}
      </PageHeader>

      <div className="grid gap-8 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
        <div className="space-y-10 md:col-span-2 lg:col-span-1 xl:col-span-2">
          {/* 1. 现行刑法条文 */}
          {c.statuteText && (
            <section id="statute">
              <SectionTitle sub={c.statuteNote ?? "现行《中华人民共和国刑法》条文原文"}>现行刑法条文</SectionTitle>
              <blockquote className="rounded-xl border border-border bg-surface-2/70 px-5 py-4.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="font-mono text-xs font-medium text-ink-3">
                    中华人民共和国刑法 {c.article ?? ""}
                  </div>
                  <CopyStatuteButton article={c.article} text={c.statuteText} />
                </div>
                <div className="whitespace-pre-line font-serif text-[15px] leading-[1.9] text-ink">
                  {c.statuteText.trim()}
                </div>
              </blockquote>
            </section>
          )}

          {/* 2. 保护法益 */}
          <section id="interest">
            <SectionTitle>保护法益</SectionTitle>
            {c.legalInterest ? (
              <p className="prose-cn">
                <InlineRich text={c.legalInterest} ix={ix} terms={terms} />
              </p>
            ) : (
              <p className="text-sm text-ink-3">尚未整理。</p>
            )}
          </section>

          {/* 3. 构成要件 */}
          <section id="elements">
            <SectionTitle>构成要件</SectionTitle>
            {c.elements.length ? (
              <ul className="list-disc space-y-1.5 pl-5 text-ink-2">
                {c.elements.map((e, k) => (
                  <li key={k}>
                    <InlineRich text={e} ix={ix} terms={terms} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-3">尚未整理。</p>
            )}
          </section>

          {/* 4. 司法解释、部门规定与规范性文件 */}
          {c.interpretations.length > 0 && (
            <section id="interpretations">
              <SectionTitle sub="现行有效的立法解释、司法解释、部门规定、会议纪要与指导性案例">
                司法解释与规范性文件
              </SectionTitle>
              <div className="space-y-3">
                {c.interpretations.map((doc, idx) => (
                  <article key={`${doc.title}-${idx}`} className="card p-4.5">
                    <div className="flex flex-wrap items-center gap-y-1 text-xs text-ink-3">
                      <span className="font-medium text-ink-2">{NORMATIVE_DOC_KIND_LABEL[doc.kind]}</span>
                      <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                      <span>{doc.authority}</span>
                      {doc.docNo && (
                        <>
                          <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                          <span className="font-mono text-ink-2">{doc.docNo}</span>
                        </>
                      )}
                      {doc.effectiveDate ? (
                        <>
                          <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                          <span className="font-mono">{doc.effectiveDate} 施行</span>
                        </>
                      ) : doc.year ? (
                        <>
                          <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                          <span className="font-mono">{doc.year} 年</span>
                        </>
                      ) : null}
                    </div>
                    <h3 className="mt-2 font-serif text-base font-medium leading-snug text-ink">{doc.title}</h3>
                    {doc.keyPoints.length > 0 && (
                      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-[1.85] text-ink-2">
                        {doc.keyPoints.map((pt, k) => (
                          <li key={k}>
                            <InlineRich text={pt} ix={ix} terms={terms} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 5. 争议焦点（各家学说与实务立场） */}
          {(c.practiceStance || c.disputes.length > 0) && (
            <section id="disputes" className="space-y-4">
              <SectionTitle sub="对照各家学说观点与现行司法实务口径">争议焦点与实务立场</SectionTitle>
              {c.practiceStance && (
                <div className="rounded-xl border border-border bg-surface-2/70 p-4 text-sm leading-relaxed text-ink-2">
                  <div className="mb-1 text-xs font-medium text-ink">实务通行口径</div>
                  <InlineRich text={c.practiceStance} ix={ix} terms={terms} />
                </div>
              )}
              {c.disputes.map((d, idx) => (
                <article key={`${d.title}-${idx}`} className="card space-y-3 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif text-[17px] font-medium text-ink">{d.title}</h3>
                    {d.questionId && ix.question.has(d.questionId) && (
                      <Link href={`/question/${d.questionId}/`} className="link text-xs">
                        查看先决问题根系 →
                      </Link>
                    )}
                  </div>
                  <div className="space-y-2">
                    {d.views.map((v, k) => (
                      <div key={k} className="rounded-lg border border-border/80 bg-surface px-3.5 py-2.5 text-sm">
                        <div className="font-medium text-ink">{v.school}</div>
                        <p className="mt-1 leading-relaxed text-ink-2">
                          <InlineRich text={v.stance} ix={ix} terms={terms} />
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-accent-soft px-3.5 py-2.5 text-sm">
                    <span className="font-medium text-ink">实务立场</span>
                    <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2 align-middle" />
                    <span className="leading-relaxed text-ink-2">
                      <InlineRich text={d.practice} ix={ix} terms={terms} />
                    </span>
                  </div>
                </article>
              ))}
            </section>
          )}

          {/* 6. 此罪与彼罪 */}
          {hasRelated && (
            <section id="related">
              <SectionTitle sub={reverseRelated.length > 0 ? "含双向互见辨析" : undefined}>此罪与彼罪</SectionTitle>
              <ul className="space-y-2 text-sm">
                {c.related.map((r) => (
                  <li key={r.crime} className="leading-relaxed">
                    <Link href={`/crime/${r.crime}/`} className="link font-medium">
                      {ix.crime.get(r.crime)?.name}
                    </Link>
                    <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2 align-middle" />
                    <InlineRich text={r.note} ix={ix} />
                  </li>
                ))}
                {reverseRelated.map((r) => (
                  <li key={`rev-${r.crime}`} className="leading-relaxed text-ink-2">
                    <Link href={`/crime/${r.crime}/`} className="link font-medium">
                      {ix.crime.get(r.crime)?.name}
                    </Link>
                    <span className="ml-1.5 text-[11px] text-ink-3">互见</span>
                    <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2 align-middle" />
                    <InlineRich text={r.note} ix={ix} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 7. 典型研习案 */}
          {linkedCases.length > 0 && (
            <section id="cases">
              <SectionTitle sub="点击直达 0ms 交互式经典案情剖析与争点拆解">典型研习案</SectionTitle>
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

          {/* 8. 关联先决问题 */}
          {c.issues.length > 0 && (
            <section id="issues">
              <SectionTitle sub="这个罪名涉及的刑法争议问题">关联先决问题</SectionTitle>
              <ul className="space-y-2">
                {c.issues.map((qid) => {
                  const q = ix.question.get(qid)!;
                  return (
                    <li key={qid} className="flex flex-wrap items-center gap-2">
                      <LevelBadge level={q.level} />
                      <Link href={`/question/${qid}/`} className="font-serif hover:underline">
                        {q.text}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4 text-sm">
          <div className="card p-4">
            <div className="mb-1 text-ink-3">教材位置</div>
            {c.sources.map((s, k) => (
              <p key={k}>
                {workCitation(ix, s.work)}，第 {s.pages} 页
              </p>
            ))}
          </div>
          <div className="card space-y-2 p-4 text-xs">
            <div className="text-ink-3">延伸学习</div>
            <div className="flex flex-col gap-2">
              <Link href="/practice/?kind=crime-interest" className="link">
                检验 448 罪保护法益 →
              </Link>
              {linkedConceptIds.slice(0, 2).map((cid) => (
                <Link key={cid} href={`/compare/?concept=${cid}`} className="inline-flex items-center text-ink-2 hover:text-ink hover:underline">
                  <span className="shrink-0 text-ink-3">六法域</span>
                  <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2" />
                  <span>{ix.concept.get(cid)?.name} →</span>
                </Link>
              ))}
            </div>
          </div>
          <nav className="space-y-2" aria-label="相邻罪名">
            {prev && (
              <Link href={`/crime/${prev.id}/`} className="card block px-3.5 py-2.5 transition-colors hover:bg-surface-2">
                <div className="flex items-center justify-between text-[11px] text-ink-3">
                  <span>← 上一罪</span>
                  {prev.article && <span className="font-mono">{prev.article}</span>}
                </div>
                <div className="mt-0.5 font-serif text-sm font-medium text-ink">{prev.name}</div>
              </Link>
            )}
            {next && (
              <Link href={`/crime/${next.id}/`} className="card block px-3.5 py-2.5 transition-colors hover:bg-surface-2">
                <div className="flex items-center justify-between text-[11px] text-ink-3">
                  <span>下一罪 →</span>
                  {next.article && <span className="font-mono">{next.article}</span>}
                </div>
                <div className="mt-0.5 font-serif text-sm font-medium text-ink">{next.name}</div>
              </Link>
            )}
          </nav>
        </aside>
      </div>
    </TocLayout>
  );
}
