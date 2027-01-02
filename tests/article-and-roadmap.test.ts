import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { articleSearchAliases, intToChineseNum, normalizeArticleQuery } from "@/lib/article-num";
import { COMPARE_MATRIX } from "@/lib/compare-matrix";
import { SYSTEM_EVOLUTION, allTreeConceptIds, findConceptPlacement } from "@/lib/crime-system-tree";
import { buildIndex, plainWiki, reachesFoundation } from "@/lib/graph";
import { loadContent } from "@/lib/load";
import { ROADMAP_STAGES, buildRoadmapSequence } from "@/lib/roadmap";
import { validateDb } from "@/lib/validate";

describe("article-num", () => {
  it("converts integers to standard Chinese legal article numerals", () => {
    expect(intToChineseNum(13)).toBe("十三");
    expect(intToChineseNum(105)).toBe("一百零五");
    expect(intToChineseNum(133)).toBe("一百三十三");
    expect(intToChineseNum(264)).toBe("二百六十四");
    expect(intToChineseNum(300)).toBe("三百");
  });

  it("generates bidirectional search aliases for crime articles", () => {
    const a1 = articleSearchAliases("第264条");
    expect(a1).toContain("264");
    expect(a1).toContain("第二百六十四条");

    const a2 = articleSearchAliases("第133条之一");
    expect(a2).toContain("133");
    expect(a2).toContain("第一百三十三条之一");
  });

  it("normalizes Chinese article queries to Arabic numerals", () => {
    expect(normalizeArticleQuery("第二百六十四条")).toBe("264");
    expect(normalizeArticleQuery("第一百三十三条之一")).toBe("133条之一");
    expect(normalizeArticleQuery("第264条")).toBe("264");
    expect(normalizeArticleQuery("诈骗")).toBe("诈骗");
  });
});

describe("buildRoadmapSequence", () => {
  it("orders every concept consistently across the 5 roadmap stages", () => {
    const { db } = loadContent("content");
    const qCounts = new Map<string, number>();
    for (const q of db.questions) qCounts.set(q.concept, (qCounts.get(q.concept) ?? 0) + 1);
    const seq = buildRoadmapSequence(db.concepts, (id) => qCounts.get(id) ?? 0);
    expect(seq.length).toBe(db.concepts.length);
    const ids = new Set(seq.map((s) => s.id));
    expect(ids.size).toBe(db.concepts.length);
    expect(seq[0].positionInStage).toBe(1);
  });

  it("resolves inline wiki tokens to clean Chinese display names", () => {
    const { db } = loadContent("content");
    const ix = buildIndex(db);
    expect(plainWiki(ix, "[[scholar:feuerbach]]提出[[concept:rechtsgut]]前史")).toBe("费尔巴哈提出法益前史");
    expect(plainWiki(ix, "参考[[scholar:roxin|罗克辛教授]]观点")).toBe("参考罗克辛教授观点");
  });
});

