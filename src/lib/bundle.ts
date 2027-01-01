import { termMatcher, termsIn } from "./glossary";
import { ancestors, conceptLinks, descendants, sameRootQuestions, type Index } from "./graph";
import { emptyDb, type Db } from "./schema";

/**
 * 交给客户端组件的数据子集（可序列化）。
 * 客户端用 buildIndex(bundleToDb(bundle)) 重建索引，再调用 graph.ts 里的纯函数。
 */
export type BundleCoreCrime = {
  id: string;
  name: string;
  chapter: string;
  article?: string;
  legalInterest: string;
  issues: string[];
};

export type Bundle = Pick<
  Db,
  "questions" | "prerequisites" | "theories" | "positions" | "scholarPositions" | "concepts" | "relations" | "terms"
> & {
  scholars: Pick<Db["scholars"][number], "id" | "name" | "jurisdiction">[];
  jurisdictions: Db["jurisdictions"];
  /** 核心高频分则罪名精简索引（供 /practice/ 分则法益自测，约 8 KB） */
  coreCrimes?: BundleCoreCrime[];
};

/** 去掉仅用于静态构建/编辑审校、客户端交互无需消费的冗余元数据字段，控制 /bundle.json 体积 */
function stripClaim<T extends { status: Db["questions"][number]["status"]; sources: unknown[]; needsSource?: boolean; editorNote?: string; origin?: unknown }>(
  item: T,
): T {
  const copy = { ...item, sources: [] as T["sources"] };
  delete copy.needsSource;
  delete copy.editorNote;
  delete copy.origin;
  return copy;
}

export function makeBundle(ix: Index): Bundle {
  const { db } = ix;
  return {
    questions: db.questions.map(stripClaim),
    prerequisites: db.prerequisites.map(stripClaim),
    theories: db.theories.map(stripClaim),
    positions: db.positions.map(stripClaim),
    scholarPositions: db.scholarPositions.map(stripClaim),
    concepts: db.concepts.map((c) => ({ ...stripClaim(c), summary: c.summary?.slice(0, 140) })),
    relations: db.relations.map(stripClaim),
    terms: db.terms.map(stripClaim),
    jurisdictions: db.jurisdictions,
    scholars: db.scholars.map((s) => ({ id: s.id, name: s.name, jurisdiction: s.jurisdiction })),
    coreCrimes: db.crimes
      .filter((c) => Boolean(c.legalInterest) && (c.disputes.length >= 2 || c.issues.length >= 3))
      .map((c) => ({
        id: c.id,
        name: c.name,
        chapter: c.chapter,
        article: c.article,
        legalInterest: c.legalInterest!,
        issues: c.issues,
      })),
  };
}

/**
 * 问题/专题详情页专用的无损切片 Bundle：
 * - 核心问题及其先决祖先保留完整字段（答案、推演、分支、立场、词条）；
 * - 下游/同根兄弟题仅保留图连通与标题展示所需的轻量骨架，将单页内嵌体量从 ~401 KB 压至几十 KB。
 */
