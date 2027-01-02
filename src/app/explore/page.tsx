import type { Metadata } from "next";
import Link from "next/link";
import ExploreSubNav from "@/components/ExploreSubNav";
import HomeDirectory, { type DirectoryGroup } from "@/components/HomeDirectory";
import { getIndex } from "@/lib/content";
import { WIKI_RE } from "@/lib/graph";
import { AREA_LABEL, AREA_ORDER } from "@/lib/schema";

export const metadata: Metadata = {
  title: "总论专题",
  description: "按章节随时切入任意刑法专题，查看先决问题、学说争论并做随堂检验。",
};

const plain = (ix: ReturnType<typeof getIndex>, s?: string) =>
  (s ?? "").replace(WIKI_RE, (_m, kind, id, label) => {
    if (label) return label;
    if (kind === "concept") return ix.concept.get(id)?.name ?? id;
    if (kind === "scholar") return ix.scholar.get(id)?.name ?? id;
    if (kind === "theory") return ix.theory.get(id)?.name ?? id;
    if (kind === "crime") return ix.crime.get(id)?.name ?? id;
    return id;
  });

export default function ExplorePage() {
  const ix = getIndex();
  const { db } = ix;

  const groups: DirectoryGroup[] = AREA_ORDER.filter((a) => db.concepts.some((c) => c.area === a)).map((a) => ({
    area: a,
    label: AREA_LABEL[a],
    items: db.concepts
      .filter((c) => c.area === a)
      .sort((x, y) => (x.kind === y.kind ? 0 : x.kind === "foundation" ? -1 : 1))
      .map((c) => ({
        id: c.id,
        name: c.name,
        foundation: c.kind === "foundation",
        questionCount: ix.questionsOfConcept.get(c.id)?.length ?? 0,
        summary: plain(ix, c.summary),
      })),
  }));

  return (
    <div>
      <ExploreSubNav />
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-normal text-ink">总论专题</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-2">
            按刑法体系分卷切入任意专题，点进每个专题都能向上查先决问题、对照各家学说并做随堂检验。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="glass-pill inline-flex items-center gap-0.5 rounded-full p-1" role="navigation" aria-label="总论视图切换">
            <Link href="/explore/" aria-current="page" className="pill-active rounded-full px-3 py-1">
              列表
            </Link>
            <Link href="/system/" className="rounded-full px-3 py-1 text-ink-2 hover:text-ink">
              阶层树
            </Link>
            <Link href="/graph/" className="rounded-full px-3 py-1 text-ink-2 hover:text-ink">
              关系图
            </Link>
          </div>
          <Link href="/concepts/" className="text-ink-2 hover:text-ink hover:underline">
            全部 {db.questions.length} 问
          </Link>
          <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
          <Link href="/concepts/?tab=terms" className="text-ink-2 hover:text-ink hover:underline">
            {db.terms.length} 条术语辞典
          </Link>
        </div>
      </header>
      <HomeDirectory groups={groups} />
    </div>
  );
}
