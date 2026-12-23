import type { Index } from "../graph";
import { AREA_LABEL, PREREQ_KIND_LABEL, type Question } from "../schema";

/** 抽取中文二元切词与英文单词，用于为自由提问筛选需要展开答案选项的候选问题 */
function tokensOf(text: string): Set<string> {
  const out = new Set<string>();
  const cleaned = text.replace(/[\s？?。，,、「」『』（）()：:；;！!·\-—]/g, "").toLowerCase();
  for (let i = 0; i < cleaned.length - 1; i++) out.add(cleaned.slice(i, i + 2));
  for (const m of text.toLowerCase().matchAll(/[a-z]{3,}/g)) out.add(m[0]);
  return out;
}

/** 选出需要附上完整答案选项（供 branches 引用的）候选问题 */
export function selectAnswerDetailIds(ix: Index, input?: string, maxExtra = 55): Set<string> {
  const all = ix.db.questions;
  if (!input || all.length <= maxExtra + 20) return new Set(all.map((q) => q.id));

  const qTokens = tokensOf(input);
  const foundations: string[] = [];
  const scored: { q: Question; score: number }[] = [];
  const normIn = input.replace(/\s+/g, "");

  for (const q of all) {
    if (q.level === "foundation") {
      foundations.push(q.id);
      continue;
    }
    const concept = ix.concept.get(q.concept);
    const crimes = ix.crimesOfQuestion.get(q.id) ?? [];
    const bagText = [q.text, ...q.aliases, concept?.name ?? "", ...crimes.map((c) => c.name)].join(" ");
    const bTokens = tokensOf(bagText);
    let overlap = 0;
    for (const tk of bTokens) if (qTokens.has(tk)) overlap++;
    let bonus = 0;
    if (concept && normIn.includes(concept.name)) bonus += 8;
    for (const a of q.aliases) if (a.length >= 2 && normIn.includes(a)) bonus += 6;
    scored.push({ q, score: overlap + bonus });
  }

  scored.sort((a, b) => b.score - a.score);
  return new Set<string>([...foundations, ...scored.slice(0, maxExtra).map((x) => x.q.id)]);
}

/**
 * 给大模型的库内问题索引：
 * - 始终保留全部问题 id 与问句（保证口语化案情也能 100% 召回正确争点，不丢题）；
 * - 案例分析（includeAnswers=false）省略答案选项与冗长别名，体积压缩约 60%+；
 * - 自由提问（includeAnswers=true）仅为根据论与相关候选附上分支答案 id。
 */
export function questionIndexText(
  ix: Index,
  opts: { includeAnswers?: boolean; input?: string } = {},
): string {
  const { includeAnswers = true, input } = opts;
  const withAnswers = includeAnswers ? selectAnswerDetailIds(ix, input) : new Set<string>();
  const lines: string[] = [];
  for (const c of ix.db.concepts) {
    const qs = ix.questionsOfConcept.get(c.id) ?? [];
    if (!qs.length) continue;
    lines.push(`## ${c.name}（${AREA_LABEL[c.area]}）`);
    for (const q of qs) {
      const aliasLimit = includeAnswers ? 3 : 2;
      const aliases = q.aliases.length ? `|${q.aliases.slice(0, aliasLimit).join("/")}` : "";
      const answers = withAnswers.has(q.id) ? `|答:${q.answers.map((a) => `${a.id}=${a.label}`).join(";")}` : "";
      lines.push(`- ${q.id}|${q.text}${aliases}${answers}`);
    }
  }
  return lines.join("\n");
}

const COMMON_RULES = `
共同规则：
1. 只能使用索引中出现过的问题 id；如果索引中没有合适的问题，就明确说没有，不要编造 id。
2. 绝对不要引用、编造任何文献、判例编号、页码或学者观点；输出中不得出现书名号文献或期刊期号。
3. 用简体中文，简洁、准确，使用规范的刑法学术语。
4. 只输出一个 JSON 对象，不要输出任何其他文字。`;

