"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { answerLabel, downstream, type Index, type PrereqTreeNode } from "@/lib/graph";
import {
  layoutRootTree,
  rootMainPath,
  rootStrokeWidth,
  rootTendrils,
  rootTipWisps,
  strandCenterUp,
  type RootNode,
} from "@/lib/roottree";
import { PREREQ_KIND_LABEL, type PrereqKind } from "@/lib/schema";
import { InlineRich } from "./RichText";
import { KindChip, LevelBadge } from "./ui";
import { IconStar } from "./icons";

/** 四类先决关系的克制单色线型 */
const KIND_DASH: Record<PrereqKind, string | undefined> = {
  foundational: undefined,
  logical: undefined,
  systematic: "6 4",
  conceptual: "1.5 3.5",
};

const CANOPY_NODE_W = 156;
const MAX_LEAVES = 6;

type View = { x: number; y: number; k: number };

export default function RootTree({
  ix,
  rootId,
  tree,
  walk,
  selection,
  onToggle,
}: {
  ix: Index;
  rootId: string;
  tree: PrereqTreeNode;
  walk: boolean;
  selection: Record<string, string>;
  onToggle: (qid: string, ans: string) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [heights, setHeights] = useState<Map<string, number>>(new Map());
  const [selected, setSelected] = useState<string>(rootId);
  const [flash, setFlash] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLDivElement>());

  // ---------- 向上延伸：依赖本题的下游问题 ----------
  const canopy = useMemo(() => downstream(ix, rootId).direct.map((p) => p.question), [ix, rootId]);
  const shownLeaves = canopy.slice(0, MAX_LEAVES);
  const leafRows = shownLeaves.length > 3 ? 2 : shownLeaves.length > 0 ? 1 : 0;
  const top = leafRows === 0 ? 74 : 58 + leafRows * 58 + 42;

  const layout = useMemo(
    () => layoutRootTree(tree, { collapsed, heights, top, gapY: 68 }),
    [tree, collapsed, heights, top],
  );
  const root = layout.root;

  // 上方对称排开的延伸节点
  const leaves = useMemo(() => {
    const perRow = Math.ceil(shownLeaves.length / Math.max(1, leafRows));
    return shownLeaves.map((qid, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, shownLeaves.length - row * perRow);
      const col = i - row * perRow;
      const x = root.x + (col - (inRow - 1) / 2) * (CANOPY_NODE_W + 18) + (row % 2 ? 36 : 0);
      return { qid, x, y: 24 + row * 58 };
    });
  }, [shownLeaves, leafRows, root.x]);

  const minLeafX = Math.min(Infinity, ...leaves.map((l) => l.x - CANOPY_NODE_W / 2));
  const maxLeafX = Math.max(-Infinity, ...leaves.map((l) => l.x + CANOPY_NODE_W / 2));
  const offsetX = Math.max(36, 48 - minLeafX);
  const width = Math.max(layout.width, maxLeafX + 48) + offsetX + 24;
  const height = layout.height + 36;
  const horizonY = root.y + Math.min(root.h, 96) / 2;
  const apexY = Math.max(24, root.y - 46);
  const byKey = useMemo(() => new Map(layout.nodes.map((n) => [n.key, n])), [layout.nodes]);

  // 同一张卡片下的几条根从底部微微错开引出，避免挤在一点
  const startOffsets = useMemo(() => {
    const groups = new Map<string, RootNode[]>();
    for (const n of layout.nodes) if (n.parentKey) groups.set(n.parentKey, [...(groups.get(n.parentKey) ?? []), n]);
    const m = new Map<string, number>();
    for (const [pk, kids] of groups) {
      const parent = byKey.get(pk)!;
      const sorted = [...kids].sort((a, b) => a.x - b.x);
      const spread = Math.min(26, (parent.w * 0.48) / sorted.length);
      sorted.forEach((c, i) => m.set(c.key, (i - (sorted.length - 1) / 2) * spread));
    }
    return m;
  }, [layout.nodes, byKey]);

  // 有可见子节点的节点集合，用来判断最深层末梢微须
  const visibleParents = useMemo(() => {
    const s = new Set<string>();
    for (const n of layout.nodes) if (n.parentKey) s.add(n.parentKey);
    return s;
  }, [layout.nodes]);

  // ---------- 测量卡片高度，按实际高度重新排布 ----------
  useLayoutEffect(() => {
    let changed = false;
    const next = new Map(heights);
    for (const [key, el] of cardRefs.current) {
      const h = el.offsetHeight;
      if (h && Math.abs((next.get(key) ?? 0) - h) > 1) {
        next.set(key, h);
        changed = true;
      }
    }
    if (changed) setHeights(next);
  }, [layout.nodes, walk, selection, heights]);

  // ---------- 平移与缩放 ----------
  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const fitted = useRef(false);

  const fit = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const vw = vp.clientWidth;
    const k = Math.max(vw < 640 ? 0.62 : 0.78, Math.min(1, vw / width));
    setView({ x: (vw - width * k) / 2, y: 4, k });
  }, [width]);

  useEffect(() => {
    if (!fitted.current && heights.size > 0) {
      fitted.current = true;
      fit();
    }
  }, [fit, heights.size]);
  useEffect(() => {
    fitted.current = false;
  }, [rootId]);

  const zoomAt = useCallback((factor: number, px?: number, py?: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const { x, y, k } = viewRef.current;
    const nk = Math.max(0.3, Math.min(2.2, k * factor));
    const cx = px ?? vp.clientWidth / 2;
    const cy = py ?? vp.clientHeight / 2;
    setView({ x: cx - ((cx - x) * nk) / k, y: cy - ((cy - y) * nk) / k, k: nk });
  }, []);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const r = vp.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top);
    };
    vp.addEventListener("wheel", onWheel, { passive: false });
    return () => vp.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a,button,[data-nodrag]")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = viewportRef.current!.getBoundingClientRect();
      zoomAt(d / pinch.current.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      pinch.current = { d };
      return;
    }
    setView((v) => ({ ...v, x: v.x + cur.x - prev.x, y: v.y + cur.y - prev.y }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  /** 把某个节点移到视野中间并轻闪提示 */
  const focusNode = useCallback(
    (key: string) => {
      const n = byKey.get(key);
      const vp = viewportRef.current;
      if (!n || !vp) return;
      const { k } = viewRef.current;
      setView({ k, x: vp.clientWidth / 2 - (n.x + offsetX) * k, y: vp.clientHeight / 3 - (n.y + n.h / 2) * k });
      setSelected(key);
      setFlash(key);
      setTimeout(() => setFlash((f) => (f === key ? null : f)), 2600);
    },
    [byKey, offsetX],
  );

  const firstKeyOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const n of layout.nodes) if (!n.repeated && !m.has(n.qid)) m.set(n.qid, n.key);
    return m;
  }, [layout.nodes]);

  const toggleCollapse = (key: string) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  const fullscreenRef = useRef<HTMLDivElement>(null);
  const toggleFullscreen = () => {
    const el = fullscreenRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().then(() => setTimeout(fit, 50));
  };

  const sel = byKey.get(selected) ?? root;
  const rootFadeId = `fm-root-fade-${uid}`;
  const stemFadeId = `fm-stem-fade-${uid}`;
  const horizonFadeId = `fm-horizon-fade-${uid}`;
  const glowId = `fm-mono-glow-${uid}`;

  return (
    <div>
      <div ref={fullscreenRef} className="relative overflow-hidden rounded-xl border border-border bg-surface [&:fullscreen]:rounded-none">
        <div
          ref={viewportRef}
          className="relative cursor-grab touch-none select-none active:cursor-grabbing"
          style={{ height: "clamp(420px, 68vh, 760px)" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="group"
          aria-label="先决问题根系图：上方是延伸问题，中央是本题，向下交织的细线是先决问题，最深处为根据论"
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ width, height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
          >
            <svg width={width} height={height} className="absolute left-0 top-0 overflow-visible" aria-hidden>
              <defs>
                {/* 伴生根丝向下自然渐隐 */}
                <linearGradient id={rootFadeId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--root)" stopOpacity={0.62} />
                  <stop offset="68%" stopColor="var(--root)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--root)" stopOpacity={0} />
                </linearGradient>
                {/* 中轴两侧汇根微丝渐隐 */}
                <linearGradient id={stemFadeId} x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="var(--root)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="var(--root)" stopOpacity={0} />
                </linearGradient>
                {/* 水平基准线两侧柔和消隐 */}
                <linearGradient id={horizonFadeId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--root)" stopOpacity={0} />
                  <stop offset="18%" stopColor="var(--root)" stopOpacity={0.14} />
                  <stop offset="50%" stopColor="var(--root)" stopOpacity={0.2} />
                  <stop offset="82%" stopColor="var(--root)" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="var(--root)" stopOpacity={0} />
                </linearGradient>
                {/* 分岔推演时的单色微光 */}
                <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="2.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <g transform={`translate(${offsetX},0)`}>
                {/* 1. 中心星轨同心圆（呼应应用图标的核心几何） */}
                <OrbitEmblem cx={root.x} cy={horizonY} />

                {/* 2. 极细水平基准线：轻柔区分向上延伸与向下溯源 */}
                <line
                  x1={Math.max(-offsetX, root.x - 420)}
                  x2={Math.min(width - offsetX, root.x + 420)}
                  y1={horizonY}
                  y2={horizonY}
                  stroke={`url(#${horizonFadeId})`}
                  strokeWidth={0.85}
                />

                {/* 3. 向上纤细中轴与对称细枝 */}
                <g fill="none" stroke="var(--root)" strokeLinecap="round">
                  <line x1={root.x} y1={root.y} x2={root.x} y2={apexY} strokeWidth={1.35} opacity={0.74} />
                  {leaves.length > 0 ? (
                    <>
                      <circle cx={root.x} cy={apexY} r={2.4} fill="var(--surface)" stroke="var(--root)" strokeWidth={1.25} />
                      {leaves.map((l) => {
                        const ty = l.y + 40;
                        const my = (apexY + ty) / 2;
                        return (
                          <g key={l.qid}>
                            <path
                              d={`M${root.x},${apexY + 6} C${(root.x + l.x) / 2},${apexY + 6} ${l.x},${my + 6} ${l.x},${ty}`}
                              strokeWidth={1.1}
                              opacity={0.52}
                            />
                            <circle cx={l.x} cy={ty} r={2} fill="var(--root)" opacity={0.58} />
                          </g>
                        );
                      })}
                    </>
                  ) : (
                    /* 无下游问题时，呼应图标顶端的极简平衡细弧与微点 */
                    <g opacity={0.62}>
                      <path
                        d={`M${root.x - 34},${apexY + 7} Q${root.x},${apexY - 2} ${root.x + 34},${apexY + 7}`}
                        strokeWidth={1.15}
                      />
                      <circle cx={root.x} cy={apexY + 2} r={2.6} fill="var(--surface)" stroke="var(--root)" strokeWidth={1.2} />
                      <circle cx={root.x - 34} cy={apexY + 7} r={1.4} fill="var(--root)" />
                      <circle cx={root.x + 34} cy={apexY + 7} r={1.4} fill="var(--root)" />
                    </g>
                  )}
                </g>

                {/* 4. 本题底部伴生竖丝（呼应图标根茎三线汇流） */}
                {layout.nodes.length > 1 && (
                  <g fill="none" strokeLinecap="round">
                    <path
                      d={`M${root.x - 11},${root.y + root.h - 1} C${root.x - 11},${root.y + root.h + 18} ${root.x - 15},${root.y + root.h + 30} ${root.x - 34},${root.y + root.h + 40}`}
                      stroke={`url(#${stemFadeId})`}
                      strokeWidth={1}
                    />
                    <path
                      d={`M${root.x + 11},${root.y + root.h - 1} C${root.x + 11},${root.y + root.h + 18} ${root.x + 15},${root.y + root.h + 30} ${root.x + 34},${root.y + root.h + 40}`}
                      stroke={`url(#${stemFadeId})`}
                      strokeWidth={1}
                    />
                  </g>
                )}

                {/* 5. 向下交织的单线先决根系 */}
                {layout.nodes.slice(1).map((n) => (
                  <Strand
                    key={n.key}
                    parent={byKey.get(n.parentKey!)!}
                    child={n}
                    startDx={startOffsets.get(n.key) ?? 0}
                    lit={walk && !!selection[n.qid] && !n.repeated}
                    active={sel.key === n.key}
                    fadeId={rootFadeId}
                    glowId={glowId}
                  />
                ))}

                {/* 6. 最深层叶子节点下方轻盈渐隐的末梢微须 */}
                {layout.nodes
                  .filter((n) => !n.repeated && !n.hasChildren && !visibleParents.has(n.key) && n.depth > 0)
                  .map((n) => (
                    <g key={`tips-${n.key}`} fill="none" stroke={`url(#${rootFadeId})`} strokeWidth={0.8} strokeLinecap="round">
                      {rootTipWisps(n.x, n.y + n.h, n.key).map((d, i) => (
                        <path key={i} d={d} />
                      ))}
                    </g>
                  ))}
              </g>
            </svg>

            {/* 向上延伸节点：极简细框卡片 */}
            {leaves.map((l) => {
              const q = ix.question.get(l.qid);
              return (
                <Link
                  key={l.qid}
                  href={`/question/${l.qid}/`}
                  title={`以本题为先决 ${q?.text ?? ""}`}
                  className="absolute line-clamp-2 rounded-lg border border-border bg-surface-2/90 px-2.5 py-1.5 text-center text-xs leading-snug text-ink-2 transition-colors hover:border-border-2 hover:bg-surface hover:text-ink"
                  style={{
                    left: l.x + offsetX - CANOPY_NODE_W / 2,
                    top: l.y,
                    width: CANOPY_NODE_W,
                  }}
                >
                  {q?.text}
                </Link>
              );
            })}
            {canopy.length > MAX_LEAVES && (
              <div className="absolute text-xs text-ink-3" style={{ left: root.x + offsetX + 18, top: apexY - 22 }}>
                另有 {canopy.length - MAX_LEAVES} 个延伸问题
              </div>
            )}
            {leaves.length > 0 && (
              <div className="absolute text-[11px] tracking-wider text-ink-3" style={{ left: root.x + offsetX + 14, top: apexY - 4 }}>
                向上延伸
              </div>
            )}

            {/* 节点卡片 */}
            {layout.nodes.map((n) => (
              <NodeCard
                key={n.key}
                n={n}
                ix={ix}
                offsetX={offsetX}
                isRoot={n.depth === 0}
                walk={walk}
                selection={selection}
                onToggle={onToggle}
                selected={sel.key === n.key}
                flashing={flash === n.key}
                onSelect={() => setSelected(n.key)}
                onCollapse={() => toggleCollapse(n.key)}
                onJump={() => {
                  const k = firstKeyOf.get(n.qid);
                  if (k) focusNode(k);
                }}
                hiddenCount={n.collapsed ? countBelow(tree, n.key) : 0}
                cardRef={(el) => {
                  if (el) cardRefs.current.set(n.key, el);
                  else cardRefs.current.delete(n.key);
                }}
              />
            ))}
          </div>
        </div>

        {/* 右上角控制按钮 */}
        <div className="absolute right-2.5 top-2.5 flex gap-1" data-nodrag>
          <button className="btn !px-2 !py-0.5 !text-[13px]" onClick={() => zoomAt(1.2)} aria-label="放大">
            ＋
          </button>
          <button className="btn !px-2 !py-0.5 !text-[13px]" onClick={() => zoomAt(1 / 1.2)} aria-label="缩小">
            －
          </button>
          <button className="btn !px-2 !py-0.5 !text-[13px]" onClick={fit}>
            适配
          </button>
          {collapsed.size > 0 && (
            <button className="btn !px-2 !py-0.5 !text-[13px]" onClick={() => setCollapsed(new Set())}>
              全部展开
            </button>
          )}
          <button className="btn !px-2 !py-0.5 !text-[13px]" onClick={toggleFullscreen}>
            全屏
          </button>
        </div>

        {/* 左下角操作提示（留白分隔，去冗余标点） */}
        <div className="pointer-events-none absolute bottom-2.5 left-3.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-ink-3">
          <span>拖动平移</span>
          <span>按住 Ctrl 或 ⌘ 滚动缩放</span>
          <span>点卡片看推演理由</span>
        </div>
      </div>

      <Legend />
      <NodeDetail ix={ix} n={sel} walk={walk} selection={selection} />
    </div>
  );
}

/** 某个折叠节点下面藏了多少个问题 */
function countBelow(tree: PrereqTreeNode, key: string): number {
  const find = (n: PrereqTreeNode, k: string): PrereqTreeNode | undefined => {
    if (k === key) return n;
    for (const c of n.children) {
      const r = find(c, `${k}>${c.question}`);
      if (r) return r;
    }
  };
  const count = (n: PrereqTreeNode): number => n.children.reduce((a, c) => a + 1 + count(c), 0);
  const hit = find(tree, tree.question);
  return hit ? count(hit) : 0;
}

/* ------------------------------------------------------------------ */

/** 中心星轨同心圆纹样，呼应应用图标视觉基因 */
function OrbitEmblem({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} fill="none">
      <circle r={56} stroke="var(--root)" strokeOpacity={0.09} strokeWidth={0.85} />
      <circle r={86} stroke="var(--root)" strokeOpacity={0.075} strokeWidth={0.8} />
      <circle r={118} stroke="var(--root)" strokeOpacity={0.06} strokeWidth={0.75} strokeDasharray="2 5" />
      <circle cx={-40} cy={-39} r={2} fill="var(--root)" fillOpacity={0.32} />
      <circle cx={66} cy={-54} r={1.6} fill="var(--root)" fillOpacity={0.28} />
      <circle cx={82} cy={32} r={1.7} fill="var(--root)" fillOpacity={0.26} />
      <circle cx={-84} cy={20} r={1.5} fill="var(--root)" fillOpacity={0.24} />
    </g>
  );
}

