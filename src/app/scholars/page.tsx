import Link from "next/link";
import ExploreSubNav from "@/components/ExploreSubNav";
import Genealogy from "@/components/Genealogy";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import { JurDot, PageHeader, SectionTitle } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { genealogyData } from "@/lib/view";

export const metadata = { title: "学者与师承谱系" };

export default function ScholarsPage() {
  const ix = getIndex();
  const jurs = [...ix.db.jurisdictions].sort((a, b) => a.order - b.order);
  const allIds = new Set(ix.db.scholars.map((s) => s.id));
  const gen = genealogyData(ix, allIds);
  const teacherEdgesCount = gen.edges.filter((e) => e.kind === "teacher").length;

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
            <Link href="/jurisdictions/" className="link text-xs">
              切换到六个法域总览 →
            </Link>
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
        <SectionTitle sub="按法域与出生年份排列">全部学者名录</SectionTitle>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {jurs.map((j) => (
            <section key={j.id}>
              <h2 className="mb-2.5 flex items-center gap-2 font-serif text-lg font-bold">
                <JurDot id={j.id} size={10} />
                {j.name}
              </h2>
              <ul className="space-y-1.5 text-sm">
                {ix.db.scholars
                  .filter((s) => s.jurisdiction === j.id)
                  .sort((a, b) => (a.born ?? 3000) - (b.born ?? 3000))
                  .map((s) => {
                    const teacherNames = s.teachers
                      .map((tid) => ix.scholar.get(tid)?.name)
                      .filter(Boolean);
                    return (
                      <li key={s.id} className="leading-snug">
                        <Link href={`/scholar/${s.id}/`} prefetch={false} className="link font-medium">
                          {s.name}
                        </Link>
                        <span className="text-ink-3">
                          {s.nameOriginal && s.nameOriginal !== s.name ? ` ${s.nameOriginal}` : ""}
                          {s.born ? ` ${s.born}–${s.died ?? ""}` : ""}
                        </span>
                        {teacherNames.length > 0 && (
                          <span className="ml-1.5 text-xs text-ink-3">师从 {teacherNames.join("、")}</span>
                        )}
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
