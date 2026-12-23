/**
 * 繁星图的三套克制主题配色：素纸配发光月黑丝，松烟配发光墨绿丝，砚墨配发光月银丝。
 * 节点采用同色系单色明度阶梯，避免杂乱彩球；仅在悬停或聚焦时点亮极细柔光丝线。
 */
import type { StarGroup, StarLinkType } from "./starmap";
import type { ResolvedTheme } from "./theme";

export type StarBeam = {
  aura: string;
  mid: string;
  core: string;
  dot: string;
  ring: string;
  blur: string;
};

export type StarStyle = {
  name: string;
  darkSky: boolean;
  /** 底色径向渐变（中心、中段、边缘） */
  sky: readonly [string, string, string];
  /** 单色明度阶梯：基础论最沉，阶层居中，分论最轻 */
  groups: Readonly<Record<StarGroup, string>>;
  /** 悬停与聚焦时的柔光丝线配色 */
  beam: StarBeam;
  /** 3D 流动微粒与常态光点色 */
  comet: readonly string[];
  label: string;
  halo: string;
  constel: string;
  grid: string;
  linkAlpha: number;
  ink: string;
  accent: string;
  panel: { bg: string; border: string; ink: string; ink2: string; link: string };
  bloom: number;
};

export const STAR_STYLES: Record<ResolvedTheme, StarStyle> = {
  light: {
    name: "素纸",
    darkSky: false,
    sky: ["#fdfcfa", "#fcfbf8", "#f6f4ef"],
    groups: { base: "#1d222b", theory: "#5d636e", sanction: "#8d929c" },
    beam: {
      aura: "rgba(96, 118, 148, 0.24)",
      mid: "rgba(24, 31, 44, 0.86)",
      core: "#dce6f2",
      dot: "#1a2230",
      ring: "rgba(34, 44, 62, 0.62)",
      blur: "rgba(116, 142, 178, 0.78)",
    },
    comet: ["#243044"],
    label: "#1b1d21",
    halo: "#fcfbf8",
    constel: "#565a62",
    grid: "#20242a",
    linkAlpha: 0.11,
    ink: "#1b1d21",
    accent: "#18181b",
    panel: { bg: "rgb(255 255 255 / 0.92)", border: "rgb(227 226 221 / 0.95)", ink: "#141416", ink2: "#52525a", link: "#141416" },
    bloom: 0,
  },
  pine: {
    name: "松烟",
    darkSky: false,
    sky: ["#f8faf7", "#f5f7f4", "#edf1ec"],
    groups: { base: "#1f362d", theory: "#526960", sanction: "#83968d" },
    beam: {
      aura: "rgba(56, 126, 98, 0.20)",
      mid: "rgba(42, 104, 80, 0.78)",
      core: "#b6e0ce",
      dot: "#2c6b53",
      ring: "rgba(44, 108, 84, 0.60)",
      blur: "#5aa889",
    },
    comet: ["#2c6b53"],
    label: "#1a2520",
    halo: "#f5f7f4",
    constel: "#4a5c54",
    grid: "#1c2c24",
    linkAlpha: 0.11,
    ink: "#1a2520",
    accent: "#2c5a48",
    panel: { bg: "rgb(250 251 250 / 0.92)", border: "rgb(216 223 214 / 0.95)", ink: "#151e1a", ink2: "#44524b", link: "#25503f" },
    bloom: 0,
  },
  dark: {
    name: "砚墨",
    darkSky: true,
    sky: ["#131519", "#0f1012", "#0a0b0d"],
    groups: { base: "#e8e9e4", theory: "#9da2ad", sanction: "#707682" },
    beam: {
      aura: "rgba(216, 226, 240, 0.22)",
      mid: "rgba(222, 232, 244, 0.82)",
      core: "#ffffff",
      dot: "#ffffff",
      ring: "rgba(224, 232, 244, 0.65)",
      blur: "#dce6f4",
    },
    comet: ["#dee8f4"],
    label: "#ecece8",
    halo: "#0f1012",
    constel: "#9ca3af",
    grid: "#eaecef",
    linkAlpha: 0.12,
    ink: "#ecece8",
    accent: "#e8e8e4",
    panel: { bg: "rgb(21 22 25 / 0.92)", border: "rgb(45 48 57 / 0.92)", ink: "#f0f0ec", ink2: "#a5a7b0", link: "#f0f0ec" },
    bloom: 0.35,
  },
};

export function skyCss(s: StarStyle): string {
  return `radial-gradient(ellipse at 42% 35%, ${s.sky[0]} 0%, ${s.sky[1]} 55%, ${s.sky[2]} 100%)`;
}

/** 关系类型线型：先决/属种/构成/派生实线，跨法系或对称关系虚线 */
export const LINK_DASH: Record<StarLinkType, readonly number[]> = {
  prereq: [],
  is_a: [],
  part_of: [],
  derived_from: [],
  functional_equivalent: [4, 3],
  symmetric: [1, 3],
  opposes: [6, 2, 1, 2],
  transplanted_to: [9, 4],
};
