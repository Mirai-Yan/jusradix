import { describe, expect, it } from "vitest";
import { LINK_DASH, skyCss, STAR_STYLES } from "../src/lib/star-themes";
import { DARK_THEMES, THEMES } from "../src/lib/theme";

function lin(v: number) {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}
function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(lin);
}
function contrast(a: string, b: string) {
  const L = (h: string) => {
    const [r, g, bl] = rgb(h);
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe("繁星图三套学术主题", () => {
  it("每套主题都有星图配置，深浅底色与界面一致", () => {
    for (const t of THEMES) {
      if (t.id === "system") continue;
      const s = STAR_STYLES[t.id];
      expect(s, t.id).toBeDefined();
      expect(s.darkSky, t.id).toBe(DARK_THEMES.has(t.id));
      expect(s.bloom > 0, t.id).toBe(s.darkSky);
      expect(skyCss(s)).toContain(s.sky[1]);
      expect(s.beam.mid).toBeTruthy();
      expect(s.beam.core).toBeTruthy();
    }
  });

  it("节点三阶明度分明，与底色保持可辨", () => {
    for (const [id, s] of Object.entries(STAR_STYLES)) {
      expect(s.groups.base).not.toBe(s.groups.theory);
      expect(s.groups.theory).not.toBe(s.groups.sanction);
      expect(contrast(s.groups.base, s.sky[1]), `${id} base`).toBeGreaterThanOrEqual(8);
      expect(contrast(s.groups.theory, s.sky[1]), `${id} theory`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("标签对底色的对比度不低于 4.5", () => {
    for (const [id, s] of Object.entries(STAR_STYLES)) {
      for (const sky of s.sky) expect(contrast(s.label, sky), `${id} ${s.label} / ${sky}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("每种关系类型都有线型，虚线类型互不重复", () => {
    const dashed = Object.values(LINK_DASH).filter((d) => d.length).map((d) => d.join(","));
    expect(new Set(dashed).size).toBe(dashed.length);
  });
});
