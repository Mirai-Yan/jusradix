import type { Metadata } from "next";
import Link from "next/link";
import CopyStatuteButton from "@/components/CopyStatuteButton";
import PrintButton from "@/components/PrintButton";
import CrimeSystemTreeClient, {
  type SystemConceptMeta,
  type SystemScholarMeta,
} from "@/components/CrimeSystemTreeClient";
import ExploreSubNav from "@/components/ExploreSubNav";
import { getIndex } from "@/lib/content";
import { ROXIN_TREE, SYSTEM_EVOLUTION } from "@/lib/crime-system-tree";

export const metadata: Metadata = {
  title: "犯罪论阶层体系与知识树",
  description:
    "梳理古典、新古典、目的行为论至罗克辛目的理性体系的百年流变，并在当前通说阶层知识树中精确定位全部 95 个刑法专题与核心议题。",
};

export default function CrimeSystemPage() {
  const ix = getIndex();

  const scholars: Record<string, SystemScholarMeta> = {};
  for (const era of SYSTEM_EVOLUTION) {
    for (const sid of era.scholars) {
      const s = ix.scholar.get(sid);
      if (s) scholars[sid] = { id: s.id, name: s.name };
    }
  }

  const concepts: Record<string, SystemConceptMeta> = {};
  for (const c of ix.db.concepts) {
    const qs = ix.questionsOfConcept.get(c.id) ?? [];
    concepts[c.id] = {
      id: c.id,
      name: c.name,
      foundation: c.kind === "foundation",
      questionCount: qs.length,
      questions: qs.map((q) => ({ id: q.id, text: q.text })),
    };
  }

  const mdLines: string[] = [
    "---",
    "title: 犯罪论阶层体系与罗克辛目的理性知识树",
    "tags:",
    "  - 刑法学",
    "  - 犯罪论体系",
    "  - 罗克辛",
    "---",
    "",
    "# 罗克辛目的理性犯罪论体系 · 95 专题知识树",
    "",
  ];
  for (const tier of ROXIN_TREE) {
    mdLines.push(`## ${tier.numeral} ${tier.title}${tier.original ? ` (${tier.original})` : ""}`);
    mdLines.push(`> ${tier.question}`, "");
    for (const branch of tier.branches) {
      mdLines.push(`### ${branch.code} ${branch.title}`);
      for (const item of branch.items) {
        const meta = concepts[item.conceptId];
        if (!meta) continue;
        mdLines.push(`- **[[${meta.name}]]**（${meta.questionCount} 问）：${item.placementNote}${item.disputeNote ? `〔他派定位：${item.disputeNote}〕` : ""}`);
      }
      mdLines.push("");
    }
  }
  const treeMarkdown = mdLines.join("\n");

  return (
    <div className="pt-2">
      <ExploreSubNav />
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-normal text-ink sm:text-3xl">
            犯罪论阶层体系与知识树
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
            先厘清百年犯罪论阶层的流变，再在当前通说（罗克辛目的理性体系）的树状图谱中定位任意刑法理论与专题。学到被害人承诺、假想防卫或期待可能性时，一眼看清它在整个体系中的准确坐落。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <CopyStatuteButton
            payload={treeMarkdown}
            label="复制阶层树笔记"
            ariaLabel="复制罗克辛阶层体系 95 专题 Obsidian 知识树"
          />
          <PrintButton ariaLabel="打印或导出罗克辛阶层体系知识树为 PDF" />
          <Link
            href="/practice/?kind=system-tier"
            className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-ink-2 transition-colors hover:text-ink"
          >
            阶层定位自测 →
          </Link>
          <div
            className="glass-pill inline-flex items-center gap-0.5 rounded-full p-1"
            role="navigation"
            aria-label="总论视图切换"
          >
            <Link href="/explore/" className="rounded-full px-3 py-1 text-ink-2 hover:text-ink">
              列表
            </Link>
            <Link href="/system/" aria-current="page" className="pill-active rounded-full px-3 py-1">
              阶层树
            </Link>
            <Link href="/graph/" className="rounded-full px-3 py-1 text-ink-2 hover:text-ink">
              关系图
            </Link>
          </div>
        </div>
      </header>

      <CrimeSystemTreeClient
        eras={SYSTEM_EVOLUTION}
        tree={ROXIN_TREE}
        scholars={scholars}
        concepts={concepts}
      />
    </div>
  );
}