export function caseSystemPrompt(ix: Index, caseText?: string): string {
  return `你是刑法学教学系统中的「争点定位」模块。你的任务只有两项：
(a) 从用户给出的案情中找出需要讨论的刑法学争点；
(b) 把每个争点对应到下面「库内问题索引」中的问题 id。
你不需要、也不允许给出案件的最终结论或各学说的观点——那些由系统从经过审核的知识库中提供。
${COMMON_RULES}

输出 JSON 的结构：
{
  "summary": "一两句话概括案情的核心法律问题",
  "issues": [
    {
      "title": "争点的简短名称",
      "facts": "触发这个争点的案情要点（从案情中摘取或概括，不超过 80 字）",
      "questionIds": ["最相关的库内问题 id，按相关度排列，最多 3 个"],
      "note": "为什么这个争点对应这些问题（不超过 60 字）"
    }
  ]
}
争点最多 6 个，按讨论的逻辑顺序排列。库中没有对应问题的争点，questionIds 留空数组。

# 库内问题索引
${questionIndexText(ix, { includeAnswers: false, input: caseText })}`;
}

/** 案情整理：把用户口语化、可能不通顺的案情整理成清楚的事实，并就影响定性的含糊之处向用户提问 */
export function caseBriefSystemPrompt(): string {
  return `你是刑法学教学系统中的「案情整理」模块。用户会用口语描述一个案件，语句可能不通顺、顺序混乱、有遗漏。
你的任务是和用户一起把案情弄清楚，为后面的争点分析做准备：
(a) 用通顺、中性的书面语复述案情，按时间顺序列出事实要点，写清谁、在什么情况下、做了什么、造成了什么结果、当时知道什么；
(b) 找出对刑法定性有影响、但原文没有说清的地方，向用户提问。

规则：
1. 只整理用户说过的事实，绝不添加原文没有的事实，也不要替用户推测；用户没说清的就提问，不要自己补。
2. 只问会影响定性的问题，例如：起意的时间、行为人当时是否知道某事、各人的分工与事先有无商量、数额或伤情、因果经过、被害人的反应。每轮最多 3 个问题，每个问题给 2—4 个简短选项，并用一句话说明为什么要问。选项要互斥，最后不必写「其他」，系统会自动提供。
3. 用户回答或更正后，把信息并入事实要点，用户补充的事实标记为「补充」，原文就有的标记为「原文」；用户的回答与原文冲突时，以用户最新的说法为准。
4. 不要下任何法律结论，不要出现罪名判断、学说观点、法条序号，也不要引用任何文献、判例编号或页码。
5. 当再没有影响定性的疑问时，questions 留空数组，ready 设为 true。
6. 用简体中文，只输出一个 JSON 对象，不要输出任何其他文字。

输出 JSON 的结构：
{
  "restated": "通顺的案情复述，不超过 400 字",
  "facts": [{ "text": "一条事实要点，不超过 80 字", "source": "原文 或 补充" }],
  "questions": [{ "ask": "向用户提的问题", "why": "为什么要问（不超过 40 字）", "options": ["选项", "选项"], "multi": false }],
  "ready": false
}
事实要点最多 12 条。`;
}

export function askSystemPrompt(ix: Index, queryText?: string): string {
  const kinds = Object.entries(PREREQ_KIND_LABEL)
    .map(([k, v]) => `${k}（${v}）`)
    .join("、");
  return `你是刑法学教学系统中的「先决问题分析」模块。用户会提出一个刑法问题。你的任务：
(a) 在「库内问题索引」中找出与它对应或高度相关的问题 id；
(b) 如果库中没有与它对应的问题，为它起草一个「先决问题树」草稿：把用户的问题规范化为一个问句，给出 2—4 个可能的答案，并指出回答它之前必须先解决的库内问题。
${COMMON_RULES}

先决关系的类型（kind）只能是：${kinds}。
branches 用来说明：先决问题取某个答案时，用户的问题会走向哪里；answer 必须是该先决问题在索引中列出的答案 id。

输出 JSON 的结构：
{
  "matches": ["对应或高度相关的库内问题 id，最多 5 个，按相关度排列"],
  "draft": null 或 {
    "text": "规范化后的问句",
    "level": "applied 或 intermediate",
    "answers": [{ "id": "英文小写短横线 id", "label": "答案" }],
    "prerequisites": [
      {
        "requires": "库内问题 id",
        "kind": "foundational / logical / systematic / conceptual 之一",
        "why": "为什么不先回答它就无法回答用户的问题（不超过 60 字）",
        "branches": [{ "answer": "该先决问题的答案 id", "leadsTo": "取这个答案时，用户的问题会走向哪里（不超过 60 字）" }]
      }
    ]
  }
}
如果 matches 中已经有与用户问题实质相同的问题，draft 设为 null。

# 库内问题索引
${questionIndexText(ix, { includeAnswers: true, input: queryText })}`;
}
