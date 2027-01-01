import Link from "next/link";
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
    hasStatute: Boolean(c.statuteText),
    interpCount: c.interpretations.length,
    disputeCount: c.disputes.length,
    issueCount: c.issues.length,
  }));
  return (
    <>
      <ExploreSubNav />
      <PageHeader title="刑法分则罪名">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="max-w-3xl text-ink-2">
            按刑法分则十章排列，共 {rows.length} 个罪名，已全量录齐现行《中华人民共和国刑法（2023修正）》条文原文及单行刑法，全部 {rows.length} 罪均配备争议焦点、各家学说、现行实务立场、此罪与彼罪辨析及总则先决问题关联，并配套司法解释与规范性文件。教材页码对应{workCitation(ix, "zmk-xingfaxue-7")}。
          </p>
          <Link href="/practice/?kind=crime-interest" className="link shrink-0 text-xs">
            分则核心罪名法益自测 →
          </Link>
        </div>
      </PageHeader>
      <CrimeIndex rows={rows} />
    </>
  );
}