/** 极简细线交织根须 */
function Strand({
  parent,
  child,
  startDx,
  lit,
  active,
  fadeId,
  glowId,
}: {
  parent: RootNode;
  child: RootNode;
  startDx: number;
  lit: boolean;
  active: boolean;
  fadeId: string;
  glowId: string;
}) {
  const x1 = parent.x + startDx;
  const y1 = parent.y + parent.h - 1;
  const x2 = child.x;
  const y2 = child.y + 1;
  const kind = child.edge?.kind ?? "logical";
  const mainD = rootMainPath(x1, y1, x2, y2);
  const strokeW = rootStrokeWidth(child.leaves, kind);
  const tendrils = child.repeated ? [] : rootTendrils(x1, y1, x2, y2, child.key);
  const tip = `${PREREQ_KIND_LABEL[kind]}${
    child.edge?.why ? ` ${child.edge.why.replace(/\[\[[a-z]+:[^|\]]+\|?([^\]]*)\]\]/g, "$1")}` : ""
  }`;

  return (
    <g>
      <title>{tip}</title>
      {/* 伴生渐隐细丝：构筑图标般轻盈交织的根脉感 */}
      {tendrils.map((t, i) => (
        <path key={i} d={t.d} fill="none" stroke={`url(#${fadeId})`} strokeWidth={t.width} strokeLinecap="round" />
      ))}

      {/* 主根细线 */}
      <path
        d={mainD}
        fill="none"
        stroke="var(--root)"
        strokeWidth={active ? strokeW + 0.35 : strokeW}
        strokeDasharray={KIND_DASH[kind]}
        strokeLinecap="round"
        opacity={child.repeated ? 0.34 : active ? 0.96 : 0.78}
      />

      {/* 分岔推演单色微光流 */}
      {lit && (
        <>
          <path
            d={strandCenterUp(x1, y1, x2, y2)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.26}
            filter={`url(#${glowId})`}
          />
          <path
            d={strandCenterUp(x1, y1, x2, y2)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={1.7}
            strokeLinecap="round"
            className="sap-flow"
          />
        </>
      )}

      {/* 两端精巧衔接圆点 */}
      <circle cx={x1} cy={y1} r={2.2} fill="var(--surface)" stroke="var(--root)" strokeWidth={1.15} opacity={child.repeated ? 0.45 : 0.82} />
      <circle cx={x2} cy={y2} r={2.2} fill="var(--surface)" stroke="var(--root)" strokeWidth={1.15} opacity={child.repeated ? 0.45 : 0.82} />
    </g>
  );
}

