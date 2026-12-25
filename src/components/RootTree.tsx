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
import { PREREQ_KIND_LABEL, type PrereqKind, type Prerequisite } from "@/lib/schema";
import { InlineRich } from "./RichText";
import { KindChip, LevelBadge } from "./ui";
import { IconStar, IconX } from "./icons";

/** 四类先决关系的克制单色线型 */
const KIND_DASH: Record<PrereqKind, string | undefined> = {
  foundational: undefined,
  logical: undefined,
  systematic: "6 4",
  conceptual: "1.5 3.5",
};

const CANOPY_NODE_W = 216;
const MAX_LEAVES = 6;

type View = { x: number; y: number; k: number };

type ExpandedTarget =
  | { kind: "node"; key: string; qid: string; edge?: Prerequisite }
  | { kind: "canopy"; qid: string; edge: Prerequisite };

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
  const [leafHeights, setLeafHeights] = useState<Map<string, number>>(new Map());
  const [selected, setSelected] = useState<string>(rootId);
  const [expanded, setExpanded] = useState<ExpandedTarget | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLDivElement>());
  const leafRefs = useRef(new Map<string, HTMLButtonElement>());

  // ---------- 向上延伸：依赖本题的下游问题 ----------
  const canopyEdges = useMemo(() => downstream(ix, rootId).direct, [ix, rootId]);
  const shownCanopy = canopyEdges.slice(0, MAX_LEAVES);
  const leafRows = shownCanopy.length > 3 ? 2 : shownCanopy.length > 0 ? 1 : 0;

  const rowLeafMaxH = useMemo(() => {
    const perRow = Math.ceil(shownCanopy.length / Math.max(1, leafRows));
    const hs = [0, 0];
    shownCanopy.forEach((p, i) => {
      const row = Math.floor(i / perRow);
      hs[row] = Math.max(hs[row], leafHeights.get(p.question) ?? 72);
    });
    return hs;
  }, [shownCanopy, leafRows, leafHeights]);

  const top = useMemo(() => {
    if (leafRows === 0) return 76;
    if (leafRows === 1) return 26 + rowLeafMaxH[0] + 62;
    return 26 + rowLeafMaxH[0] + 20 + rowLeafMaxH[1] + 62;
  }, [leafRows, rowLeafMaxH]);

  const layout = useMemo(
    () => layoutRootTree(tree, { collapsed, heights, cardW: 216, rootW: 304, gapX: 24, gapY: 68, top }),
    [tree, collapsed, heights, top],
  );
  const root = layout.root;

  // 上方对称排开的延伸节点（完整展示文字，不截断）
  const leaves = useMemo(() => {
    const perRow = Math.ceil(shownCanopy.length / Math.max(1, leafRows));
    return shownCanopy.map((edge, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, shownCanopy.length - row * perRow);
      const col = i - row * perRow;
      const x = root.x + (col - (inRow - 1) / 2) * (CANOPY_NODE_W + 20) + (row % 2 ? 32 : 0);
      const y = row === 0 ? 22 : 22 + rowLeafMaxH[0] + 20;
      const h = leafHeights.get(edge.question) ?? 72;
      return { qid: edge.question, edge, x, y, h };
    });
  }, [shownCanopy, leafRows, root.x, rowLeafMaxH, leafHeights]);

  const minLeafX = Math.min(Infinity, ...leaves.map((l) => l.x - CANOPY_NODE_W / 2));
  const maxLeafX = Math.max(-Infinity, ...leaves.map((l) => l.x + CANOPY_NODE_W / 2));
  const offsetX = Math.max(36, 48 - minLeafX);
  const width = Math.max(layout.width, maxLeafX + 48) + offsetX + 24;
  const height = layout.height + 36;
  const horizonY = root.y + Math.min(root.h, 96) / 2;
  const apexY = Math.max(24, root.y - 44);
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

  const visibleParents = useMemo(() => {
    const s = new Set<string>();
    for (const n of layout.nodes) if (n.parentKey) s.add(n.parentKey);
    return s;
  }, [layout.nodes]);

  // ---------- 测量卡片与顶部延伸节点高度 ----------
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

    let lChanged = false;
    const nextL = new Map(leafHeights);
    for (const [qid, el] of leafRefs.current) {
      const h = el.offsetHeight;
      if (h && Math.abs((nextL.get(qid) ?? 0) - h) > 1) {
        nextL.set(qid, h);
        lChanged = true;
      }
    }
    if (lChanged) setLeafHeights(nextL);
  }, [layout.nodes, shownCanopy, walk, selection, heights, leafHeights]);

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
    const k = Math.max(vw < 640 ? 0.6 : 0.76, Math.min(1, vw / width));
    setView({ x: (vw - width * k) / 2, y: 6, k });
  }, [width]);

  useEffect(() => {
    if (!fitted.current && heights.size > 0) {
      fitted.current = true;
      fit();
    }
  }, [fit, heights.size]);

  useEffect(() => {
    fitted.current = false;
    setExpanded(null);
    setSelected(rootId);
  }, [rootId]);

  // ESC 收起展开卡片
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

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
      if ((e.target as HTMLElement).closest("[data-nodrag]")) return;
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
  const moved = useRef(false);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a,button,[data-nodrag]")) return;
    moved.current = false;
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
    if (Math.hypot(cur.x - prev.x, cur.y - prev.y) > 3) moved.current = true;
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
    const wasClick = pointers.current.size === 1 && !moved.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (wasClick && expanded && !(e.target as HTMLElement).closest("[data-expanded-card]")) {
      setExpanded(null);
    }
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

  // 计算方案 A 原位展开卡片在视口内的精确锚定位置（随所点节点原位放大，同时自动防裁切）
  const expandedAnchor = useMemo(() => {
    if (!expanded) return null;
    const vp = viewportRef.current;
    const vw = vp?.clientWidth ?? 900;
    const vh = vp?.clientHeight ?? 560;
    const cardW = Math.min(vw - 32, 460);

    let cx = vw / 2;
    let topPx = 56;
    if (expanded.kind === "node") {
      const n = byKey.get(expanded.key);
      if (n) {
        cx = (n.x + offsetX) * view.k + view.x;
        topPx = n.y * view.k + view.y;
      }
    } else {
      const l = leaves.find((x) => x.qid === expanded.qid);
      if (l) {
        cx = (l.x + offsetX) * view.k + view.x;
        topPx = l.y * view.k + view.y;
      }
    }

    const left = Math.max(16, Math.min(vw - cardW - 16, cx - cardW / 2));
    const maxCardH = Math.max(260, vh - 68);
    // 让卡片顶边贴近原节点位置，同时留出底部空间避免被视口截断
    const topClamped = Math.max(46, Math.min(vh - Math.min(340, maxCardH) - 16, topPx));
    return { left, top: topClamped, width: cardW, maxHeight: vh - topClamped - 16 };
  }, [expanded, byKey, leaves, offsetX, view]);

  const sel = byKey.get(selected) ?? root;
  const rootFadeId = `fm-root-fade-${uid}`;
  const stemFadeId = `fm-stem-fade-${uid}`;
  const horizonFadeId = `fm-horizon-fade-${uid}`;
  const glowId = `fm-mono-glow-${uid}`;

  return (
    <div>
      <div ref={fullscreenRef} className="card relative overflow-hidden !rounded-2xl [&:fullscreen]:!rounded-none">
        <div
          ref={viewportRef}
          className="relative cursor-grab touch-none select-none active:cursor-grabbing"
          style={{ height: "clamp(460px, 70vh, 780px)" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="group"
          aria-label="先决问题根系图：上方是延伸问题，中央是本题，向下交织的细线是先决问题，最深处为根据论"
        >
          <div
            className="absolute left-0 top-0 origin-top-left transition-[opacity,filter] duration-200"
            style={{
              width,
              height,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
              opacity: expanded ? 0.34 : 1,
              filter: expanded ? "blur(0.6px)" : "none",
            }}
          >
            <svg width={width} height={height} className="absolute left-0 top-0 overflow-visible" aria-hidden>
              <defs>
                <linearGradient id={rootFadeId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--root)" stopOpacity={0.62} />
                  <stop offset="68%" stopColor="var(--root)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--root)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id={stemFadeId} x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="var(--root)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="var(--root)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id={horizonFadeId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--root)" stopOpacity={0} />
                  <stop offset="18%" stopColor="var(--root)" stopOpacity={0.14} />
                  <stop offset="50%" stopColor="var(--root)" stopOpacity={0.2} />
                  <stop offset="82%" stopColor="var(--root)" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="var(--root)" stopOpacity={0} />
                </linearGradient>
                <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="2.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <g transform={`translate(${offsetX},0)`}>
                <OrbitEmblem cx={root.x} cy={horizonY} />

                <line
                  x1={Math.max(-offsetX, root.x - 420)}
                  x2={Math.min(width - offsetX, root.x + 420)}
                  y1={horizonY}
                  y2={horizonY}
                  stroke={`url(#${horizonFadeId})`}
                  strokeWidth={0.85}
                />

                {/* 向上纤细中轴与对称细枝 */}
                <g fill="none" stroke="var(--root)" strokeLinecap="round">
                  <line x1={root.x} y1={root.y} x2={root.x} y2={apexY} strokeWidth={1.35} opacity={0.74} />
                  {leaves.length > 0 ? (
                    <>
                      <circle cx={root.x} cy={apexY} r={2.4} fill="var(--surface)" stroke="var(--root)" strokeWidth={1.25} />
                      {leaves.map((l) => {
                        const ty = l.y + l.h;
                        const my = (apexY + ty) / 2;
                        return (
                          <g key={l.qid}>
                            <path
                              d={`M${root.x},${apexY + 6} C${(root.x + l.x) / 2},${apexY + 6} ${l.x},${my + 6} ${l.x},${ty}`}
                              strokeWidth={1.1}
                              opacity={0.54}
                            />
                            <circle cx={l.x} cy={ty} r={2} fill="var(--root)" opacity={0.58} />
                          </g>
                        );
                      })}
                    </>
                  ) : (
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

                {/* 本题底部伴生竖丝 */}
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

                {/* 向下交织的单线先决根系 */}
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

                {/* 最深层叶子节点下方轻盈渐隐的末梢微须 */}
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

            {/* 向上延伸节点：完整显示问题文字，点击原位展开全文 */}
            {leaves.map((l) => {
              const q = ix.question.get(l.qid);
              if (!q) return null;
              return (
                <button
                  key={l.qid}
                  ref={(el) => {
                    if (el) leafRefs.current.set(l.qid, el);
                    else leafRefs.current.delete(l.qid);
                  }}
                  type="button"
                  onClick={() => setExpanded({ kind: "canopy", qid: l.qid, edge: l.edge })}
                  className="group absolute rounded-xl border border-border bg-surface-2/95 px-3 py-2 text-left transition-all hover:border-border-2 hover:bg-surface"
                  style={{
                    left: l.x + offsetX - CANOPY_NODE_W / 2,
                    top: l.y,
                    width: CANOPY_NODE_W,
                    boxShadow: "var(--glass-shadow)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-ink-3">
                    <span className="truncate">{ix.concept.get(q.concept)?.name}</span>
                    <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] text-ink-2 opacity-75 transition-opacity group-hover:opacity-100">
                      展开
                    </span>
                  </div>
                  <div className="mt-1 font-serif text-[12.5px] leading-snug text-ink">{q.text}</div>
                </button>
              );
            })}
            {canopyEdges.length > MAX_LEAVES && (
              <div className="absolute text-xs text-ink-3" style={{ left: root.x + offsetX + 18, top: apexY - 22 }}>
                另有 {canopyEdges.length - MAX_LEAVES} 个延伸问题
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
                onExpand={() => {
                  setSelected(n.key);
                  setExpanded({ kind: "node", key: n.key, qid: n.qid, edge: n.edge });
                }}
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

          {/* 方案 A：原位扩大展开的玻璃全文卡片（1:1 清晰字号，自动防裁切，支持滚动） */}
          {expanded && expandedAnchor && (
            <ExpandedCard
              ix={ix}
              target={expanded}
              anchor={expandedAnchor}
              walk={walk}
              selection={selection}
              onToggle={onToggle}
              onClose={() => setExpanded(null)}
            />
          )}
        </div>

        {/* 右上角控制按钮 */}
        <div className="absolute right-2.5 top-2.5 z-20 flex gap-1" data-nodrag>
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

        {/* 左下角操作提示 */}
        <div className="pointer-events-none absolute bottom-2.5 left-3.5 z-10 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-ink-3">
          <span>点任意卡片原位展开全文</span>
          <span>拖动平移</span>
          <span>按住 Ctrl 或 ⌘ 滚动缩放</span>
        </div>
      </div>

      <Legend />
    </div>
  );
}

/** 方案 A：在节点原位平滑放大展开的全文阅读卡片 */
function ExpandedCard({
  ix,
  target,
  anchor,
  walk,
  selection,
  onToggle,
  onClose,
}: {
  ix: Index;
  target: ExpandedTarget;
  anchor: { left: number; top: number; width: number; maxHeight: number };
  walk: boolean;
  selection: Record<string, string>;
  onToggle: (qid: string, ans: string) => void;
  onClose: () => void;
}) {
  const q = ix.question.get(target.qid);
  if (!q) return null;

  const concept = ix.concept.get(q.concept);
  const chosen = selection[q.id];
  const positions = ix.db.positions.filter((p) => p.question === q.id && p.answer);
  const theories = ix.db.theories.filter((t) => t.question === q.id);

  const roleLabel =
    target.kind === "canopy"
      ? "向上延伸"
      : q.level === "foundation"
        ? "根据论"
        : !target.edge
          ? "本题"
          : "先决问题";

  return (
    <article
      data-nodrag
      data-expanded-card
      role="dialog"
      aria-label={`${q.text} 全文`}
      className="glass-modal absolute z-30 flex flex-col overflow-hidden !rounded-2xl select-text"
      style={{
        left: anchor.left,
        top: anchor.top,
        width: anchor.width,
        maxHeight: anchor.maxHeight,
        animation: "fmCardExpand 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <style>{`
        @keyframes fmCardExpand {
          from { opacity: 0; transform: scale(0.94); }
          to   { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {/* 顶部栏 */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
          <LevelBadge level={q.level} />
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-ink">{roleLabel}</span>
          {concept && (
            <Link href={`/concept/${concept.id}/`} className="hover:text-ink hover:underline">
              {concept.name}
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-ink-3 transition-colors hover:bg-accent-soft hover:text-ink"
          aria-label="收起全文"
        >
          <span>收起</span>
          <IconX size={13} />
        </button>
      </div>

      {/* 可滚动正文区 */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-sm">
        <h3 className="font-serif text-[17px] font-semibold leading-snug text-ink">{q.text}</h3>

        {q.summary && (
          <p className="prose-cn text-[13.5px] leading-relaxed text-ink-2">
            <InlineRich text={q.summary} ix={ix} />
          </p>
        )}

        {/* 先决理由与分岔传导 */}
        {target.edge && (
          <div className="rounded-xl bg-accent-soft px-3.5 py-3 text-xs leading-relaxed text-ink-2 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <KindChip kind={target.edge.kind} />
              <span className="font-medium text-ink">
                {target.kind === "canopy" ? "受本题制约的原因" : "为什么先回答这一问"}
              </span>
            </div>
            <p>
              <InlineRich text={target.edge.why} ix={ix} />
            </p>
            {target.edge.branches.length > 0 && (
              <ul className="space-y-1 border-t border-border/70 pt-2">
                {target.edge.branches.map((b) => {
                  const reqId = target.edge!.requires;
                  const active = walk && selection[reqId] === b.answer;
                  return (
                    <li
                      key={b.answer}
                      className={active ? "rounded-md bg-surface px-2 py-1 font-medium text-ink" : ""}
                    >
                      <span className="font-medium text-ink">取「{answerLabel(ix, reqId, b.answer)}」：</span>
                      <InlineRich text={b.leadsTo} ix={ix} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* 各家立场 / 答案选项 */}
        {q.answers.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-ink-3">
              {walk ? "点击选择立场（同步传导至根系图）" : "主要立场与回答"}
            </div>
            <div className="space-y-1.5">
              {q.answers.map((a) => {
                const picked = walk && chosen === a.id;
                const matchingTheories = [
                  ...theories.filter((t) => t.answer === a.id).map((t) => t.name),
                  ...positions.filter((p) => p.answer === a.id).map((p) => ix.theory.get(p.theory)?.name).filter(Boolean),
                ];
                const uniqueTheories = [...new Set(matchingTheories)].slice(0, 4);

                return (
                  <div
                    key={a.id}
                    onClick={walk ? () => onToggle(q.id, a.id) : undefined}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed transition-colors ${
                      walk ? "cursor-pointer hover:border-border-2" : ""
                    } ${picked ? "border-accent bg-accent-soft" : "border-border bg-surface"}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-ink">{a.label}</span>
                      {uniqueTheories.length > 0 && (
                        <span className="text-[11px] text-ink-3">{uniqueTheories.join(" / ")}</span>
                      )}
                    </div>
                    {a.summary && (
                      <p className="mt-1 text-ink-2">
                        <InlineRich text={a.summary} ix={ix} />
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 底部操作栏 */}
      <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-2.5 text-xs">
        <span className="text-ink-3">点空白处或按 ESC 收回</span>
        <Link href={`/question/${q.id}/`} className="font-medium text-ink hover:underline underline-offset-4">
          进入完整问题页 →
        </Link>
      </div>
    </article>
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
      {tendrils.map((t, i) => (
        <path key={i} d={t.d} fill="none" stroke={`url(#${fadeId})`} strokeWidth={t.width} strokeLinecap="round" />
      ))}

      <path
        d={mainD}
        fill="none"
        stroke="var(--root)"
        strokeWidth={active ? strokeW + 0.35 : strokeW}
        strokeDasharray={KIND_DASH[kind]}
        strokeLinecap="round"
        opacity={child.repeated ? 0.34 : active ? 0.96 : 0.78}
      />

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
  onExpand,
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
  onExpand: () => void;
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
        className="absolute rounded-xl border border-dashed border-border-2 bg-bg/95 px-2.5 py-2 text-xs text-ink-3"
        style={{ left: n.x + offsetX - n.w / 2, top: n.y, width: Math.max(n.w, 160) }}
      >
        <button className="text-left leading-snug hover:text-ink" onClick={onJump} title={`已在别处展开 ${q.text}`}>
          ↗ <span className="text-ink-2">{q.text}</span>
        </button>
      </div>
    );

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
      data-nodrag
      role="button"
      tabIndex={0}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a,button")) onExpand();
      }}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !(e.target as HTMLElement).closest("a,button")) {
          e.preventDefault();
          onExpand();
        }
      }}
      className={`group absolute rounded-xl border py-2.5 pr-3.5 transition-shadow ${foundation ? "pl-4" : "pl-3.5"} ${flashing ? "node-flash" : ""}`}
      style={{
        left: n.x + offsetX - n.w / 2,
        top: n.y,
        width: n.w,
        background: foundation ? "var(--accent-soft)" : "var(--glass-bg-strong)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        borderWidth: isRoot || selected ? 1.5 : 1,
        borderColor: selected ? "var(--accent)" : isRoot || foundation ? "var(--glass-border-hover)" : "var(--glass-border)",
        boxShadow: selected
          ? "0 0 0 2.5px color-mix(in oklab, var(--accent) 18%, transparent), var(--glass-shadow)"
          : "var(--glass-shadow)",
        cursor: "pointer",
      }}
    >
      {foundation && <span aria-hidden className="absolute bottom-2.5 left-1.5 top-2.5 w-[2.5px] rounded-full bg-accent" />}

      <div className="mb-1 flex items-center justify-between gap-1.5 text-[11px] text-ink-3">
        <div className="flex min-w-0 items-center gap-1.5">
          {foundation && (
            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-accent-ink">
              <IconStar size={11} filled />
              根据论
            </span>
          )}
          {isRoot && !foundation && <span className="shrink-0 font-medium text-ink-2">本题</span>}
          <span className="truncate">{ix.concept.get(q.concept)?.name}</span>
        </div>
        <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] text-ink-2 opacity-75 transition-opacity group-hover:opacity-100">
          展开全文
        </span>
      </div>

      <div className={`font-serif leading-snug text-ink ${isRoot ? "text-[15.5px] font-bold" : "text-[14px] font-semibold"}`}>
        {q.text}
      </div>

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
