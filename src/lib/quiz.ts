/**
 * 练习题生成：完全从知识库确定性地出题，不调用大模型。
 * 设计原则：每道题只能有一个正确答案——凡是可能同时成立的选项（阵营内另说、同结论的学说、间接先决问题）一律不作为干扰项。
 */
import { ROXIN_TREE } from "./crime-system-tree";
import { ancestors, answerLabel, descendants, plainWiki, theoryAnswer, type Index } from "./graph";
import { PREREQ_KIND_LABEL, type Area, type Theory } from "./schema";

export type QuizKind =
  | "theory-conclusion"
  | "conclusion-theory"
  | "prereq"
  | "scholar-theory"
  | "system-tier"
  | "scholar-stance"
  | "crime-interest"
  | "term-def";

export const QUIZ_KIND_LABEL: Record<QuizKind, string> = {
  "theory-conclusion": "学说 → 结论",
  "conclusion-theory": "结论 → 学说",
  prereq: "先决问题",
  "scholar-theory": "学者 → 学说",
  "system-tier": "阶层定位",
  "scholar-stance": "大师精细立场",
  "crime-interest": "分则罪名法益",
  "term-def": "法学术语辨析",
};

export type QuizOption = { id: string; label: string };

export type QuizItem = {
  id: string;
  kind: QuizKind;
  prompt: string;
  context?: string;
  options: QuizOption[];
  correct: string;
  /** 答后讲解（可含 wiki 链接） */
  explain: string[];
  links: { href: string; label: string }[];
  area?: Area;
  /** 所属根据论（学说所回答的问题 id） */
  foundation?: string;
  /** 题目涉及的问题（问题页的导引据此挑题） */
  questions: string[];
  /** 题目依据的数据是否都已核实 */
  verified: boolean;
};

const MAX_OPTIONS = 4;

function theoryGroups(ix: Index): Map<string, Theory[]> {
  const m = new Map<string, Theory[]>();
  for (const t of ix.db.theories) {
    const g = m.get(t.question) ?? [];
    g.push(t);
    m.set(t.question, g);
  }
  return m;
}

const areaOf = (ix: Index, qid: string) => ix.concept.get(ix.question.get(qid)?.concept ?? "")?.area;

