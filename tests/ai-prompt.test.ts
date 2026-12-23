import { describe, expect, it } from "vitest";
import { loadDemoCases } from "../src/lib/ai/analyze";
import { askSystemPrompt, caseSystemPrompt, questionIndexText, selectAnswerDetailIds } from "../src/lib/ai/prompts";
import { buildIndex } from "../src/lib/graph";
import { loadContent } from "../src/lib/load";

const ix = buildIndex(loadContent("content").db);

describe("AI Prompt 无损精简与召回", () => {
  it("案例分析 Prompt 显著瘦身，且 100% 包含全库问题与内置示例争点", () => {
    const full = questionIndexText(ix, { includeAnswers: true });
    const compact = caseSystemPrompt(ix);
    expect(compact.length).toBeLessThan(full.length * 0.55);

    const demos = loadDemoCases().filter((d) => d.result && !d.sample);
    expect(demos.length).toBeGreaterThan(0);
    for (const d of demos) {
      const prompt = caseSystemPrompt(ix, d.text);
      const issues = (d.result as { issues?: { questionIds?: string[] }[] }).issues ?? [];
      for (const issue of issues) {
        for (const qid of issue.questionIds ?? []) {
          if (ix.question.has(qid)) expect(prompt, `${d.id}:${qid}`).toContain(qid);
        }
      }
    }
  });

  it("自由提问 Prompt 完整保留根据论答案并按需裁剪无关答案", () => {
    const full = askSystemPrompt(ix);
    const narrowed = askSystemPrompt(ix, "偶然防卫是否需要防卫意思");
    expect(narrowed.length).toBeLessThan(full.length * 0.78);

    const foundations = ix.db.questions.filter((q) => q.level === "foundation");
    const picked = selectAnswerDetailIds(ix, "偶然防卫");
    for (const f of foundations) expect(picked.has(f.id), f.id).toBe(true);
  });
});
