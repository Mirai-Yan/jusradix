import fs from "node:fs";
import path from "node:path";

export type ClassicDemoCase = {
  id: string;
  title: string;
  summary: string;
  questionIds: string[];
};

let cached: ClassicDemoCase[] | null = null;

/** 静态构建期读取内置 0ms 经典研习案例索引，用于专题页与问题页的理论 ↔ 案例双向直达 */
export function getClassicCases(): ClassicDemoCase[] {
  if (cached) return cached;
  try {
    const raw = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "content/_demo/cases.json"), "utf8"),
    ) as {
      cases?: {
        id: string;
        title: string;
        sample?: boolean;
        result?: {
          summary?: string;
          issues?: { questionIds?: string[] }[];
        } | null;
      }[];
    };
    cached = (raw.cases ?? [])
      .filter((c) => !c.sample && Boolean(c.result))
      .map((c) => ({
        id: c.id,
        title: c.title,
        summary: c.result?.summary ?? "",
        questionIds: [
          ...new Set((c.result?.issues ?? []).flatMap((iss) => iss.questionIds ?? [])),
        ],
      }));
  } catch {
    cached = [];
  }
  return cached;
}

export function casesForQuestion(qid: string): ClassicDemoCase[] {
  return getClassicCases().filter((c) => c.questionIds.includes(qid));
}

export function casesForConcept(questionIds: string[]): ClassicDemoCase[] {
  const qSet = new Set(questionIds);
  return getClassicCases().filter((c) => c.questionIds.some((qid) => qSet.has(qid)));
}
