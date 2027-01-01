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
            <div className="font-serif text-lg font-bold text-ink">{s.title}</div>
            <p className="mt-1.5 flex flex-wrap items-center text-sm text-ink-2">
              <span>{s.axes[0].left} ↔ {s.axes[0].right}</span>
              <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
              <span className="font-mono text-xs text-ink-3">{s.placements.length} 个定位</span>
            </p>
            <p className="mt-1.5 inline-flex items-center text-xs text-ink-3">
              <span>专题</span>
              <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
              <span className="text-ink-2">{ix.concept.get(s.concept)?.name}</span>
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
