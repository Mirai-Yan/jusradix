import { WIKI_RE, type Index } from "./graph";
import type { QuizItem } from "./quiz";
import { AREA_LABEL } from "./schema";
import type { RoadmapStageData } from "@/components/RoadmapClient";

const cleanWiki = (ix: Index, s: string) =>
  s.replace(WIKI_RE, (_m, kind, id, label) => {
    if (label) return label;
    if (kind === "concept") return ix.concept.get(id)?.name ?? id;
    if (kind === "scholar") return ix.scholar.get(id)?.name ?? id;
    if (kind === "theory") return ix.theory.get(id)?.name ?? id;
    if (kind === "crime") return ix.crime.get(id)?.name ?? id;
    if (kind === "work") return ix.work.get(id)?.title ?? id;
    return id;
  });

const escTsv = (s: string) => s.replace(/\t/g, " ").replace(/\r?\n/g, "<br>");

/** 导出 Anki 可直接导入的制表符分隔卡片（带 UTF-8 BOM 防中文乱码） */
export function buildAnkiTsv(items: QuizItem[], ix: Index): string {
  const lines = items.map((it) => {
    const correctOpt = it.options.find((o) => o.id === it.correct)?.label ?? "";
    const front = [it.context ? `[${it.context}]` : "", it.prompt].filter(Boolean).join("<br>");
    const explain = it.explain.map((e, idx) => `${idx + 1}. ${cleanWiki(ix, e)}`).join("<br>");
    const back = `<b>答案：${correctOpt}</b>${explain ? `<br><br>${explain}` : ""}`;
    const areaTag = it.area ? AREA_LABEL[it.area].replace(/\s+/g, "_") : "综合";
    const tags = `法脉::刑法学::${areaTag}`;
    return `${escTsv(front)}\t${escTsv(back)}\t${tags}`;
  });
  return "\uFEFF" + lines.join("\n") + "\n";
}

/** 导出 Obsidian Flavored Markdown 复习笔记（带 Frontmatter 与 Callout） */
export function buildObsidianQuizMd(items: QuizItem[], ix: Index, title = "法脉刑法学推演卡片"): string {
  const today = new Date().toISOString().slice(0, 10);
  const head = [
    "---",
    `title: ${title}`,
    `created: ${today}`,
    "tags:",
    "  - 刑法学",
    "  - 法脉",
    "---",
    "",
    `# ${title}`,
    "",
    `> 共导出 ${items.length} 道推演题，可直接纳入 Obsidian 间隔重复插件或知识库归档。`,
    "",
  ];

  const blocks = items.map((it, idx) => {
    const correctOpt = it.options.find((o) => o.id === it.correct)?.label ?? "";
    const areaName = it.area ? AREA_LABEL[it.area] : "综合";
    const lines = [
      `## ${idx + 1}. ${it.prompt}`,
      "",
      `- 所属分卷：[[${areaName}]]`,
      ...(it.context ? [`- 推演前提：${it.context}`] : []),
      "",
      `> [!success] 结论：${correctOpt}`,
      ...it.explain.map((e) => `> - ${cleanWiki(ix, e)}`),
      "",
    ];
    return lines.join("\n");
  });

  return head.join("\n") + blocks.join("\n");
}

/** 导出系统学习路线 Obsidian 进度清单 */
export function buildObsidianRoadmapMd(stages: RoadmapStageData[], doneIds: Set<string>): string {
  const today = new Date().toISOString().slice(0, 10);
  const total = stages.reduce((acc, s) => acc + s.concepts.length, 0);
  const doneCount = stages.reduce((acc, s) => acc + s.concepts.filter((c) => doneIds.has(c.id)).length, 0);
  const lines = [
    "---",
    "title: 刑法系统学习路线",
    `updated: ${today}`,
    `progress: "${doneCount}/${total}"`,
    "tags:",
    "  - 刑法学",
    "  - 学习路线",
    "  - 法脉",
    "---",
    "",
    "# 刑法系统学习路线",
    "",
    `> 当前学习进度：**${doneCount} / ${total}**（${total ? Math.round((doneCount / total) * 100) : 0}%）`,
    "",
  ];

  for (const s of stages) {
    lines.push(`## ${s.num} ${s.subtitle} ${s.title}`, "", s.goal, "");
    for (const c of s.concepts) {
      const mark = doneIds.has(c.id) ? "x" : " ";
      lines.push(`- [${mark}] **[[${c.name}]]**（${c.questionCount} 问）${c.summary ? ` — ${c.summary}` : ""}`);
    }
    if (s.spectra.length || s.dialogues.length) {
      lines.push("");
      if (s.spectra.length) lines.push(`> [!tip] 配套学术光谱：${s.spectra.map((x) => x.title).join("、")}`);
      if (s.dialogues.length) lines.push(`> [!quote] 经典大师对话：${s.dialogues.map((x) => x.title).join("、")}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

export function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8"): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
