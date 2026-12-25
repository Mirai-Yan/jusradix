import Link from "next/link";
import ExploreSubNav from "@/components/ExploreSubNav";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import { PageHeader } from "@/components/ui";
import { getIndex } from "@/lib/content";

export const metadata = { title: "学术光谱" };

export default function SpectraPage() {
  const ix = getIndex();
  return (
    <>
      <ExploreSubNav />
      <SchoolsSubNav />
      <PageHeader title="学术光谱">
        <p className="text-ink-2">光谱上的每个位置都是整理后的定位判断，每个点都附有依据说明，可以逐条查看。</p>
      </PageHeader>
      <div className="grid gap-3 md:grid-cols-2">
        {ix.db.spectra.map((s) => (
          <Link key={s.id} href={`/spectrum/${s.id}/`} className="card block p-4 hover:bg-surface-2">
            <div className="font-serif text-lg font-bold">{s.title}</div>
            <p className="mt-1 text-sm text-ink-2">
              {s.axes[0].left} ↔ {s.axes[0].right} · {s.placements.length} 个定位
            </p>
            <p className="mt-1 text-xs text-ink-3">专题：{ix.concept.get(s.concept)?.name}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
