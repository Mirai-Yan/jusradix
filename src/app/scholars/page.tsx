import Link from "next/link";
import ExploreSubNav from "@/components/ExploreSubNav";
import Genealogy from "@/components/Genealogy";
import ScholarDirectory, { type ScholarRow } from "@/components/ScholarDirectory";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import { PageHeader, SectionTitle } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { genealogyData } from "@/lib/view";

export const metadata = { title: "学者与师承谱系" };

export default function ScholarsPage() {
  const ix = getIndex();
  const jurs = [...ix.db.jurisdictions].sort((a, b) => a.order - b.order);
  const allIds = new Set(ix.db.scholars.map((s) => s.id));
  const gen = genealogyData(ix, allIds);
  const teacherEdgesCount = gen.edges.filter((e) => e.kind === "teacher").length;

  const rows: ScholarRow[] = [...ix.db.scholars]
    .sort((a, b) => (a.born ?? 3000) - (b.born ?? 3000))
    .map((s) => ({
      id: s.id,
      name: s.name,
      nameOriginal: s.nameOriginal,
      jurisdiction: s.jurisdiction,
      born: s.born,
      died: s.died,
      affiliations: s.affiliations,
      teacherNames: s.teachers.map((tid) => ix.scholar.get(tid)?.name).filter((x): x is string => Boolean(x)),
      linkCount: s.links.length,
    }));

  return (
    <div className="space-y-10">
      <div>
        <ExploreSubNav />
        <SchoolsSubNav />
        <PageHeader title={`${ix.db.scholars.length} 位刑法学者与师承谱系`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-ink-2">
              收录六大法域 {ix.db.scholars.length} 位代表性刑法学家、{teacherEdgesCount} 条正式师承脉络与 {ix.db.works.length} 部代表著作，点任意学者查看完整师承、代表作与权威来源链接。
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <Link href="/practice/?kind=scholar-stance" className="link">
                大师精细立场自测 →
              </Link>
              <span aria-hidden className="inline-block h-3 w-px bg-border-2" />
              <Link href="/jurisdictions/" className="text-ink-3 hover:text-ink hover:underline">
                六个法域总览 →
              </Link>
            </div>
          </div>
        </PageHeader>
      </div>

      <section>
        <SectionTitle sub="实线为正式师承（导师 → 学生），虚线为学术思想影响，点节点直接打开学者页">
          全站师承谱系图
        </SectionTitle>
        <Genealogy
          scholars={gen.scholars}
          edges={gen.edges}
          theories={gen.theories}
          jurisdictions={ix.db.jurisdictions}
        />
      </section>

      <section>
        <SectionTitle sub="按法域与出生年份排列，可按姓名、外文名、院校或导师快速检索">全部学者名录</SectionTitle>
        <ScholarDirectory
          jurisdictions={jurs.map((j) => ({ id: j.id, name: j.name }))}
          scholars={rows}
        />
      </section>
    </div>
  );
}
