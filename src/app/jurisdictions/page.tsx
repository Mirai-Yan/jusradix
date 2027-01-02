import Link from "next/link";
import EvolutionLanes from "@/components/EvolutionLanes";
import ExploreSubNav from "@/components/ExploreSubNav";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import { JurDot, PageHeader, SectionTitle } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { toLaneEvents } from "@/lib/view";

export const metadata = { title: "六个法域" };

export default function JurisdictionsPage() {
  const ix = getIndex();
  const jurs = [...ix.db.jurisdictions].sort((a, b) => a.order - b.order);
  return (
    <>
      <ExploreSubNav />
      <SchoolsSubNav />
      <PageHeader title="两大法系与六个法域">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-ink-2">英美法系取英格兰与威尔士、美国；大陆法系取德国、日本、台湾地区、中国大陆。</p>
          <Link href="/scholars/" className="link text-xs">
            查看全部学者名录 →
          </Link>
        </div>
      </PageHeader>
      <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {jurs.map((j) => {
          const sCount = ix.db.scholars.filter((s) => s.jurisdiction === j.id).length;
          const eCount = ix.db.events.filter((e) => e.jurisdiction === j.id).length;
          const wCount = ix.db.works.filter((w) => w.jurisdiction === j.id).length;
          return (
            <Link key={j.id} href={`/jurisdiction/${j.id}/`} className="card flex flex-col justify-between p-4 transition-colors hover:bg-surface-2">
              <div>
                <div className="flex items-center gap-2">
                  <JurDot id={j.id} size={10} />
                  <span className="font-serif text-lg font-bold">{j.name}</span>
                  <span className="ml-auto text-xs text-ink-3">{j.tradition === "common" ? "英美法系" : "大陆法系"}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{j.summary}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5 font-mono text-[11px] tabular-nums text-ink-3">
                <span>{sCount} 位学者</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span>{eCount} 条里程碑</span>
                <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                <span>{wCount} 部文献</span>
              </div>
            </Link>
          );
        })}
      </div>
      <SectionTitle sub="所有专题的事件放在一起">全部演化事件</SectionTitle>
      <EvolutionLanes events={toLaneEvents(ix, ix.db.events)} jurisdictions={ix.db.jurisdictions} />
    </>
  );
}
