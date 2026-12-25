import type { Metadata } from "next";
import RoadmapClient, { type RoadmapStageData } from "@/components/RoadmapClient";
import { getIndex } from "@/lib/content";
import { WIKI_RE } from "@/lib/graph";
import { ROADMAP_STAGES } from "@/lib/roadmap";

export const metadata: Metadata = {
  title: "大师修炼路线 — 法脉 刑法学",
  description: "从刑法方法论、构成不法、责任未遂、共犯竞合到分论深水的五阶系统修炼路线图。",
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

export default function RoadmapPage() {
  const ix = getIndex();
  const { db } = ix;

  const stages: RoadmapStageData[] = ROADMAP_STAGES.map((def) => {
    const areaSet = new Set(def.areas);
    const concepts = db.concepts
      .filter((c) => areaSet.has(c.area))
      .sort((a, b) => {
        const ai = def.areas.indexOf(a.area);
        const bi = def.areas.indexOf(b.area);
        if (ai !== bi) return ai - bi;
        if (a.kind !== b.kind) return a.kind === "foundation" ? -1 : 1;
        return (ix.questionsOfConcept.get(b.id)?.length ?? 0) - (ix.questionsOfConcept.get(a.id)?.length ?? 0);
      })
      .map((c) => ({
        id: c.id,
        name: c.name,
        foundation: c.kind === "foundation",
        questionCount: ix.questionsOfConcept.get(c.id)?.length ?? 0,
        summary: plain(ix, c.summary),
      }));

    const spectra = def.spectra
      .map((id) => ix.spectrum.get(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => ({ id: s.id, title: s.title }));

    const dialogues = def.dialogues
      .map((id) => db.dialogues.find((d) => d.id === id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((d) => ({
        id: d.id,
        title: d.title.replace(/——.*$/, "").trim(),
        conceptId: d.concept,
      }));

    return {
      id: def.id,
      num: def.num,
      title: def.title,
      subtitle: def.subtitle,
      goal: def.goal,
      concepts,
      spectra,
      dialogues,
    };
  });

  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <div className="text-xs text-ink-3">五阶体系修炼</div>
        <h1 className="mt-2 font-serif text-3xl font-bold leading-tight text-ink sm:text-[34px]">
          刑法教义学大师路线
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
          把全部 {db.concepts.length} 个核心专题、{db.questions.length} 道争点问题、{db.spectra.length} 张学术光谱与{" "}
          {db.dialogues.length} 场经典学派交锋收拢为五个进阶台阶，逐一打通总分论与六大法域。
        </p>
      </header>

      <RoadmapClient
        stages={stages}
        stats={{
          concepts: db.concepts.length,
          questions: db.questions.length,
          theories: db.theories.length,
          scholars: db.scholars.length,
          crimes: db.crimes.length,
        }}
      />
    </div>
  );
}
