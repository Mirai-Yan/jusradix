import Link from "next/link";
import ExploreSubNav from "@/components/ExploreSubNav";
import GlossaryBrowser, { type GlossaryItem } from "@/components/GlossaryBrowser";
import { IconStar } from "@/components/icons";
import { LevelBadge, PageHeader, SectionTitle } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { AREA_LABEL, AREA_ORDER } from "@/lib/schema";

export const metadata = { title: "专题目录与术语辞典" };

export default function ConceptsPage() {
  const ix = getIndex();
  const groups = AREA_ORDER.map((a) => ({
    title: AREA_LABEL[a],
    list: ix.db.concepts
      .filter((c) => c.area === a)
      .sort((x, y) => (x.kind === y.kind ? 0 : x.kind === "foundation" ? -1 : 1)),
  })).filter((g) => g.list.length > 0);

  const glossaryItems: GlossaryItem[] = ix.db.terms.map((t) => ({
    id: t.id,
    term: t.term,
    short: t.short,
    definition: t.definition,
    original: t.original,
    conceptId: t.concept,
    conceptName: t.concept ? ix.concept.get(t.concept)?.name : undefined,
  }));

  const topicGrid = (
    <div className="space-y-10">
      {groups.map((g) => (
        <section key={g.title}>
          <SectionTitle>{g.title}</SectionTitle>
          <div className="grid gap-3 md:grid-cols-2">
            {g.list.map((c) => (
              <div key={c.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-y-1">
                  <Link href={`/concept/${c.id}/`} prefetch={false} className="font-serif text-lg font-bold hover:underline">
                    {c.kind === "foundation" && (
                      <span className="mr-1 text-accent-ink">
                        <IconStar size={13} filled />
                        <span className="sr-only">根据论</span>
                      </span>
                    )}
                    {c.name}
                  </Link>
                  <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                  <span className="text-xs text-ink-3">
                    {c.tradition === "common" ? "英美法系" : c.tradition === "both" ? "两大法系" : "大陆法系"}
                  </span>
                  <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                  <span className="font-mono text-xs tabular-nums text-ink-3">
                    {(ix.questionsOfConcept.get(c.id) ?? []).length} 个争点
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {(ix.questionsOfConcept.get(c.id) ?? []).map((q) => (
                    <li key={q.id} className="flex items-start gap-2">
                      <span className="shrink-0 scale-90">
                        <LevelBadge level={q.level} />
                      </span>
                      <Link href={`/question/${q.id}/`} prefetch={false} className="hover:underline">
                        {q.text}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );

  return (
    <>
      <ExploreSubNav />
      <PageHeader eyebrow="索引" title={`全部 ${ix.db.concepts.length} 个专题与 ${ix.db.terms.length} 条术语`}>
        <p className="text-ink-2">每个专题都有溯源、对话、谱系、关系与光谱；亦可切换查阅中、德、日、英对照刑法术语辞典。</p>
      </PageHeader>
      <GlossaryBrowser
        terms={glossaryItems}
        topicSlot={topicGrid}
        conceptCount={ix.db.concepts.length}
        questionCount={ix.db.questions.length}
      />
    </>
  );
}
