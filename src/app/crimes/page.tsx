import CrimeIndex from "@/components/CrimeIndex";
import ExploreSubNav from "@/components/ExploreSubNav";
import { PageHeader } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { workCitation } from "@/lib/view";

export const metadata = { title: "分则罪名" };

export default function CrimesPage() {
  const ix = getIndex();
  const rows = ix.db.crimes.map((c) => ({
    id: c.id,
    name: c.name,
    chapter: c.chapter,
    section: c.section,
    article: c.article,
    pages: c.sources[0]?.pages,
    done: c.elements.length > 0 || !!c.legalInterest,
    hasStatute: Boolean(c.statuteText || c.interpretations.length > 0 || c.disputes.length > 0),
  }));
  return (
    <>
      <ExploreSubNav />
      <PageHeader title="刑法分则罪名">
        <p className="max-w-3xl text-ink-2">
          按刑法分则十章排列，共 {rows.length} 个罪名。章节与教材页码对应{workCitation(ix, "zmk-xingfaxue-7")}，可按罪名或刑法条文号直接检索。
        </p>
      </PageHeader>
      <CrimeIndex rows={rows} />
    </>
  );
}
