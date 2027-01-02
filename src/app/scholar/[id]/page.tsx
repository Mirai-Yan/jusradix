import Link from "next/link";
import { notFound } from "next/navigation";
import Genealogy from "@/components/Genealogy";
import PrintButton from "@/components/PrintButton";
import ReportLink from "@/components/ReportLink";
import { RichText } from "@/components/RichText";
import ScholarStanceList, { type ScholarStanceItem } from "@/components/ScholarStanceList";
import ScholarWikiCard from "@/components/ScholarWikiCard";
import TocLayout from "@/components/TocLayout";
import { JurChip, PageHeader, SectionTitle, StatusBadge } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { answerLabel } from "@/lib/graph";
import { genealogyData, workCitation } from "@/lib/view";

export const dynamicParams = false;

export function generateStaticParams() {
  return getIndex().db.scholars.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getIndex().scholar.get(id)?.name ?? "学者" };
}

export default async function ScholarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ix = getIndex();
  const s = ix.scholar.get(id);
  if (!s) notFound();
  const { db } = ix;

  const students = db.scholars.filter((x) => x.teachers.includes(id));
  const influenced = db.scholars.filter((x) => x.influencedBy.includes(id));
  const works = db.works.filter((w) => w.authors.includes(id)).sort((a, b) => a.year - b.year);
  const events = db.events.filter((e) => e.scholars.includes(id)).sort((a, b) => a.year - b.year);
  const theories = db.theories.filter((t) => t.proponents.includes(id));
  const deviations = db.scholarPositions.filter((sp) => sp.scholar === id);
  const stanceItems: ScholarStanceItem[] = deviations.map((d) => {
    const q = ix.question.get(d.question);
    const concept = q ? ix.concept.get(q.concept) : undefined;
    return {
      questionId: d.question,
      questionText: q?.text ?? d.question,
      conceptId: concept?.id ?? "",
      conceptName: concept?.name ?? "相关专题",
      answerLabel: answerLabel(ix, d.question, d.answer),
      deviatesFromName: ix.theory.get(d.deviatesFrom)?.name ?? d.deviatesFrom,
      note: d.note,
    };
  });
  const turns = db.dialogues.flatMap((d) => d.turns.filter((t) => t.scholar === id).map((t) => ({ d, t })));
  const placements = db.spectra.flatMap((sp) => sp.placements.filter((p) => p.entity === `scholar:${id}`).map((p) => ({ sp, p })));

  // 收集 2 跳正式师承邻域（祖师/老师/本人/学生/再传弟子），有正式师承边时展示局部谱系图
  const localIds = new Set<string>([id]);
  for (const tid of s.teachers) {
    localIds.add(tid);
    const t = ix.scholar.get(tid);
    if (t) for (const gtid of t.teachers) localIds.add(gtid);
  }
  for (const st of students) {
    localIds.add(st.id);
    for (const gst of db.scholars.filter((x) => x.teachers.includes(st.id))) {
      localIds.add(gst.id);
    }
  }
  const localGen = genealogyData(ix, localIds);
  const showLocalGen = localGen.edges.some((e) => e.kind === "teacher");

  const People = ({ ids }: { ids: string[] }) =>
    ids.length === 0 ? (
      <span className="text-ink-3">未收录</span>
    ) : (
      <>
        {ids.map((x, i) => (
          <span key={x}>
            {i > 0 && "、"}
            <Link href={`/scholar/${x}/`} className="link">
              {ix.scholar.get(x)?.name ?? x}
            </Link>
          </span>
        ))}
      </>
    );

  const toc = [
    { id: "lineage", label: "谱系与学说" },
    ...(stanceItems.length ? [{ id: "stance", label: `争点立场（${stanceItems.length}）` }] : []),
    { id: "works", label: "著作" },
    ...(events.length ? [{ id: "events", label: "演化事件" }] : []),
    ...(turns.length ? [{ id: "dialogue", label: "学者对话" }] : []),
  ];

  return (
    <TocLayout items={toc}>
      <PageHeader eyebrow="学者" title={s.name}>
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
          {s.nameOriginal && s.nameOriginal !== s.name && (
            <>
              <span>{s.nameOriginal}</span>
              <span aria-hidden className="inline-block h-3 w-px bg-border-2" />
            </>
          )}
          {s.born && (
            <>
              <span className="font-mono text-xs text-ink-3">
                {s.born}–{s.died ?? ""}
              </span>
              <span aria-hidden className="inline-block h-3 w-px bg-border-2" />
            </>
          )}
          <JurChip id={s.jurisdiction} label={ix.jurisdiction.get(s.jurisdiction)?.name ?? s.jurisdiction} />
          {s.affiliations.map((a) => (
            <span key={a} className="chip">
              {a}
            </span>
          ))}
          <StatusBadge item={s} />
          <ReportLink target={`scholars:${s.id}`} />
          <PrintButton />
        </div>
        <RichText text={s.bio} ix={ix} className="prose-cn mt-3 max-w-3xl" />
        {s.links.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {s.links.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noreferrer"
                className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-ink-2 hover:text-ink"
              >
                <span>{l.label}</span>
                <span aria-hidden className="opacity-65">↗</span>
              </a>
            ))}
          </div>
        )}
        {s.editorNote && <p className="mt-1 text-sm text-ink-3">编者注：{s.editorNote}</p>}
      </PageHeader>

      {ix.scholarWiki.get(id) && <ScholarWikiCard w={ix.scholarWiki.get(id)!} />}

      <div className="grid gap-10 md:grid-cols-2">
        <section id="lineage">
          <SectionTitle sub="正式博士/硕士指导教授与学术思想渊源">师承与谱系</SectionTitle>
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-ink-3">老师</dt>
              <dd><People ids={s.teachers} /></dd>
            </div>
            <div>
              <dt className="text-ink-3">学生</dt>
              <dd><People ids={students.map((x) => x.id)} /></dd>
            </div>
            <div>
              <dt className="text-ink-3">受其影响</dt>
              <dd><People ids={s.influencedBy} /></dd>
            </div>
            <div>
              <dt className="text-ink-3">影响了</dt>
              <dd><People ids={influenced.map((x) => x.id)} /></dd>
            </div>
          </dl>
        </section>

        <section>
          <SectionTitle sub="所属主要学派与二维学术光谱中的定位">学说与光谱定位</SectionTitle>
          {theories.length === 0 && placements.length === 0 ? (
            <p className="text-sm text-ink-3">尚未归入特定学派或二维光谱。</p>
          ) : (
            <div className="space-y-4">
              {theories.length > 0 && (
                <ul className="space-y-2 text-sm">
                  {theories.map((t) => (
                    <li key={t.id} className="leading-relaxed">
                      <span className="text-xs text-ink-3">代表学说</span>
                      <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                      <Link href={`/lens/?theory=${t.id}`} className="link font-serif font-medium">{t.name}</Link>
                      <span className="ml-1.5 text-xs text-ink-3">
                        （{ix.question.get(t.question)?.text} → {answerLabel(ix, t.question, t.answer)}）
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {placements.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-medium text-ink-3">二维学术光谱定位（{placements.length} 处）</h3>
                  <ul className="space-y-2 text-sm">
                    {placements.map(({ sp, p }, i) => (
                      <li key={i} className="leading-relaxed">
                        <Link href={`/spectrum/${sp.id}/`} className="link font-serif">{sp.title}</Link>
                        <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-3">
                          {p.year && (
                            <>
                              <span>{p.year} 年</span>
                              <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                            </>
                          )}
                          <span>{Math.round(p.x * 100)}/100</span>
                        </span>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{p.rationale}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {stanceItems.length > 0 && (
        <section id="stance" className="mt-10">
          <SectionTitle sub="该学者在各刑法具体争议问题上的明确观点与学派差异">具名争点立场</SectionTitle>
          <ScholarStanceList items={stanceItems} />
        </section>
      )}

      {showLocalGen && (
        <section className="mt-10">
          <SectionTitle sub="该学者的师门上下两代正式师承与学术影响，点击任意节点跳转">师门谱系图</SectionTitle>
          <Genealogy
            scholars={localGen.scholars}
            edges={localGen.edges}
            theories={localGen.theories}
            jurisdictions={ix.db.jurisdictions}
          />
        </section>
      )}

      <section id="works" className="mt-10">
        <SectionTitle sub="经核验的代表性专著、教科书与经典论文">著作与文献</SectionTitle>
        {works.length === 0 ? (
          <p className="text-sm text-ink-3">未收录。</p>
        ) : (
          <ul className="space-y-2 text-sm text-ink-2">
            {works.map((w) => (
              <li key={w.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span>{workCitation(ix, w.id)}</span>
                {w.url && (
                  <a
                    href={w.url}
                    target="_blank"
                    rel="noreferrer"
                    className="link text-xs"
                  >
                    {w.urlLabel ?? "书目链接"} ↗
                  </a>
                )}
                <StatusBadge item={w} compact />
              </li>
            ))}
          </ul>
        )}
      </section>

      {events.length > 0 && (
        <section id="events" className="mt-10">
          <SectionTitle>参与的演化事件</SectionTitle>
          <ul className="space-y-1.5 text-sm">
            {events.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-y-0.5">
                <span className="font-mono text-xs tabular-nums text-ink-3">{e.year}</span>
                <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                <Link href={`/jurisdiction/${e.jurisdiction}/#${e.id}`} className="link">{e.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {turns.length > 0 && (
        <section id="dialogue" className="mt-10">
          <SectionTitle>在学者对话中</SectionTitle>
          <ul className="space-y-3 text-sm">
            {turns.map(({ d, t }) => (
              <li key={`${d.id}-${t.id}`} className="card p-3">
                <Link href={`/concept/${d.concept}/?tab=debate`} className="text-ink-3 hover:underline">{d.title}</Link>
                <p className="prose-cn mt-1">{t.claim}</p>
                {t.work && <p className="mt-0.5 text-xs text-ink-3">{workCitation(ix, t.work)}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </TocLayout>
  );
}
