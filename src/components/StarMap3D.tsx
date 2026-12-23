"use client";

import { useEffect, useRef } from "react";
import type { ConfigOptions, ForceGraph3DInstance, LinkObject, NodeObject } from "3d-force-graph";
import { AREA_ORDER } from "@/lib/schema";
import { constellationCenters, type StarLink, type StarNode } from "@/lib/starmap";
import type { StarStyle } from "@/lib/star-themes";
import { createPainter, hexA, spriteCanvas } from "./starfield/paint";
import type { FlyRef } from "./starmap-shared";

type SN = StarNode & NodeObject;
type SL = Omit<StarLink, "source" | "target"> & LinkObject<SN> & { source: string | SN; target: string | SN };
type FG3D = new (el: HTMLElement, cfg?: ConfigOptions) => ForceGraph3DInstance<SN, SL>;

/**
 * 仿 2D 平面星图的高清宋衬线文字贴图：
 * - 4× 超采样离屏绘制，字形清雅锐利，告别低清无衬线体；
 * - 深色天空略压低亮度并关闭 toneMapped，防止 UnrealBloomPass 把汉字糊成光团；
 * - 浅色天空沿用 2D 的极轻宣纸描边，悬空漂浮不带厚重黑底框。
 */
function makeSerifLabelSprite(
  THREE: typeof import("three"),
  text: string,
  style: StarStyle,
  emphasized: boolean,
  anisotropy: number,
) {
  const fontSize = emphasized ? 52 : 44;
  const weight = emphasized ? 600 : 400;
  const font = `${weight} ${fontSize}px "Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", serif`;
  const padX = 28;
  const padY = 20;

  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = font;
  const textW = Math.ceil(probe.measureText(text).width);

  const c = document.createElement("canvas");
  c.width = Math.max(2, textW + padX * 2);
  c.height = Math.max(2, Math.ceil(fontSize * 1.35) + padY * 2);
  const ctx = c.getContext("2d")!;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const cx = c.width / 2;
  const cy = c.height / 2;

  if (style.darkSky) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    // 略低于 Bloom 阈值（0.3），既清晰可辨又不会泛起糊光
    ctx.fillStyle = emphasized ? "rgba(220, 222, 228, 0.92)" : "rgba(196, 200, 210, 0.84)";
    ctx.fillText(text, cx, cy);
  } else {
    ctx.strokeStyle = hexA(style.halo, 0.92);
    ctx.lineWidth = 10;
    ctx.lineJoin = "round";
    ctx.strokeText(text, cx, cy);
    ctx.fillStyle = style.label;
    ctx.fillText(text, cx, cy);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  const worldH = emphasized ? 11.5 : 8.5;
  sprite.scale.set((c.width / c.height) * worldH, worldH, 1);
  return { sprite, tex, mat };
}

/**
 * 沉浸模式：3D 星系。只在用户切换过来时才加载（three.js 体积较大）。
 * 星球直接复用 2D 的材质贴图；字体改用 4× 高清宋衬线贴图与平面星图保持统一气质。
 */