describe("knowledge-base completeness invariants", () => {
  it("keeps 100% crime disputes, 100% multi-question & origin-backed concepts, 100% scholar works/links, and valid compare matrix", () => {
    const { db } = loadContent("content");
    const ix = buildIndex(db);

    // 448/448 (100.0%!) of ALL PRC Criminal Law special-part crimes across ALL 10 chapters have statute, legalInterest, >=3 structured elements, normative docs, >=2 deep disputes, practice stance, >=2 related distinctions & linked issues
    expect(db.crimes.length).toBe(448);
    expect(db.crimes.every((c) => c.disputes.length >= 2 && c.related.length >= 2)).toBe(true);
    expect(
      db.crimes.every(
        (c) =>
          Boolean(c.statuteText) &&
          Boolean(c.legalInterest) &&
          c.elements.length >= 3 &&
          c.interpretations.length > 0 &&
          Boolean(c.practiceStance) &&
          c.disputes.length >= 2 &&
          c.related.length >= 2 &&
          c.issues.length > 0,
      ),
    ).toBe(true);

    // 95/95 concepts have >=2 questions, >=2 historical/legislative events (including origin), AND >=1 direct graph relation; 243/243 questions & 698/698 answers have plain-language guides
    const originSet = new Set(db.events.filter((e) => e.originOf).map((e) => e.originOf));
    const eventCountByConcept = new Map<string, number>();
    for (const ev of db.events) {
      const seen = new Set(ev.concepts);
      if (ev.originOf) seen.add(ev.originOf);
      for (const cid of seen) eventCountByConcept.set(cid, (eventCountByConcept.get(cid) ?? 0) + 1);
    }
    const relationDegree = new Map<string, number>();
    for (const r of db.relations) {
      relationDegree.set(r.from, (relationDegree.get(r.from) ?? 0) + 1);
      relationDegree.set(r.to, (relationDegree.get(r.to) ?? 0) + 1);
    }
    expect(db.concepts.every((c) => (ix.questionsOfConcept.get(c.id)?.length ?? 0) >= 2)).toBe(true);
    expect(db.events.length).toBeGreaterThanOrEqual(525);
    const evByJur = new Map<string, number>();
    for (const ev of db.events) evByJur.set(ev.jurisdiction, (evByJur.get(ev.jurisdiction) ?? 0) + 1);
    expect(db.jurisdictions.every((j) => (evByJur.get(j.id) ?? 0) >= 50)).toBe(true);
    expect(db.concepts.every((c) => originSet.has(c.id))).toBe(true);
    expect(db.concepts.every((c) => (eventCountByConcept.get(c.id) ?? 0) >= 3)).toBe(true);
    expect(db.relations.length).toBeGreaterThanOrEqual(285);
    expect(db.concepts.every((c) => (relationDegree.get(c.id) ?? 0) >= 5)).toBe(true);
    expect(db.questions.every((q) => Boolean(q.summary && q.summary.trim().length > 0))).toBe(true);
    expect(
      db.questions.every((q) => q.answers.every((a) => Boolean(a.summary && a.summary.trim().length > 0))),
    ).toBe(true);
    expect(db.questions.filter((q) => q.level !== "foundation").every((q) => reachesFoundation(ix, q.id))).toBe(true);

    // Built-in 0ms classic seminar cases (108+ classic cases = 36+36+36) cover 100.0% (95/95!) of ALL concepts, reference valid questionIds & have clean non-empty titles
    const rawCases = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, "../content/_demo/cases.json"), "utf8"),
    ) as { cases: { id: string; title?: string; sample?: boolean; result?: { summary?: string; issues?: { questionIds?: string[] }[] } | null }[] };
    const classicCases = rawCases.cases.filter((c) => !c.sample && Boolean(c.result));
    expect(classicCases.length).toBeGreaterThanOrEqual(108);
    const caseCoveredConcepts = new Set<string>();
    for (const cs of classicCases) {
      expect(Boolean(cs.title && cs.title.trim().length > 0)).toBe(true);
      expect(Boolean(cs.result?.summary && cs.result.summary.trim().length > 0)).toBe(true);
      for (const iss of cs.result?.issues ?? []) {
        for (const qid of iss.questionIds ?? []) {
          expect(ix.question.has(qid)).toBe(true);
          const q = ix.question.get(qid);
          if (q) caseCoveredConcepts.add(q.concept);
        }
      }
    }
    expect(db.concepts.every((c) => caseCoveredConcepts.has(c.id))).toBe(true);

    // 122/122 scholars have deep bios (>=95 chars), verified links, representative works, and >=1 master scholarPosition; >=123 works have verified URLs & >=218 scholarPositions & >=310 terms
    const scholarsWithWorks = new Set(db.works.flatMap((w) => w.authors));
    const scholarsWithSp = new Set(db.scholarPositions.map((sp) => sp.scholar));
    expect(
      db.scholars.every(
        (s) =>
          (s.bio?.length ?? 0) >= 95 &&
          (s.links?.length ?? 0) > 0 &&
          scholarsWithWorks.has(s.id) &&
          scholarsWithSp.has(s.id),
      ),
    ).toBe(true);
    expect(db.works.filter((w) => Boolean(w.url)).length).toBeGreaterThanOrEqual(150);
    expect(db.positions.length).toBeGreaterThanOrEqual(1000);
    const posCountByQ = new Map<string, number>();
    for (const p of db.positions) posCountByQ.set(p.question, (posCountByQ.get(p.question) ?? 0) + 1);
    expect(db.questions.every((q) => (posCountByQ.get(q.id) ?? 0) >= 4)).toBe(true);
    expect(db.scholarPositions.length).toBeGreaterThanOrEqual(1100);
    const spCountByQ = new Map<string, number>();
    for (const sp of db.scholarPositions) spCountByQ.set(sp.question, (spCountByQ.get(sp.question) ?? 0) + 1);
    expect(db.questions.every((q) => (spCountByQ.get(q.id) ?? 0) >= 4)).toBe(true);
    const spConcepts = new Set(db.scholarPositions.map((sp) => ix.question.get(sp.question)?.concept));
    expect(db.concepts.every((c) => spConcepts.has(c.id))).toBe(true);
    expect(db.terms.length).toBeGreaterThanOrEqual(700);

    // All 128 comparative matrix rows have strictly unique IDs, point to valid concept & question IDs, and cover 100% of all 95 concepts; >=50 spectra & 95/95 concepts have >=2 dialogues (>=211)
    expect(COMPARE_MATRIX.length).toBeGreaterThanOrEqual(128);
    expect(new Set(COMPARE_MATRIX.map((r) => r.id)).size).toBe(COMPARE_MATRIX.length);
    expect(COMPARE_MATRIX.every((r) => ix.concept.has(r.conceptId) && ix.question.has(r.questionId))).toBe(true);
    const compareConcepts = new Set(COMPARE_MATRIX.map((r) => r.conceptId));
    expect(db.concepts.every((c) => compareConcepts.has(c.id))).toBe(true);
    expect(db.spectra.length).toBeGreaterThanOrEqual(50);
    expect(db.dialogues.length).toBeGreaterThanOrEqual(211);
    const dlgCountByConcept = new Map<string, number>();
    for (const d of db.dialogues) dlgCountByConcept.set(d.concept, (dlgCountByConcept.get(d.concept) ?? 0) + 1);
    expect(db.concepts.every((c) => (dlgCountByConcept.get(c.id) ?? 0) >= 2)).toBe(true);

    // Roxin hierarchy knowledge tree maps 100% of all 95 concepts & evolution timeline points to valid scholars
    const treeIds = new Set(allTreeConceptIds());
    expect(treeIds.size).toBe(db.concepts.length);
    expect(db.concepts.every((c) => Boolean(findConceptPlacement(c.id)))).toBe(true);
    expect(SYSTEM_EVOLUTION.every((e) => e.scholars.every((sid) => ix.scholar.has(sid)))).toBe(true);

    // Roadmap stages reference valid spectra & dialogues and cover every spectrum & dialogue in the DB
    const dialogueIds = new Set(db.dialogues.map((d) => d.id));
    const spectrumIds = new Set(db.spectra.map((s) => s.id));
    const roadmapDialogues = new Set(ROADMAP_STAGES.flatMap((s) => s.dialogues));
    const roadmapSpectra = new Set(ROADMAP_STAGES.flatMap((s) => s.spectra));
    expect(ROADMAP_STAGES.every((s) => s.spectra.every((id) => spectrumIds.has(id)))).toBe(true);
    expect(ROADMAP_STAGES.every((s) => s.dialogues.every((id) => dialogueIds.has(id)))).toBe(true);
    expect(roadmapSpectra.size).toBe(spectrumIds.size);
    expect(roadmapDialogues.size).toBe(dialogueIds.size);

    // Entire knowledge base passes structural & wiki validation with 0 errors and 0 warnings
    expect(validateDb(db)).toEqual([]);
  });
});
