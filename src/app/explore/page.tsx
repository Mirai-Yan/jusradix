import type { Metadata } from "next";
import Link from "next/link";
import ExploreSubNav from "@/components/ExploreSubNav";
import HomeDirectory, { type DirectoryGroup } from "@/components/HomeDirectory";
import { getIndex } from "@/lib/content";
import { WIKI_RE } from "@/lib/graph";
import { AREA_LABEL, AREA_ORDER } from "@/lib/schema";

export const metadata: Metadata = {
  title: "专题",
  description: "随时切入任意刑法专题，畅通浏览全部 95 个核心专题、繁星图、448 罪名、六法域对照与学术光谱。",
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
          <h1 className="font-serif text-3xl font-normal text-ink">任选专题自由研读</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-2">
            按总分论分卷切入任意专题，点进每个专题都能向上溯源、对照学派交锋并随堂检验。
          </p>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-ink-3">
          <span>{db.concepts.length} 专题</span>
          <span>{db.questions.length} 问题</span>
          <Link href="/concepts/" className="font-sans text-ink-2 hover:text-ink hover:underline">
            展开全部问题一览
          </Link>
        </div>
      </header>
      <HomeDirectory groups={groups} />
    </div>
  );
}
