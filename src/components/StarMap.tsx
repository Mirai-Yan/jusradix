"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type ForceGraphInstance from "force-graph";
import { CONSTELLATION_LABEL, constellationCenters, type StarLink, type StarLinkType, type StarNode } from "@/lib/starmap";
import { AREA_LABEL, AREA_ORDER, type Area } from "@/lib/schema";
import { LINK_DASH, skyCss, STAR_STYLES, type StarStyle } from "@/lib/star-themes";
import { THEME_EVENT, type ResolvedTheme } from "@/lib/theme";
import { LINK_LABEL, LINK_ORDER, stripWiki, type FlyRef, type SL, type SN } from "./starmap-shared";
import { createPainter, drawConstellationName, drawHaze, drawLabels, drawLink, drawStar, hexA, paintSky, setPainterTheme, updateFocus } from "./starfield/paint";
import GlassSelect from "./GlassSelect";
import { IconX } from "./icons";

const preload3D = () => {
  import("./StarMap3D").catch(() => {});
};

const StarCanvas3DLazy = dynamic(() => import("./StarMap3D"), {
  ssr: false,
  loading: () => <div className="grid h-[60vh] place-items-center text-sm text-ink-3">正在加载三维星图</div>,
});

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(mq.matches);
    const on = () => setR(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return r;
}

function useThemeId(): ResolvedTheme {
  const [t, setT] = useState<ResolvedTheme>("light");
  useEffect(() => {
    const read = () => {
      const v = document.documentElement.dataset.theme as ResolvedTheme | undefined;
      setT(v && v in STAR_STYLES ? v : "light");
    };
    read();
    window.addEventListener(THEME_EVENT, read);
    return () => window.removeEventListener(THEME_EVENT, read);
  }, []);
  return t;
}

function DashSample({ type }: { type: StarLinkType }) {
  const d = LINK_DASH[type];
  return (
    <svg aria-hidden width="20" height="6" className="shrink-0 text-ink-3">
      <line x1="1" y1="3" x2="19" y2="3" stroke="currentColor" strokeWidth={type === "prereq" ? 1.5 : 1.1} strokeDasharray={d.length ? d.join(" ") : undefined} strokeLinecap="round" />
    </svg>
  );
}