export function sliceBundleForQuestion(ix: Index, qid: string): Bundle {
  const q = ix.question.get(qid);
  if (!q) return makeBundle(ix);
  const { db } = ix;

  const coreQids = new Set<string>([qid, ...ancestors(ix, qid)]);
  const allQids = new Set<string>(coreQids);
  for (const id of descendants(ix, qid)) allQids.add(id);
  for (const g of sameRootQuestions(ix, qid)) {
    allQids.add(g.root);
    for (const id of g.questions) allQids.add(id);
  }
  const links = conceptLinks(ix, q.concept);
  for (const l of links) for (const lq of l.questions) allQids.add(lq.id);
  for (const t of db.theories) allQids.add(t.question);

  // 核心先决边保留完整 why / branches；其余连通边（供下游统计与同根计算）裁剪为轻量骨架
  const prerequisites = db.prerequisites
    .filter((p) => allQids.has(p.question) && allQids.has(p.requires))
    .map((p) =>
      coreQids.has(p.question) || p.requires === qid
        ? p
        : {
            question: p.question,
            requires: p.requires,
            kind: p.kind,
            why: "",
            branches: [],
            status: p.status,
            sources: [],
          },
    );

  // 核心问题保留完整字段；仅用于列表展示的同根/下游题裁剪掉冗长 summary/aliases/answers
  const questions = db.questions
    .filter((x) => allQids.has(x.id))
    .map((x) =>
      coreQids.has(x.id) || db.theories.some((t) => t.question === x.id)
        ? x
        : {
            id: x.id,
            concept: x.concept,
            text: x.text,
            aliases: [],
            level: x.level,
            domain: x.domain,
            answers: [],
            status: x.status,
            sources: [],
          },
    );

  const cids = new Set<string>([q.concept]);
  for (const x of questions) cids.add(x.concept);
  for (const l of links) cids.add(l.other.id);
  const concepts = db.concepts
    .filter((c) => cids.has(c.id))
    .map((c) => (c.id === q.concept ? c : { ...c, summary: "" }));
  const relations = db.relations.filter((r) => r.from === q.concept || r.to === q.concept);

  // 立场仅保留本题及其先决祖先上的立场（兼容 LearningGuide、WalkPanel 与 MiniQuiz）
  const positions = db.positions.filter((p) => coreQids.has(p.question));
  const scholarPositions = db.scholarPositions.filter((sp) => coreQids.has(sp.question));

  // 仅打包本页相关文案实际命中的基础词条
  const matcher = termMatcher(ix);
  const tids = new Set<string>();
  const scan = (text?: string) => {
    if (!text) return;
    for (const id of termsIn(text, matcher)) tids.add(id);
  };
  for (const cid of coreQids) {
    const cq = ix.question.get(cid);
    if (!cq) continue;
    scan(cq.summary);
    for (const a of cq.answers) scan(a.summary);
  }
  for (const p of prerequisites) {
    if (!coreQids.has(p.question)) continue;
    scan(p.why);
    for (const b of p.branches) scan(b.leadsTo);
  }
  for (const p of positions) {
    scan(p.note);
    for (const d of p.derivation) scan(d);
    for (const a of p.alternatives) scan(a.note);
  }
  for (const bv of ix.bookViewsOfQuestion.get(qid) ?? []) {
    scan(bv.summary);
    for (const r of bv.reasons) scan(r);
  }
  const terms = db.terms.filter((t) => tids.has(t.id));

  const sids = new Set<string>();
  for (const p of positions) for (const s of p.scholars) sids.add(s);
  for (const sp of scholarPositions) sids.add(sp.scholar);
  const scholars = db.scholars
    .filter((s) => sids.has(s.id))
    .map((s) => ({ id: s.id, name: s.name, jurisdiction: s.jurisdiction }));

  return {
    questions,
    prerequisites,
    theories: db.theories,
    positions,
    scholarPositions,
    concepts,
    relations,
    terms,
    jurisdictions: db.jurisdictions,
    scholars,
  };
}

export function bundleToDb(b: Bundle): Db {
  return {
    ...emptyDb(),
    questions: b.questions,
    prerequisites: b.prerequisites,
    theories: b.theories,
    positions: b.positions,
    scholarPositions: b.scholarPositions,
    concepts: b.concepts,
    relations: b.relations,
    terms: b.terms,
    jurisdictions: b.jurisdictions,
    scholars: b.scholars as Db["scholars"],
    crimes: (b.coreCrimes ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      chapter: c.chapter,
      article: c.article,
      legalInterest: c.legalInterest,
      elements: [],
      interpretations: [],
      disputes: [],
      related: [],
      issues: c.issues,
      status: "verified" as const,
      sources: [],
    })),
  };
}
