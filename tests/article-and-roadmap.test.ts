import { describe, expect, it } from "vitest";
import { articleSearchAliases, intToChineseNum, normalizeArticleQuery } from "@/lib/article-num";
import { buildIndex, plainWiki } from "@/lib/graph";
import { loadContent } from "@/lib/load";
import { buildRoadmapSequence } from "@/lib/roadmap";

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