export default function StarMap({ nodes, links }: { nodes: StarNode[]; links: StarLink[] }) {
  const [tradition, setTradition] = useState<"all" | "civil" | "common">("all");
  const [area, setArea] = useState<Area | "all">("all");
  const types = useMemo(() => LINK_ORDER.filter((t) => links.some((l) => l.type === t)), [links]);
  const [on, setOn] = useState<Set<StarLinkType>>(() => new Set(types));
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"2d" | "3d">("2d");
  const reduced = useReducedMotion();
  const themeId = useThemeId();
  const style = STAR_STYLES[themeId];
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!filterRef.current?.contains(e.target as Node)) setFilterOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [filterOpen]);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const visible = useMemo(() => {
    let ns = nodes.filter((n) => tradition === "all" || n.tradition === tradition || n.tradition === "both");
    let ids = new Set(ns.map((n) => n.id));
    let ls = links.filter((l) => on.has(l.type) && ids.has(l.source) && ids.has(l.target));
    if (area !== "all") {
      const core = new Set(ns.filter((n) => n.area === area).map((n) => n.id));
      ls = ls.filter((l) => core.has(l.source) || core.has(l.target));
      const keep = new Set([...core, ...ls.flatMap((l) => [l.source, l.target])]);
      ns = ns.filter((n) => keep.has(n.id));
      ids = keep;
    }
    return { nodes: ns, links: ls };
  }, [nodes, links, tradition, area, on]);

  const neighbors = useMemo(() => {
    const m = new Map<string, { id: string; type: StarLinkType; dir: "out" | "in" }[]>();
    for (const l of links) {
      m.set(l.source, [...(m.get(l.source) ?? []), { id: l.target, type: l.type, dir: "out" }]);
      m.set(l.target, [...(m.get(l.target) ?? []), { id: l.source, type: l.type, dir: "in" }]);
    }
    return m;
  }, [links]);

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return nodes.filter((n) => n.label.includes(q)).slice(0, 8);
  }, [query, nodes]);

  const flyRef = useRef<(id: string) => void>(() => {});
  const select = (id: string) => {
    setSelected(id);
    flyRef.current(id);
  };

  const sel = selected ? byId.get(selected) : undefined;
  const fullRef = useRef<HTMLDivElement>(null);
  const panel = style.panel;

  return (
    <div>
      {/* 单行极简控制栏 */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <div className="flex gap-1" role="group" aria-label="视图维度">
          <button className="btn !px-2.5 !py-1 !text-xs" aria-pressed={mode === "2d"} onClick={() => setMode("2d")}>
            平面
          </button>
          <button
            className="btn !px-2.5 !py-1 !text-xs"
            aria-pressed={mode === "3d"}
            onPointerEnter={preload3D}
            onFocus={preload3D}
            onClick={() => setMode("3d")}
          >
            三维
          </button>
        </div>

        <div className="flex gap-1" role="group" aria-label="法系">
          {(
            [
              ["all", "全部"],
              ["civil", "大陆法系"],
              ["common", "英美法系"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className="btn !px-2.5 !py-1 !text-xs" aria-pressed={tradition === k} onClick={() => setTradition(k)}>
              {l}
            </button>
          ))}
        </div>

        <GlassSelect
          size="xs"
          ariaLabel="按体系筛选"
          value={area}
          onChange={(v) => setArea(v as Area | "all")}
          options={[
            { value: "all", label: "全部概念", hint: `${nodes.length} 概念` },
            ...AREA_ORDER.filter((a) => nodes.some((n) => n.area === a)).map((a) => ({
              value: a,
              label: AREA_LABEL[a],
              hint: `${nodes.filter((n) => n.area === a).length} 概念`,
            })),
          ]}
        />

        <div ref={filterRef} className="relative">
          <button
            type="button"
            className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs text-ink-2 hover:text-ink"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((o) => !o)}
          >
            连线筛选 {on.size < types.length ? `(${on.size})` : ""}
          </button>
          {filterOpen && (
            <div className="glass-modal absolute left-0 top-full z-30 mt-2 w-48 space-y-1.5 !rounded-xl p-3 text-xs">
              {types.map((t) => (
                <label key={t} className="flex cursor-pointer items-center gap-2 text-ink-2 hover:text-ink">
                  <input
                    type="checkbox"
                    checked={on.has(t)}
                    onChange={(e) =>
                      setOn((s) => {
                        const n = new Set(s);
                        if (e.target.checked) n.add(t);
                        else n.delete(t);
                        return n;
                      })
                    }
                  />
                  <DashSample type={t} />
                  <span>{LINK_LABEL[t]}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="relative ml-auto">
          <div className="glass-search flex w-40 items-center gap-2 rounded-xl px-3 py-1.5 sm:w-52">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
              <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
              <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0]) {
                  select(matches[0].id);
                  setQuery("");
                }
              }}
              placeholder="搜索概念"
              aria-label="搜索概念"
              className="bare-input min-w-0 flex-1 text-xs text-ink placeholder:text-ink-3"
            />
          </div>
          {matches.length > 0 && (
            <ul className="glass-modal absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden !rounded-xl py-1 text-xs">
              {matches.map((m) => (
                <li key={m.id}>
                  <button
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-accent-soft"
                    onClick={() => {
                      select(m.id);
                      setQuery("");
                    }}
                  >
                    <span className="font-serif text-ink">{m.label}</span>
                    <span className="text-ink-3">{AREA_LABEL[m.area]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 主画布 */}
      <div
        ref={fullRef}
        className="relative overflow-hidden rounded-xl border border-border"
        style={{ background: skyCss(style) }}
      >
        {mode === "2d" ? (
          <StarCanvas2D data={visible} selected={selected} onSelect={setSelected} neighbors={neighbors} reduced={reduced} flyRef={flyRef} style={style} themeId={themeId} />
        ) : (
          <StarCanvas3DLazy key={themeId} data={visible} onSelect={setSelected} reduced={reduced} flyRef={flyRef} style={style} />
        )}

        <div
          className="pointer-events-none absolute bottom-3 left-4 flex flex-wrap gap-x-4 text-xs"
          style={{ color: style.darkSky ? "rgb(255 255 255 / 0.45)" : hexA(style.ink, 0.5) }}
        >
          {mode === "2d" ? (
            <>
              <span>滚轮缩放</span>
              <span>拖动平移</span>
              <span>点击节点聚焦</span>
            </>
          ) : (
            <>
              <span>拖动旋转</span>
              <span>滚轮远近</span>
              <span>点击节点聚焦</span>
            </>
          )}
        </div>

        <button
          className="btn absolute right-3 top-3 !px-2.5 !py-0.5 !text-xs"
          onClick={() => {
            const el = fullRef.current;
            if (!el) return;
            if (document.fullscreenElement) document.exitFullscreen();
            else el.requestFullscreen?.();
          }}
        >
          全屏
        </button>

        {sel && (
          <aside
            className="absolute bottom-3 right-3 top-12 z-10 flex w-72 max-w-[calc(100%-1.5rem)] flex-col overflow-y-auto rounded-lg p-4 text-sm"
            style={{
              background: panel.bg,
              color: panel.ink,
              border: `1px solid ${panel.border}`,
              boxShadow: "var(--elev-3)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            }}
            aria-live="polite"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: panel.ink2 }}>
                  <span>{CONSTELLATION_LABEL[sel.area]}</span>
                  {sel.foundation && <span style={{ color: panel.link }}>根据论</span>}
                  {sel.tradition === "common" && <span>英美法系</span>}
                </div>
                <h3 className="mt-1 font-serif text-lg font-semibold leading-snug">{sel.label}</h3>
              </div>
              <button className="rounded-md p-1 opacity-60 hover:opacity-100" onClick={() => setSelected(null)} aria-label="关闭">
                <IconX size={15} />
              </button>
            </div>
            <div className="mt-1.5 flex gap-4 font-mono text-xs tabular-nums" style={{ color: panel.ink2 }}>
              <span>影响 {sel.dependents} 个问题</span>
              <span>下辖 {sel.lower} 个概念</span>
            </div>
            {sel.summary && <p className="mt-2.5 text-xs leading-relaxed" style={{ color: panel.ink2 }}>{stripWiki(sel.summary)}</p>}
            <Link href={`/concept/${sel.id}/`} className="mt-3 text-xs font-medium underline underline-offset-4" style={{ color: panel.link }}>
              打开这个专题 →
            </Link>
            {(neighbors.get(sel.id) ?? []).length > 0 && (
              <div className="mt-4 border-t pt-3 text-xs" style={{ borderColor: panel.border }}>
                <div className="mb-2" style={{ color: panel.ink2 }}>
                  相连概念
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(neighbors.get(sel.id) ?? []).map((nb, i) => (
                    <button
                      key={`${nb.id}-${nb.type}-${i}`}
                      className="rounded border px-2 py-0.5 text-left transition-opacity hover:opacity-75"
                      style={{ borderColor: panel.border, color: panel.ink }}
                      onClick={() => select(nb.id)}
                      title={`${LINK_LABEL[nb.type]}${nb.dir === "in" ? " 上游" : " 下游"}`}
                    >
                      {byId.get(nb.id)?.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* 一行安静图例 */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>圆越大越上位</span>
          <span>双环代表根据论</span>
          <span>虚环代表英美法系</span>
        </div>
        <span>悬停节点亮起上下游连线</span>
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-ink-3 hover:text-ink">以列表查看 {visible.links.length} 条关系</summary>
        <ul className="mt-2 space-y-1 text-xs">
          {visible.links.map((l, i) => (
            <li key={i} className="text-ink-2">
              <span>{byId.get(l.source)?.label}</span>
              <span className="mx-2 text-ink-3">{LINK_LABEL[l.type]}</span>
              <span>{byId.get(l.target)?.label}</span>
              {l.description && <span className="ml-2 text-ink-3">{stripWiki(l.description)}</span>}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  2D 星图                                                            */
/* ------------------------------------------------------------------ */

function StarCanvas2D({
  data,
  selected,
  onSelect,
  neighbors,
  reduced,
  flyRef,
  style,
  themeId,
}: {
  data: { nodes: StarNode[]; links: StarLink[] };
  selected: string | null;
  onSelect: (id: string | null) => void;
  neighbors: Map<string, { id: string }[]>;
  reduced: boolean;
  flyRef: FlyRef;
  style: StarStyle;
  themeId: ResolvedTheme;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef<ForceGraphInstance<SN, SL> | null>(null);
  const objs = useRef(new Map<string, SN>());
  const hoverRef = useRef<string | null>(null);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const neighborsRef = useRef(neighbors);
  neighborsRef.current = neighbors;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const styleRef = useRef(style);
  styleRef.current = style;
  const painterRef = useRef(createPainter(themeId));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;
    let ro: ResizeObserver | null = null;
    (async () => {
      const { default: ForceGraph } = await import("force-graph");
      const { forceCollide, forceX, forceY } = await import("d3-force");
      if (disposed || !hostRef.current) return;
      const host = hostRef.current;
      const centers = constellationCenters([...AREA_ORDER]);
      const painter = painterRef.current;
      let last = performance.now();
      let frameFocus: string | null = null;
      let frameNear: Set<string> | null = null;
      let cachedFocusKey: string | null = null;
      let cachedNearSet: Set<string> | null = null;
      const constellationBuckets = new Map<Area, SN[]>();
      const focusOf = () => hoverRef.current ?? selectedRef.current;
      const nearOf = (focus: string | null) => {
        if (!focus) return null;
        if (focus === cachedFocusKey) return cachedNearSet;
        cachedFocusKey = focus;
        cachedNearSet = new Set((neighborsRef.current.get(focus) ?? []).map((n) => n.id));
        return cachedNearSet;
      };

      const fg = new ForceGraph<SN, SL>(host)
        .backgroundColor("rgba(0,0,0,0)")
        .width(host.clientWidth)
        .height(host.clientHeight)
        .nodeId("id")
        .nodeLabel(() => "")
        .nodeCanvasObject((n, ctx, scale) => {
          drawStar(ctx, n, styleRef.current, painter, reducedRef.current ? 0 : performance.now(), scale, frameFocus === n.id, reducedRef.current, !!(frameFocus && frameNear?.has(n.id) && frameFocus !== n.id));
        })
        .nodePointerAreaPaint((n, color, ctx) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(n.x ?? 0, n.y ?? 0, Math.max(n.r, 5) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        })
        .linkCanvasObjectMode(() => "replace")
        .linkCanvasObject((l, ctx, scale) => drawLink(ctx, l, styleRef.current, painter, performance.now(), scale, reducedRef.current))
        .autoPauseRedraw(false)
        .onNodeHover((n) => {
          hoverRef.current = n?.id ?? null;
          host.style.cursor = n ? "pointer" : "grab";
        })
        .onNodeClick((n) => {
          onSelectRef.current(n.id);
          fly(n.id);
        })
        .onBackgroundClick(() => onSelectRef.current(null))
        .onZoom(({ x, y }) => {
          if (bgRef.current) bgRef.current.style.transform = `translate(${(x * 0.05) % 160}px, ${(y * 0.05) % 160}px)`;
        })
        .onRenderFramePre((ctx, scale) => {
          const now = performance.now();
          const dt = Math.min(64, now - last);
          last = now;
          const { nodes, links } = fg.graphData();
          frameFocus = focusOf();
          frameNear = nearOf(frameFocus);
          updateFocus(painter, nodes, links, frameFocus, frameNear, dt, reducedRef.current);
          drawHaze();
          drawConstellations(ctx, scale, nodes, styleRef.current, constellationBuckets);
        })
        .onRenderFramePost((ctx, scale) => {
          drawLabels(ctx, fg.graphData().nodes, styleRef.current, painter, scale, frameFocus, frameNear);
        })
        .d3VelocityDecay(0.32)
        .cooldownTicks(260)
        .minZoom(0.25)
        .maxZoom(8);

      fg.d3Force("charge")?.strength((n: SN) => -60 - n.r * 14);
      const link = fg.d3Force("link") as unknown as { distance: (f: (l: SL) => number) => unknown; strength: (f: (l: SL) => number) => unknown } | undefined;
      link?.distance((l) => (l.type === "prereq" ? 90 : 70));
      link?.strength((l) => (l.type === "prereq" ? 0.03 : 0.08));
      fg.d3Force("x", forceX<SN>((n) => centers.get(n.area)?.x ?? 0).strength(0.07) as never);
      fg.d3Force("y", forceY<SN>((n) => centers.get(n.area)?.y ?? 0).strength(0.07) as never);
      fg.d3Force("collide", forceCollide<SN>((n) => n.r * 2.4 + 10) as never);

      let first = true;
      fg.onEngineStop(() => {
        if (first) {
          first = false;
          fg.zoomToFit(700, 50);
        }
      });

      const fly = (id: string) => {
        const n = objs.current.get(id);
        if (!n || n.x == null || n.y == null) return;
        fg.centerAt(n.x, n.y, 700);
        fg.zoom(Math.max(2.2, fg.zoom()), 700);
      };
      flyRef.current = fly;
      fgRef.current = fg;
      ro = new ResizeObserver(() => {
        fg.width(host.clientWidth).height(host.clientHeight);
        if (bgRef.current) paintSky(bgRef.current, styleRef.current, painterRef.current.theme);
      });
      ro.observe(host);
      if (bgRef.current) paintSky(bgRef.current, styleRef.current, themeId);
      setReady(true);
    })();
    return () => {
      disposed = true;
      ro?.disconnect();
      fgRef.current?._destructor();
      fgRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setPainterTheme(painterRef.current, themeId);
    if (bgRef.current) paintSky(bgRef.current, style, themeId);
  }, [themeId, style]);

  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    const nodes = data.nodes.map((n) => {
      const o = objs.current.get(n.id);
      if (o) return Object.assign(o, n);
      const fresh = { ...n } as SN;
      objs.current.set(n.id, fresh);
      return fresh;
    });
    fg.graphData({ nodes, links: data.links.map((l) => ({ ...l })) as SL[] });
  }, [data, ready]);

  useEffect(() => {
    fgRef.current?.autoPauseRedraw(reduced);
  }, [reduced]);

  return (
    <div className="relative" style={{ height: "clamp(480px, 72vh, 820px)" }}>
      <canvas ref={bgRef} className="pointer-events-none absolute -inset-[160px] h-[calc(100%+320px)] w-[calc(100%+320px)]" aria-hidden />
      <div ref={hostRef} className="absolute inset-0" role="img" aria-label="刑法概念关系图" />
    </div>
  );
}

function drawConstellations(ctx: CanvasRenderingContext2D, scale: number, nodes: SN[], style: StarStyle, groups: Map<Area, SN[]>) {
  groups.clear();
  for (const n of nodes) {
    if (n.x == null) continue;
    let bucket = groups.get(n.area);
    if (!bucket) {
      bucket = [];
      groups.set(n.area, bucket);
    }
    bucket.push(n);
  }
  for (const [area, ns] of groups) {
    if (ns.length < 2) continue;
    let sx = 0;
    let top = Infinity;
    for (const n of ns) {
      sx += n.x!;
      const yTop = n.y! - n.r * 2.5;
      if (yTop < top) top = yTop;
    }
    drawConstellationName(ctx, CONSTELLATION_LABEL[area], sx / ns.length, top - 8 / scale, scale, style);
  }
}
