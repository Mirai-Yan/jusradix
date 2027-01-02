import ExploreSubNav from "@/components/ExploreSubNav";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import SpectraClient, { type SpectrumCardItem, type StageTab } from "@/components/SpectraClient";
import { PageHeader } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { ROADMAP_STAGES } from "@/lib/roadmap";

export const metadata = { title: "学术光谱" };

export default function SpectraPage() {
  const ix = getIndex();
  const stageOfSpectrum = new Map<string, { id: string; short: string }>();
  const stages: StageTab[] = ROADMAP_STAGES.map((st) => {
    const short = `${st.num} ${st.title}`;
    for (const sid of st.spectra) stageOfSpectrum.set(sid, { id: st.id, short });
    return { id: st.id, short };
  });

  const items: SpectrumCardItem[] = ix.db.spectra.map((s) => {
    const st = stageOfSpectrum.get(s.id) ?? { id: "stage-1", short: "01 刑法基础与解释方法" };
    const scholarNames = s.placements
      .map((p) => {
        const [kind, id] = p.entity.split(":");
        if (kind === "scholar") return ix.scholar.get(id)?.name ?? id;
        if (kind === "theory") return ix.theory.get(id)?.name ?? id;
        return p.entity;
      })
      .filter(Boolean);
    return {
      id: s.id,
      title: s.title,
      description: s.description ?? "",
      axisLeft: s.axes[0].left,
      axisRight: s.axes[0].right,
      placementCount: s.placements.length,
      conceptName: ix.concept.get(s.concept)?.name ?? s.concept,
      stageId: st.id,
      stageShort: st.short,
      scholarNames,
    };
  });

  return (
    <>
      <ExploreSubNav />
      <SchoolsSubNav />
      <PageHeader title="学术光谱">
        <p className="max-w-3xl text-ink-2">
          共 {items.length} 张二维跨法域学术光谱，按刑法五部分体系编排；每个坐标点均附有具体依据说明，支持按专题、坐标轴或学者即时筛选。
        </p>
      </PageHeader>
      <SpectraClient items={items} stages={stages} />
    </>
  );
}