export function allQuizItems(ix: Index): QuizItem[] {
  const items: QuizItem[] = [];
  const groups = theoryGroups(ix);

  /* ---- 1. 学说 → 结论 ---- */
  for (const t of ix.db.theories) {
    for (const q of ix.db.questions) {
      const ta = theoryAnswer(ix, t.id, q.id);
      if (!ta || ta.own || !ta.answer || !ta.position) continue;
      const alt = new Set(ta.position.alternatives.map((a) => a.answer));
      const others = q.answers.filter((a) => a.id !== ta.answer && !alt.has(a.id));
      if (others.length === 0) continue;
      const correct = q.answers.find((a) => a.id === ta.answer)!;
      const options = [correct, ...others.slice(0, MAX_OPTIONS - 1)].map((a) => ({ id: a.id, label: a.label }));
      const explain = [...ta.position.derivation];
      if (ta.position.alternatives.length)
        explain.push(`注意：阵营内另有「${ta.position.alternatives.map((a) => answerLabel(ix, q.id, a.answer)).join("」「")}」的见解。`);
      items.push({
        id: `tc:${t.id}:${q.id}`,
        kind: "theory-conclusion",
        prompt: `按照「${t.name}」的典型推演：${q.text}`,
        options,
        correct: correct.id,
        explain,
        links: [
          { href: `/question/${q.id}/`, label: "这个问题的完整页面" },
          { href: `/lens/?theory=${t.id}`, label: `${t.name}的透镜` },
        ],
        area: areaOf(ix, q.id),
        foundation: t.question,
        questions: [q.id],
        verified: ta.position.status === "verified" && t.status === "verified",
      });
    }
  }

  /* ---- 2. 结论 → 学说 ---- */
  for (const [fq, group] of groups) {
    if (group.length < 2) continue;
    for (const q of ix.db.questions) {
      if (q.id === fq) continue; // 学说本身的命题，太直白
      const rows = group
        .map((t) => ({ t, ta: theoryAnswer(ix, t.id, q.id) }))
        .filter((r) => r.ta?.answer && r.ta.position);
      for (const { t, ta } of rows) {
        const a = ta!.answer!;
        const distractors = rows.filter(
          (r) =>
            r.t.id !== t.id &&
            r.ta!.answer !== a &&
            !r.ta!.position!.alternatives.some((x) => x.answer === a),
        );
        if (distractors.length === 0) continue;
        const options = [t, ...distractors.slice(0, MAX_OPTIONS - 1).map((r) => r.t)].map((x) => ({ id: x.id, label: x.name }));
        items.push({
          id: `ct:${t.id}:${q.id}`,
          kind: "conclusion-theory",
          prompt: `在「${q.text}」上，下列哪一种学说的典型结论是「${answerLabel(ix, q.id, a)}」？`,
          context: `学说均就「${ix.question.get(fq)?.text}」作答`,
          options,
          correct: t.id,
          explain: [...ta!.position!.derivation],
          links: [{ href: `/question/${q.id}/`, label: "这个问题的完整页面" }],
          area: areaOf(ix, q.id),
          foundation: fq,
          questions: [q.id],
          verified: ta!.position!.status === "verified" && t.status === "verified",
        });
      }
    }
  }

  /* ---- 3. 先决问题 ---- */
  for (const e of ix.db.prerequisites) {
    const Q = ix.question.get(e.question);
    const R = ix.question.get(e.requires);
    if (!Q || !R) continue;
    const excluded = new Set([Q.id, ...ancestors(ix, Q.id)]);
    // 干扰项优先取下游问题（最容易混淆先后），再取同专题、同体系位置的问题
    const pool = [
      ...[...descendants(ix, Q.id)],
      ...(ix.questionsOfConcept.get(Q.concept) ?? []).map((x) => x.id),
      ...ix.db.questions.filter((x) => areaOf(ix, x.id) === areaOf(ix, Q.id)).map((x) => x.id),
    ].filter((id, i, arr) => !excluded.has(id) && arr.indexOf(id) === i);
    if (pool.length === 0) continue;
    const options = [R.id, ...pool.slice(0, MAX_OPTIONS - 1)].map((id) => ({ id, label: ix.question.get(id)!.text }));
    items.push({
      id: `pq:${Q.id}:${R.id}`,
      kind: "prereq",
      prompt: `要回答「${Q.text}」，下列哪一个是它的直接先决问题？`,
      options,
      correct: R.id,
      explain: [`${PREREQ_KIND_LABEL[e.kind]}：${e.why}`],
      links: [
        { href: `/question/${Q.id}/`, label: "查看它的先决问题树" },
        { href: `/question/${R.id}/`, label: "先决问题的页面" },
      ],
      area: areaOf(ix, Q.id),
      questions: [Q.id, R.id],
      verified: e.status === "verified",
    });
  }

  /* ---- 4. 学者 → 学说 ---- */
  for (const [fq, group] of groups) {
    if (group.length < 2) continue;
    for (const t of group) {
      for (const sid of t.proponents) {
        const s = ix.scholar.get(sid);
        if (!s) continue;
        if (group.some((o) => o.id !== t.id && o.proponents.includes(sid))) continue; // 同组内归属不唯一
        const others = group.filter((o) => o.id !== t.id).slice(0, MAX_OPTIONS - 1);
        items.push({
          id: `st:${sid}:${t.id}`,
          kind: "scholar-theory",
          prompt: `${s.name}${s.nameOriginal && s.nameOriginal !== s.name ? `（${s.nameOriginal}）` : ""}通常被归入哪一种学说？`,
          context: `就「${ix.question.get(fq)?.text}」而言`,
          options: [t, ...others].map((x) => ({ id: x.id, label: x.name })),
          correct: t.id,
          explain: [plainWiki(ix, t.thesis)],
          links: [
            { href: `/scholar/${sid}/`, label: `${s.name}的页面` },
            { href: `/lens/?theory=${t.id}`, label: `${t.name}的透镜` },
          ],
          foundation: fq,
          questions: [fq],
          verified: t.status === "verified" && s.status === "verified",
        });
      }
    }
  }

  /* ---- 5. 罗克辛犯罪论阶层定位（95 专题全覆盖） ---- */
  const tierLabels = ROXIN_TREE.map((tier) => ({
    id: tier.id,
    label: `${tier.numeral} ${tier.title}`,
  }));
  let tierSeed = 0;
  for (const tier of ROXIN_TREE) {
    for (const branch of tier.branches) {
      for (const item of branch.items) {
        const c = ix.concept.get(item.conceptId);
        if (!c) continue;
        const otherTiers = tierLabels.filter((x) => x.id !== tier.id);
        const distractors: QuizOption[] = [];
        for (let k = 0; k < MAX_OPTIONS - 1 && k < otherTiers.length; k++) {
          distractors.push(otherTiers[(tierSeed + k * 2) % otherTiers.length]);
        }
        tierSeed++;
        const qs = (ix.questionsOfConcept.get(c.id) ?? []).map((q) => q.id);
        const explain = [
          `归属位置：${tier.numeral} ${tier.title} → ${branch.code} ${branch.title}。`,
          item.placementNote,
        ];
        if (item.disputeNote) explain.push(`他派与跨阶层争议：${item.disputeNote}`);
        items.push({
          id: `stier:${c.id}`,
          kind: "system-tier",
          prompt: `在当代通说（罗克辛目的理性犯罪论体系）中，「${c.name}」通常位于哪一阶层？`,
          context: "罗克辛目的理性体系七大阶层定位",
          options: [{ id: tier.id, label: `${tier.numeral} ${tier.title}` }, ...distractors],
          correct: tier.id,
          explain,
          links: [
            { href: `/system/?focus=${c.id}`, label: "在阶层知识树中定位" },
            { href: `/concept/${c.id}/`, label: `${c.name}专题页` },
          ],
          area: c.area,
          questions: qs,
          verified: true,
        });
      }
    }
  }

  /* ---- 6. 大师精细立场（覆盖全站 122 学者 & 95 专题 218 条代表学者个人观点） ---- */
  for (const sp of ix.db.scholarPositions) {
    const s = ix.scholar.get(sp.scholar);
    const q = ix.question.get(sp.question);
    const dev = ix.theory.get(sp.deviatesFrom);
    if (!s || !q || !dev) continue;
    const correct = q.answers.find((a) => a.id === sp.answer);
    if (!correct) continue;
    const devAnsId = theoryAnswer(ix, dev.id, q.id)?.answer;
    const others = q.answers.filter((a) => a.id !== correct.id);
    if (others.length === 0) continue;
    // 优先把对照学说的结论放入干扰项，精准检验对细微差别的把握
    others.sort((a, b) => (a.id === devAnsId ? -1 : b.id === devAnsId ? 1 : 0));
    const options = [correct, ...others.slice(0, MAX_OPTIONS - 1)].map((a) => ({ id: a.id, label: a.label }));
    items.push({
      id: `sp:${sp.scholar}:${sp.question}`,
      kind: "scholar-stance",
      prompt: `在「${q.text}」上，代表学者${s.name}（不同于${dev.name}）主张哪一立场？`,
      context: `大师精细立场辨析（对照：${dev.name}）`,
      options,
      correct: correct.id,
      explain: sp.note ? [sp.note] : [`${s.name}在此问题上不同于${dev.name}，主张「${correct.label}」。`],
      links: [
        { href: `/question/${q.id}/`, label: "这个问题的完整页面" },
        { href: `/scholar/${s.id}/`, label: `${s.name}的学者主页` },
      ],
      area: areaOf(ix, q.id),
      foundation: dev.question,
      questions: [q.id],
      verified: sp.status === "verified",
    });
  }

  /* ---- 7. 分则核心高频罪名保护法益（覆盖 101 个核心罪名，跨章干扰确保唯一正确答案） ---- */
  const CHAPTER_TO_AREA: Record<string, Area> = {
    危害公共安全罪: "sp-public",
    破坏社会主义市场经济秩序罪: "sp-economy",
    "侵犯公民人身权利、民主权利罪": "sp-person",
    侵犯财产罪: "sp-property",
    妨害社会管理秩序罪: "sp-order",
    贪污贿赂罪: "sp-duty",
    渎职罪: "sp-duty",
  };
  const coreCrimes = ix.db.crimes.filter(
    (c) => Boolean(c.legalInterest) && (c.disputes.length >= 2 || c.issues.length >= 3 || c.elements.length === 0),
  );
  let crimeSeed = 0;
  for (const c of coreCrimes) {
    const li = c.legalInterest!.trim();
    const otherChap = coreCrimes.filter((o) => o.chapter !== c.chapter && o.legalInterest!.trim() !== li);
    if (otherChap.length < 3) continue;
    const pickedDistractors: QuizOption[] = [];
    const usedChap = new Set<string>([c.chapter]);
    for (let k = 0; k < otherChap.length && pickedDistractors.length < MAX_OPTIONS - 1; k++) {
      const cand = otherChap[(crimeSeed * 7 + k * 5) % otherChap.length];
      if (usedChap.has(cand.chapter)) continue;
      usedChap.add(cand.chapter);
      pickedDistractors.push({ id: cand.id, label: cand.legalInterest!.trim() });
    }
    if (pickedDistractors.length < MAX_OPTIONS - 1) continue;
    crimeSeed++;
    items.push({
      id: `ci:${c.id}`,
      kind: "crime-interest",
      prompt: `中国现行刑法中，「${c.name}」${c.article ? `（${c.article}）` : ""}保护的核心法益是什么？`,
      context: `刑法分则核心罪名法益辨析`,
      options: [{ id: c.id, label: li }, ...pickedDistractors],
      correct: c.id,
      explain: [
        `所属章节：${c.chapter}${c.article ? `（刑法${c.article}）` : ""}。`,
        `核心保护法益：${li}`,
      ],
      links: [
        { href: `/crime/${c.id}/`, label: `${c.name}完整罪名页` },
        ...(c.issues[0] ? [{ href: `/question/${c.issues[0]}/`, label: "关联总论先决问题" }] : []),
      ],
      area: CHAPTER_TO_AREA[c.chapter] ?? "special",
      questions: c.issues,
      verified: true,
    });
  }

  /* ---- 8. 法学术语辨析（覆盖全站 360 条中德日英核验术语，跨专题干扰确保唯一正确答案） ---- */
  const validTerms = ix.db.terms.filter((t) => Boolean(t.short && t.short.trim().length >= 6));
  let termSeed = 0;
  for (const t of validTerms) {
    const shortText = t.short.trim();
    const otherTerms = validTerms.filter(
      (o) =>
        o.id !== t.id &&
        o.short.trim() !== shortText &&
        (!t.concept || o.concept !== t.concept),
    );
    if (otherTerms.length < MAX_OPTIONS - 1) continue;
    const pickedDistractors: QuizOption[] = [];
    const usedConcepts = new Set<string>(t.concept ? [t.concept] : []);
    const usedShort = new Set<string>([shortText]);
    for (let k = 0; k < otherTerms.length && pickedDistractors.length < MAX_OPTIONS - 1; k++) {
      const cand = otherTerms[(termSeed * 13 + k * 7) % otherTerms.length];
      const cs = cand.short.trim();
      if (usedShort.has(cs)) continue;
      if (cand.concept && usedConcepts.has(cand.concept)) continue;
      usedShort.add(cs);
      if (cand.concept) usedConcepts.add(cand.concept);
      pickedDistractors.push({ id: cand.id, label: cs });
    }
    if (pickedDistractors.length < MAX_OPTIONS - 1) continue;
    termSeed++;
    const orig = t.original?.de ?? t.original?.en ?? t.original?.ja;
    const conceptObj = t.concept ? ix.concept.get(t.concept) : undefined;
    items.push({
      id: `td:${t.id}`,
      kind: "term-def",
      prompt: `在刑法教义学中，「${t.term}」${orig ? `（${orig}）` : ""}准确指代什么？`,
      context: "中德日英核心法学术语辨析",
      options: [{ id: t.id, label: shortText }, ...pickedDistractors],
      correct: t.id,
      explain: [t.definition || shortText],
      links: conceptObj ? [{ href: `/concept/${conceptObj.id}/`, label: `${conceptObj.name}专题页` }] : [],
      area: conceptObj?.area,
      questions: conceptObj ? (ix.questionsOfConcept.get(conceptObj.id) ?? []).map((q) => q.id) : [],
      verified: t.status === "verified",
    });
  }

  return items;
}

/* ------------------------------------------------------------------ */

/** 可复现的伪随机数（mulberry32） */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type QuizFilter = {
  area?: Area | "all";
  foundation?: string | "all";
  kinds?: QuizKind[];
  verifiedOnly?: boolean;
  /** 只要涉及这个问题的题 */
  question?: string;
};

export function filterQuiz(items: QuizItem[], f: QuizFilter): QuizItem[] {
  return items.filter(
    (it) =>
      (!f.area || f.area === "all" || it.area === f.area) &&
      (!f.foundation || f.foundation === "all" || it.foundation === f.foundation) &&
      (!f.kinds || f.kinds.includes(it.kind)) &&
      (!f.verifiedOnly || it.verified) &&
      (!f.question || it.questions.includes(f.question)),
  );
}

/** 抽一组题，并打乱每道题的选项顺序 */
export function pickQuiz(items: QuizItem[], count: number, seed: number): QuizItem[] {
  const rand = rng(seed);
  return shuffle(items, rand)
    .slice(0, count)
    .map((it) => ({ ...it, options: shuffle(it.options, rand) }));
}
