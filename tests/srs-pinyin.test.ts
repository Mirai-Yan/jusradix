import { describe, expect, it } from "vitest";
import { pinyinInitials, isSubsequence, scoreSearchMatch } from "../src/lib/pinyin-lite";
import {
  buildAreaHeatmap,
  countDue,
  pickDueQueue,
  pickWeakQueue,
  previewSrsIntervals,
  scheduleSrsCard,
  type SrsStore,
} from "../src/lib/srs";
import { COMPARE_MATRIX } from "../src/lib/compare-matrix";
import type { QuizItem } from "../src/lib/quiz";

describe("pinyin-lite 缩写与模糊搜索", () => {
  it("将常见刑法术语准确转为拼音首字母", () => {
    expect(pinyinInitials("假想防卫")).toBe("jxfw");
    expect(pinyinInitials("客观归责")).toBe("kggz");
    expect(pinyinInitials("中立帮助")).toBe("zlbz");
    expect(pinyinInitials("三角诈骗")).toBe("sjzp");
    expect(pinyinInitials("组织支配")).toBe("zzzp");
  });

  it("支持跨字模糊子序列匹配", () => {
    expect(isSubsequence("客规", "客观归责")).toBe(false);
    expect(isSubsequence("客责", "客观归责")).toBe(true);
    expect(isSubsequence("正犯后正犯", "正犯背后的正犯")).toBe(true);
  });

  it("scoreSearchMatch 能同时命中拼音首字母、跨字模糊与精确前缀", () => {
    const entry = { t: "假想防卫", m: "违法性", a: "容许构成要件错误", p: pinyinInitials("假想防卫") };
    expect(scoreSearchMatch(entry, "假想")).toBeGreaterThan(95);
    expect(scoreSearchMatch(entry, "jxfw")).toBeGreaterThan(80);
    expect(scoreSearchMatch(entry, "假卫")).toBeGreaterThan(50);
    expect(scoreSearchMatch(entry, "毫无关联词")).toBe(0);
  });
});

describe("FSRS 间隔重复与热力图引擎", () => {
  const sampleItems: QuizItem[] = [
    {
      id: "pos:t1@q1",
      kind: "theory-conclusion",
      area: "unrecht",
      prompt: "假想防卫如何处理？",
      options: [{ id: "a", label: "排除故意" }],
      correct: "a",
      explain: ["测试推演"],
      links: [{ href: "/question/q1/", label: "看原题" }],
      questions: ["q1"],
      verified: false,
    },
    {
      id: "pos:t2@q2",
      kind: "theory-conclusion",
      area: "participation",
      prompt: "中立帮助边界？",
      options: [{ id: "b", label: "主客观折中" }],
      correct: "b",
      explain: ["测试推演"],
      links: [{ href: "/question/q2/", label: "看原题" }],
      questions: ["q2"],
      verified: false,
    },
  ];

  it("按评级递增计算下次复习稳定性与间隔", () => {
    const now = 1_700_000_000_000;
    const c1 = scheduleSrsCard(undefined, "pos:t1@q1", 1, now, "unrecht");
    const c3 = scheduleSrsCard(undefined, "pos:t1@q1", 3, now, "unrecht");
    const c4 = scheduleSrsCard(undefined, "pos:t1@q1", 4, now, "unrecht");
    expect(c1.lapses).toBe(1);
    expect(c3.stability).toBeGreaterThan(c1.stability);
    expect(c4.stability).toBeGreaterThan(c3.stability);

    const nextGood = scheduleSrsCard(c3, "pos:t1@q1", 3, now + 86_400_000, "unrecht");
    expect(nextGood.stability).toBeGreaterThan(c3.stability);

    const previews = previewSrsIntervals(c3, "pos:t1@q1", now);
    expect(previews[1]).toContain("分钟");
    expect(previews[4]).toContain("天");
  });

  it("到期队列、薄弱队列与分卷热力图准确排序", () => {
    const now = 1_700_000_000_000;
    const store: SrsStore = {
      "pos:t1@q1": {
        id: "pos:t1@q1",
        area: "unrecht",
        reps: 1,
        lapses: 2,
        stability: 0.2,
        difficulty: 8.5,
        due: now - 1000,
        lastReview: now - 5000,
      },
      "pos:t2@q2": {
        id: "pos:t2@q2",
        area: "participation",
        reps: 4,
        lapses: 0,
        stability: 14,
        difficulty: 3.0,
        due: now + 86_400_000 * 10,
        lastReview: now - 5000,
      },
    };

    expect(countDue(sampleItems, store, now)).toBe(1);
    expect(pickDueQueue(sampleItems, store, 2, now)[0].id).toBe("pos:t1@q1");
    expect(pickWeakQueue(sampleItems, store, 2)[0].id).toBe("pos:t1@q1");

    const heat = buildAreaHeatmap(sampleItems, store, { unrecht: { answered: 4, correct: 1 } }, now);
    const u = heat.find((h) => h.area === "unrecht");
    const p = heat.find((h) => h.area === "participation");
    expect(u?.due).toBe(1);
    expect(u?.accuracy).toBe(25);
    expect((p?.mastery ?? 0) > (u?.mastery ?? 100)).toBe(true);
  });
});

describe("六法域横向对照矩阵完整性", () => {
  it("全部 18 项核心制度覆盖全部六个法域且无空字段", () => {
    expect(COMPARE_MATRIX.length).toBeGreaterThanOrEqual(18);
    for (const row of COMPARE_MATRIX) {
      for (const j of ["cn", "de", "jp", "tw", "uk-ew", "us"] as const) {
        expect(row.cells[j].statute.length).toBeGreaterThan(0);
        expect(row.cells[j].stance.length).toBeGreaterThan(0);
        expect(row.cells[j].detail.length).toBeGreaterThan(0);
      }
    }
  });
});