/* ------------------------------------------------------------------ */

function NodeCard({
  n,
  ix,
  offsetX,
  isRoot,
  walk,
  selection,
  onToggle,
  selected,
  flashing,
  onSelect,
  onCollapse,
  onJump,
  hiddenCount,
  cardRef,
}: {
  n: RootNode;
  ix: Index;
  offsetX: number;
  isRoot: boolean;
  walk: boolean;
  selection: Record<string, string>;
  onToggle: (qid: string, ans: string) => void;
  selected: boolean;
  flashing: boolean;
  onSelect: () => void;
  onCollapse: () => void;
  onJump: () => void;
  hiddenCount: number;
  cardRef: (el: HTMLDivElement | null) => void;
}) {
  const q = ix.question.get(n.qid);
  if (!q) return null;
  const foundation = q.level === "foundation";
  const chosen = selection[n.qid];

  if (n.repeated)
    return (
      <div
        ref={cardRef}
        className="absolute rounded-lg border border-dashed border-border-2 bg-bg/95 px-2.5 py-1.5 text-xs text-ink-3"
        style={{ left: n.x + offsetX - n.w / 2, top: n.y, width: n.w }}
      >
        <button className="line-clamp-3 text-left leading-snug hover:text-ink" onClick={onJump} title={`已在别处展开 ${q.text}`}>
          ↗ <span className="text-ink-2">{q.text}</span>
        </button>
      </div>
    );

  // 分岔推演：下层选定的答案沿细线传导上来
  const incoming = walk
    ? (ix.prereqsOf.get(n.qid) ?? [])
        .map((p) => {
          const a = selection[p.requires];
          const b = a ? p.branches.find((x) => x.answer === a) : undefined;
          return b ? { from: p.requires, answer: a, leadsTo: b.leadsTo } : null;
        })
        .filter((x): x is { from: string; answer: string; leadsTo: string } => !!x)
    : [];

  return (
    <div
      ref={cardRef}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a,button")) onSelect();
      }}
      className={`absolute rounded-xl border py-2.5 pr-3.5 transition-shadow ${foundation ? "pl-4" : "pl-3.5"} ${flashing ? "node-flash" : ""}`}
      style={{
        left: n.x + offsetX - n.w / 2,
        top: n.y,
        width: n.w,
        background: foundation ? "var(--accent-soft)" : "var(--surface)",
        borderWidth: isRoot || selected ? 1.5 : 1,
        borderColor: selected ? "var(--accent)" : isRoot || foundation ? "var(--border-2)" : "var(--border)",
        boxShadow: selected
          ? "0 0 0 2.5px color-mix(in oklab, var(--accent) 18%, transparent), 0 8px 22px -12px rgb(var(--shadow-rgb) / 0.32)"
          : "0 1px 2px rgb(var(--shadow-rgb) / 0.05), 0 6px 16px -12px rgb(var(--shadow-rgb) / 0.2)",
        cursor: "pointer",
      }}
    >
      {/* 根据论左侧极简高对比实线，单色即可一眼辨认 */}
      {foundation && <span aria-hidden className="absolute bottom-2.5 left-1.5 top-2.5 w-[2.5px] rounded-full bg-accent" />}

      <div className="mb-0.5 flex items-center gap-1.5 text-[11px] text-ink-3">
        {foundation && (
          <span className="inline-flex items-center gap-1 font-medium text-accent-ink">
            <IconStar size={11} filled />
            根据论
          </span>
        )}
        {isRoot && !foundation && <span className="font-medium text-ink-2">本题</span>}
        <span className="truncate">{ix.concept.get(q.concept)?.name}</span>
      </div>

      <Link
        href={`/question/${q.id}/`}
        className={`block font-serif leading-snug hover:underline ${isRoot ? "text-[15.5px] font-bold" : "text-[14px] font-semibold"}`}
      >
        {q.text}
      </Link>

      {walk && (
        <div className="mt-1.5 flex flex-wrap gap-1" data-nodrag>
          {q.answers.map((a) => (
            <button
              key={a.id}
              className="btn !rounded-md !px-1.5 !py-0 !text-[12px] !font-normal"
              aria-pressed={chosen === a.id}
              title={a.summary}
              onClick={() => onToggle(q.id, a.id)}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}

      {incoming.length > 0 && (
        <ul className="mt-1.5 space-y-1 border-t border-border pt-1.5 text-[12px] leading-snug text-ink-2">
          {incoming.map((x) => (
            <li key={x.from}>
              <span className="font-medium text-accent-ink">↑ 取「{answerLabel(ix, x.from, x.answer)}」</span>{" "}
              <InlineRich text={x.leadsTo} ix={ix} />
            </li>
          ))}
        </ul>
      )}

      {n.hasChildren && (
        <button
          onClick={onCollapse}
          className="absolute -bottom-3 left-1/2 flex h-6 min-w-6 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-surface px-1.5 text-[11px] text-ink-3 shadow-sm hover:border-border-2 hover:text-ink"
          aria-expanded={!n.collapsed}
          aria-label={n.collapsed ? `展开下面的 ${hiddenCount} 个先决问题` : "收起下面的先决问题"}
        >
          {n.collapsed ? `＋${hiddenCount}` : "－"}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Legend() {
  const kinds: { key: PrereqKind; width: number }[] = [
    { key: "foundational", width: 1.9 },
    { key: "logical", width: 1.3 },
    { key: "systematic", width: 1.3 },
    { key: "conceptual", width: 1.3 },
  ];
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-3">
      {kinds.map(({ key, width }) => (
        <span key={key} className="inline-flex items-center gap-2">
          <svg width="24" height="8" aria-hidden>
            <line
              x1="1"
              y1="4"
              x2="23"
              y2="4"
              stroke="var(--root)"
              strokeWidth={width}
              strokeDasharray={KIND_DASH[key]}
              strokeLinecap="round"
            />
          </svg>
          {PREREQ_KIND_LABEL[key]}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-3 w-[3px] rounded-full bg-accent" />
        根据论
      </span>
    </div>
  );
}

function NodeDetail({ ix, n, walk, selection }: { ix: Index; n: RootNode; walk: boolean; selection: Record<string, string> }) {
  const q = ix.question.get(n.qid);
  if (!q) return null;
  const edge = n.edge;
  const chosen = selection[n.qid];
  return (
    <div className="card mt-3 p-3.5 text-sm sm:p-4" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2.5">
        <LevelBadge level={q.level} />
        <Link href={`/question/${q.id}/`} className="font-serif text-base font-semibold hover:underline">
          {q.text}
        </Link>
        <Link href={`/concept/${q.concept}/`} className="text-xs text-ink-3 hover:text-ink">
          {ix.concept.get(q.concept)?.name}
        </Link>
      </div>
      {q.summary && <p className="prose-cn mt-1.5 text-ink-2">{q.summary}</p>}
      {edge ? (
        <div className="mt-2.5 space-y-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <KindChip kind={edge.kind} />
            <span className="text-ink-2">
              构成{" "}
              <Link href={`/question/${edge.question}/`} className="link">
                {ix.question.get(edge.question)?.text}
              </Link>{" "}
              的先决前提，<InlineRich text={edge.why} ix={ix} />
            </span>
          </div>
          {edge.branches.length > 0 && (
            <ul className="space-y-1 pl-1">
              {edge.branches.map((b) => (
                <li
                  key={b.answer}
                  className={walk && chosen === b.answer ? "rounded-md px-2 py-1" : ""}
                  style={walk && chosen === b.answer ? { background: "var(--accent-soft)" } : undefined}
                >
                  <span className="font-medium text-ink">取「{answerLabel(ix, n.qid, b.answer)}」</span>{" "}
                  <InlineRich text={b.leadsTo} ix={ix} />
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="mt-2 text-ink-3">
          这是你当前查看的问题。向下延伸的每一缕细线，都是回答它之前需要先解决的前提；点击任意卡片可看推演理由。
        </p>
      )}
    </div>
  );
}
