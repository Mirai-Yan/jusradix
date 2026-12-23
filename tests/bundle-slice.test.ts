import { describe, expect, it } from "vitest";
import { bundleToDb, makeBundle, sliceBundleForQuestion } from "../src/lib/bundle";
import { buildIndex, conceptLinks, downstream, learningOrder, prereqTree, sameRootQuestions, theoryAnswer } from "../src/lib/graph";
import { loadContent } from "../src/lib/load";

const ix = buildIndex(loadContent("content").db);

describe("问题详情页 Bundle 切片", () => {
  it("切片体积显著小于全量 Bundle，且保持先决树、学习顺序、下游与立场完全等价", () => {
    const fullBytes = Buffer.byteLength(JSON.stringify(makeBundle(ix)));
    const sampleIds = ["q-ad-treatment", "q-mistake-of-law", "q-pd-treatment", ix.db.questions[0].id].filter((id) => ix.question.has(id));
    expect(sampleIds.length).toBeGreaterThan(0);

    for (const qid of sampleIds) {
      const sliced = sliceBundleForQuestion(ix, qid);
      const slicedBytes = Buffer.byteLength(JSON.stringify(sliced));
      expect(slicedBytes, qid).toBeLessThan(fullBytes * 0.45);

      const six = buildIndex(bundleToDb(sliced));
      expect(prereqTree(six, qid)).toEqual(prereqTree(ix, qid));
      expect(learningOrder(six, qid)).toEqual(learningOrder(ix, qid));
      expect(downstream(six, qid)).toEqual(downstream(ix, qid));
      expect(sameRootQuestions(six, qid)).toEqual(sameRootQuestions(ix, qid));
      expect(conceptLinks(six, ix.question.get(qid)!.concept).map((l) => l.other.id)).toEqual(
        conceptLinks(ix, ix.question.get(qid)!.concept).map((l) => l.other.id),
      );
      for (const t of ix.db.theories) {
        expect(theoryAnswer(six, t.id, qid)?.answer).toEqual(theoryAnswer(ix, t.id, qid)?.answer);
      }
    }
  });
});