export default function StarMap3D({
  data,
  onSelect,
  reduced,
  flyRef,
  style,
}: {
  data: { nodes: StarNode[]; links: StarLink[] };
  onSelect: (id: string | null) => void;
  reduced: boolean;
  flyRef: FlyRef;
  style: StarStyle;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<ForceGraph3DInstance<SN, SL> | null>(null);
  const objs = useRef(new Map<string, SN>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    let disposed = false;
    let ro: ResizeObserver | null = null;
    const disposables: { dispose: () => void }[] = [];

    (async () => {
      const [{ default: ForceGraph3D }, THREE, { UnrealBloomPass }, { forceX, forceY }] = await Promise.all([
        import("3d-force-graph"),
        import("three"),
        import("three/examples/jsm/postprocessing/UnrealBloomPass.js"),
        import("d3-force"),
      ]);
      const host = hostRef.current;
      if (disposed || !host) return;

      const painter = createPainter("3d");
      const textures = new Map<string, InstanceType<typeof THREE.CanvasTexture>>();
      const textureOf = (n: SN) => {
        const sp = spriteCanvas(painter, style, n, 4);
        const key = `${n.group}:${sp.half}`;
        let tex = textures.get(key);
        if (!tex) {
          tex = new THREE.CanvasTexture(sp.c);
          tex.colorSpace = THREE.SRGBColorSpace;
          textures.set(key, tex);
          disposables.push(tex);
        }
        return { tex, size: sp.half * 2 };
      };

      const labelBg = style.panel.bg;
      const labelBorder = style.panel.border;

      const fg = new (ForceGraph3D as unknown as FG3D)(host, { controlType: "orbit" })
        .width(host.clientWidth)
        .height(host.clientHeight)
        .backgroundColor(style.darkSky ? style.sky[2] : style.sky[1])
        .showNavInfo(false)
        .nodeId("id")
        .nodeLabel(
          (n) =>
            `<div style="font:500 13px 'Songti SC','Noto Serif SC',serif;padding:5px 10px;background:${labelBg};border:1px solid ${labelBorder};backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:10px;color:${style.label};letter-spacing:0.02em;">${n.label}</div>`,
        )
        .nodeThreeObject((n) => {
          const group = new THREE.Group();
          const { tex, size } = textureOf(n);
          const starMat = new THREE.SpriteMaterial({
            map: tex,
            transparent: true,
            blending: style.darkSky ? THREE.AdditiveBlending : THREE.NormalBlending,
            depthWrite: false,
          });
          disposables.push(starMat);
          const star = new THREE.Sprite(starMat);
          star.scale.set(size, size, 1);
          group.add(star);

          if (n.r > 4.5 || n.foundation) {
            const anisotropy = Math.min(8, fg.renderer().capabilities.getMaxAnisotropy?.() ?? 4);
            const emphasized = n.foundation || n.r >= 9;
            const { sprite, tex: lTex, mat: lMat } = makeSerifLabelSprite(THREE, n.label, style, emphasized, anisotropy);
            disposables.push(lTex, lMat);
            sprite.position.y = -(n.r * 1.45 + (emphasized ? 8.5 : 6.5));
            group.add(sprite);
          }
          return group;
        })
        .linkColor((l) => style.groups[(typeof l.source === "object" ? l.source : objs.current.get(String(l.source)))?.group ?? "theory"])
        .linkOpacity(Math.min(0.45, style.linkAlpha * 1.5))
        .linkWidth(0)
        .linkDirectionalParticles((l) => (reducedRef.current ? 0 : l.type === "prereq" ? Math.min(1 + Math.floor(l.weight / 2), 3) : 1))
        .linkDirectionalParticleSpeed(0.0045)
        .linkDirectionalParticleWidth((l) => (l.type === "prereq" ? 1.8 : 1.3))
        .linkDirectionalParticleColor(() => style.comet[0])
        .onNodeClick((n) => {
          onSelectRef.current(String(n.id));
          fly(String(n.id));
        })
        .onBackgroundClick(() => onSelectRef.current(null));

      const centers = constellationCenters([...AREA_ORDER], 260);
      fg.d3Force("x", forceX<SN>((n) => centers.get(n.area)?.x ?? 0).strength(0.05) as never);
      fg.d3Force("y", forceY<SN>((n) => centers.get(n.area)?.y ?? 0).strength(0.05) as never);
      (fg.d3Force("charge") as unknown as { strength: (v: number) => void } | undefined)?.strength(-70);

      // 克制辉光：提高阈值（0.62）让星球保持柔光、宋衬线文字保持锐利不糊
      if (style.bloom > 0) {
        fg.postProcessingComposer().addPass(
          new UnrealBloomPass(new THREE.Vector2(host.clientWidth, host.clientHeight), style.bloom * 0.72, 0.35, 0.62),
        );
      }

      // 远处的微尘星空
      const N = 2000;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const r = 1800 + Math.random() * 2200;
        const t = Math.random() * Math.PI * 2;
        const p = Math.acos(2 * Math.random() - 1);
        pos.set([r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)], i * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const ptsMat = new THREE.PointsMaterial({
        color: style.darkSky ? 0xdfe8ff : new THREE.Color(style.constel).getHex(),
        size: 2.8,
        sizeAttenuation: true,
        transparent: true,
        opacity: style.darkSky ? 0.68 : 0.25,
      });
      disposables.push(geo, ptsMat);
      fg.scene().add(new THREE.Points(geo, ptsMat));

      // 布局稳定后把整个星系拉到视野里
      let first = true;
      fg.cooldownTicks(220).onEngineStop(() => {
        if (first) {
          first = false;
          fg.zoomToFit(900, 30);
        }
      });

      const controls = fg.controls() as { autoRotate: boolean; autoRotateSpeed: number };
      controls.autoRotate = !reducedRef.current;
      controls.autoRotateSpeed = 0.32;

      const fly = (id: string) => {
        const n = objs.current.get(id);
        if (!n || n.x == null || n.y == null || n.z == null) return;
        const dist = 90 + n.r * 6;
        const ratio = 1 + dist / (Math.hypot(n.x, n.y, n.z) || 1);
        fg.cameraPosition({ x: n.x * ratio, y: n.y * ratio, z: n.z * ratio }, { x: n.x, y: n.y, z: n.z }, 1200);
      };
      flyRef.current = fly;
      fgRef.current = fg;
      setData(dataRef.current);

      ro = new ResizeObserver(() => fg.width(host.clientWidth).height(host.clientHeight));
      ro.observe(host);
    })();

    return () => {
      disposed = true;
      ro?.disconnect();
      for (const d of disposables) d.dispose();
      fgRef.current?._destructor();
      fgRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setData(d: { nodes: StarNode[]; links: StarLink[] }) {
    const fg = fgRef.current;
    if (!fg) return;
    const nodes = d.nodes.map((n) => {
      const o = objs.current.get(n.id);
      if (o) return Object.assign(o, n);
      const fresh = { ...n } as SN;
      objs.current.set(n.id, fresh);
      return fresh;
    });
    fg.graphData({ nodes, links: d.links.map((l) => ({ ...l })) as SL[] });
  }

  useEffect(() => {
    setData(data);
  }, [data]);

  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    (fg.controls() as { autoRotate: boolean }).autoRotate = !reduced;
    fg.linkDirectionalParticles(fg.linkDirectionalParticles());
  }, [reduced]);

  return <div ref={hostRef} style={{ height: "clamp(480px, 74vh, 860px)" }} role="img" aria-label="三维概念星系 拖动旋转 点星飞近" />;
}
