/**
 * 繁星图绘制引擎（2D Canvas）：极简天文星盘细描 + 单色明度星阶 + 发丝级悬停柔光丝。
 * 素纸亮起月黑丝，松烟亮起墨绿丝，砚墨亮起月银丝。
 */
import { LINK_DASH, type StarStyle } from "@/lib/star-themes";
import type { SL, SN } from "../starmap-shared";

type Sprite = { c: HTMLCanvasElement; half: number };

export type Painter = {
  cache: Map<string, Sprite>;
  nodeAlpha: Map<string, number>;
  linkAlpha: Map<SL, number>;
  theme: string;
};

export function createPainter(theme: string): Painter {
  return { cache: new Map(), nodeAlpha: new Map(), linkAlpha: new Map(), theme };
}

export function setPainterTheme(p: Painter, theme: string) {
  if (p.theme === theme) return;
  p.cache.clear();
  p.theme = theme;
}

/* ---------------- 工具 ---------------- */

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function rng(seed: number) {
  let s = Math.floor(seed * 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

export function hexA(hex: string, a: number) {
  return `rgba(${rgb(hex)},${a})`;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/* ---------------- 背景星盘 ---------------- */

export function paintSky(cv: HTMLCanvasElement, s: StarStyle, seed: string) {
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const g = cv.getContext("2d");
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  const base = g.createRadialGradient(w * 0.45, h * 0.4, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  base.addColorStop(0, s.sky[0]);
  base.addColorStop(0.55, s.sky[1]);
  base.addColorStop(1, s.sky[2]);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // 极细同心经纬星盘
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.min(w, h) * 0.44;
  g.strokeStyle = hexA(s.grid, s.darkSky ? 0.045 : 0.042);
  g.lineWidth = 0.6;
  for (const ratio of [0.34, 0.68, 1]) {
    g.beginPath();
    g.arc(cx, cy, maxR * ratio, 0, Math.PI * 2);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(cx - maxR * 1.12, cy);
  g.lineTo(cx + maxR * 1.12, cy);
  g.moveTo(cx, cy - maxR * 1.06);
  g.lineTo(cx, cy + maxR * 1.06);
  g.stroke();

  // 克制的微尘星点
  const R = rng(hash(seed + s.name));
  const count = s.darkSky ? 260 : 120;
  for (let i = 0; i < count; i++) {
    const x = R() * w;
    const y = R() * h;
    const r = 0.35 + R() * 0.55;
    const a = s.darkSky ? 0.08 + R() * 0.22 : 0.025 + R() * 0.045;
    g.fillStyle = hexA(s.darkSky ? "#e8edf5" : s.ink, a);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
}

/* ---------------- 聚焦平滑渐变 ---------------- */

export function updateFocus(p: Painter, nodes: SN[], links: SL[], focus: string | null, near: Set<string> | null, dt: number, reduced: boolean) {
  const k = reduced ? 1 : Math.min(1, dt / 130);
  for (const n of nodes) {
    const target = !focus || n.id === focus || near?.has(n.id) ? 1 : 0.14;
    const cur = p.nodeAlpha.get(n.id) ?? 1;
    p.nodeAlpha.set(n.id, cur + (target - cur) * k);
  }
  for (const l of links) {
    const a = l.source as SN;
    const b = l.target as SN;
    const touches = !!focus && (a.id === focus || b.id === focus);
    const target = !focus ? 1 : touches ? 3 : 0.16;
    const cur = p.linkAlpha.get(l) ?? 1;
    p.linkAlpha.set(l, cur + (target - cur) * k);
  }
}

/* ---------------- 星座名（不画脏污晕染） ---------------- */

export function drawHaze() {
  /* 保持底图绝对干净 */
}

export function drawConstellationName(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, scale: number, s: StarStyle) {
  ctx.save();
  ctx.font = `500 ${11.5 / Math.max(scale, 0.65)}px "Songti SC","Noto Serif SC",serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillStyle = hexA(s.constel, s.darkSky ? 0.42 : 0.52);
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* ---------------- 3D 复用贴图 ---------------- */

export function spriteCanvas(p: Painter, s: StarStyle, n: Pick<SN, "group" | "r">, res = 4): Sprite {
  const rb = Math.round(Math.max(n.r * 0.78, 2.5) * 2) / 2;
  const half = rb * 2.4;
  const sc = Math.max(1, Math.min(res, Math.floor(512 / (half * 2))));
  const key = `${n.group}:${rb}:${sc}`;
  const hit = p.cache.get(key);
  if (hit) return hit;
  const c = makeCanvas(half * 2 * sc, half * 2 * sc);
  const g = c.getContext("2d")!;
  g.scale(sc, sc);
  g.translate(half, half);
  const col = s.groups[n.group];
  if (s.darkSky) {
    const gr = g.createRadialGradient(0, 0, rb * 0.2, 0, 0, rb * 2.2);
    gr.addColorStop(0, hexA(col, 0.32));
    gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, rb * 2.2, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = col;
  g.beginPath();
  g.arc(0, 0, rb, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = s.darkSky ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.38)";
  g.beginPath();
  g.arc(-rb * 0.22, -rb * 0.22, Math.max(0.8, rb * 0.18), 0, Math.PI * 2);
  g.fill();
  const out = { c, half };
  p.cache.set(key, out);
  return out;
}

/* ---------------- 每帧：星体、发丝柔光连线、标签 ---------------- */

export function drawStar(
  ctx: CanvasRenderingContext2D,
  n: SN,
  s: StarStyle,
  p: Painter,
  _t: number,
  scale: number,
  focused: boolean,
  _reduced: boolean,
  linked = false,
) {
  if (n.x == null || n.y == null) return;
  const A = p.nodeAlpha.get(n.id) ?? 1;
  const r = Math.max(n.r * 0.78, 2.6);
  const lw = 1 / scale;
  const col = s.groups[n.group];
  const x = n.x;
  const y = n.y;

  ctx.save();
  ctx.globalAlpha = A;

  // 聚焦或关联星体：极细发光外环
  if (focused || linked) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r + (focused ? 4.2 : 2.6) * lw, 0, Math.PI * 2);
    ctx.strokeStyle = s.beam.ring;
    ctx.lineWidth = (focused ? 0.85 : 0.6) * lw;
    ctx.shadowColor = s.beam.blur;
    ctx.shadowBlur = focused ? 6 : 3;
    ctx.stroke();
    ctx.restore();
  }

  // 根据论：极细双环
  if (n.foundation) {
    ctx.beginPath();
    ctx.arc(x, y, r + 3.2 * lw, 0, Math.PI * 2);
    ctx.strokeStyle = hexA(col, 0.52);
    ctx.lineWidth = 0.65 * lw;
    ctx.stroke();
  }

  // 英美法系：点状虚环
  if (n.tradition === "common") {
    ctx.beginPath();
    ctx.setLineDash([1.6 * lw, 2.6 * lw]);
    ctx.arc(x, y, r + 5.6 * lw, 0, Math.PI * 2);
    ctx.strokeStyle = hexA(col, 0.48);
    ctx.lineWidth = 0.6 * lw;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 星体本体
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();

  // 细微高光点
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.22, Math.max(0.85, r * 0.18), 0, Math.PI * 2);
  ctx.fillStyle = s.darkSky ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.36)";
  ctx.fill();

  ctx.restore();
}

export function drawLink(ctx: CanvasRenderingContext2D, l: SL, s: StarStyle, p: Painter, t: number, scale: number, reduced: boolean) {
  const a = l.source as SN;
  const b = l.target as SN;
  if (a.x == null || b.x == null || a.y == null || b.y == null) return;
  const A = p.linkAlpha.get(l) ?? 1;
  const isHi = A > 1.35;
  const isDim = A < 0.45;
  const seed = hash(`${a.id}>${b.id}`);
  const lw = 1 / scale;
  const dash = LINK_DASH[l.type];

  ctx.save();
  if (isHi) {
    const hiAlpha = Math.min(1, (A - 1) / 1.6);
    const beam = s.beam;

    // 1. 贴边极轻柔雾
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = beam.aura;
    ctx.globalAlpha = (s.darkSky ? 0.55 : 0.45) * hiAlpha;
    ctx.lineWidth = 1.65 * lw;
    ctx.lineCap = "round";
    ctx.shadowColor = beam.blur;
    ctx.shadowBlur = s.darkSky ? 7 : 4;
    ctx.stroke();

    // 2. 发丝级主光丝（两端略淡，中段清晰）
    ctx.shadowBlur = 0;
    ctx.globalAlpha = hiAlpha;
    const lineGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    lineGrad.addColorStop(0, beam.aura);
    lineGrad.addColorStop(0.18, beam.mid);
    lineGrad.addColorStop(0.82, beam.mid);
    lineGrad.addColorStop(1, beam.aura);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (dash.length) ctx.setLineDash(dash.map((d) => d * lw));
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 0.85 * lw;
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. 极细亮芯
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = beam.core;
    ctx.globalAlpha = (s.darkSky ? 0.65 : 0.5) * hiAlpha;
    ctx.lineWidth = 0.35 * lw;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (dash.length) ctx.setLineDash(dash.map((d) => d * lw));
    ctx.strokeStyle = hexA(s.ink, s.linkAlpha * (isDim ? 0.22 : 1));
    ctx.lineWidth = 0.55 * lw;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  if (!reduced && !isDim) {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const count = isHi && l.type === "prereq" ? Math.min(1 + Math.floor(l.weight / 2), 2) : 1;
    for (let i = 0; i < count; i++) {
      const speed = isHi ? 0.042 : 0.022;
      const u = ((t * speed) / len + seed + i / count) % 1;
      drawSpark(ctx, a, b, u, 1, isHi, len, s, scale);
      if (l.flow === "both") drawSpark(ctx, a, b, 1 - u, -1, isHi, len, s, scale);
    }
  }
}

function drawSpark(
  ctx: CanvasRenderingContext2D,
  a: SN,
  b: SN,
  u: number,
  dir: number,
  isHi: boolean,
  len: number,
  s: StarStyle,
  scale: number,
) {
  const x = a.x! + (b.x! - a.x!) * u;
  const y = a.y! + (b.y! - a.y!) * u;
  const lw = 1 / scale;

  ctx.save();
  if (isHi) {
    const tail = Math.min(0.2, (24 * lw) / len);
    const u2 = Math.max(0, Math.min(1, u - tail * dir));
    const tx = a.x! + (b.x! - a.x!) * u2;
    const ty = a.y! + (b.y! - a.y!) * u2;
    const grad = ctx.createLinearGradient(tx, ty, x, y);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(1, s.beam.core);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x, y);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 0.95 * lw;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.shadowColor = s.beam.blur;
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 * lw, 0, Math.PI * 2);
    ctx.fillStyle = s.beam.dot;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 0.9 * lw, 0, Math.PI * 2);
    ctx.fillStyle = hexA(s.comet[0], s.darkSky ? 0.28 : 0.22);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLabels(ctx: CanvasRenderingContext2D, nodes: SN[], s: StarStyle, p: Painter, scale: number, focus: string | null, near: Set<string> | null) {
  const pick = nodes
    .filter((n) => n.x != null && (n.r * scale > 6.5 || scale > 2.2 || (focus && (n.id === focus || near?.has(n.id)))))
    .sort((a, b) => Number(b.id === focus) - Number(a.id === focus) || b.r - a.r);
  const placed: [number, number, number, number][] = [];
  const lw = 1 / scale;
  const hitStar = (x0: number, y0: number, x1: number, y1: number) =>
    nodes.some((m) => {
      if (m.x == null || m.y == null) return false;
      const r = Math.max(m.r * 0.78, 2.6) + 2 * lw;
      return m.x + r > x0 && m.x - r < x1 && m.y + r > y0 && m.y - r < y1;
    });

  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  for (const n of pick) {
    const big = n.foundation || n.r >= 9;
    const fs = (big ? 13 : 11.5) * lw;
    ctx.font = `400 ${fs}px "Huiwen-mincho","LXGW WenKai GB Screen","Songti SC",serif`;
    const w = ctx.measureText(n.label).width;
    const h = fs * 1.25;
    const r = Math.max(n.r * 0.78, 2.6) + 6 * lw;
    const x = n.x!;
    const y = n.y!;
    const opts: [number, number][] = [
      [x - w / 2, y + r + 2 * lw],
      [x + r + 3 * lw, y - h / 2],
      [x - r - 3 * lw - w, y - h / 2],
      [x - w / 2, y - r - 2 * lw - h],
    ];
    let spot: [number, number, number, number] | null = null;
    for (const [x0, y0] of opts) {
      const x1 = x0 + w;
      const y1 = y0 + h;
      if (placed.some((q) => !(x1 < q[0] || x0 > q[2] || y1 < q[1] || y0 > q[3]))) continue;
      if (hitStar(x0 + 2 * lw, y0 + 2 * lw, x1 - 2 * lw, y1 - 2 * lw)) continue;
      spot = [x0, y0, x1, y1];
      break;
    }
    if (!spot) {
      if (n.id !== focus) continue;
      spot = [opts[0][0], opts[0][1], opts[0][0] + w, opts[0][1] + h];
    }
    placed.push(spot);
    const A = p.nodeAlpha.get(n.id) ?? 1;
    ctx.globalAlpha = Math.max(0.2, A);
    const ty = spot[1] + h / 2;
    if (s.darkSky) {
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 5;
    } else {
      ctx.strokeStyle = hexA(s.halo, 0.92);
      ctx.lineWidth = 3.2 * lw;
      ctx.lineJoin = "round";
      ctx.strokeText(n.label, spot[0], ty);
    }
    ctx.fillStyle = s.label;
    ctx.fillText(n.label, spot[0], ty);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
