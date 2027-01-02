"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { SystemEra, TreeTier } from "@/lib/crime-system-tree";

export type SystemScholarMeta = {
  id: string;
  name: string;
};

export type SystemConceptMeta = {
  id: string;
  name: string;
  foundation: boolean;
  questionCount: number;
  questions: { id: string; text: string }[];
};

const QUICK_LOCATORS: { label: string; conceptId?: string; query?: string }[] = [
  { label: "被害人承诺与合意", query: "被害人承诺" },
  { label: "客观归责", conceptId: "causation" },
  { label: "故意与认识错误", conceptId: "intent" },
  { label: "偶然防卫", conceptId: "accidental-defense" },
  { label: "假想防卫定位", conceptId: "putative-justification-system" },
  { label: "期待可能性", conceptId: "expectability" },
  { label: "行为支配与共犯", conceptId: "perpetration" },
  { label: "中止犯", conceptId: "withdrawal" },
];

export default function CrimeSystemTreeClient({
  eras,
  tree,
  scholars,
  concepts,
}: {
  eras: SystemEra[];
  tree: TreeTier[];
  scholars: Record<string, SystemScholarMeta>;
  concepts: Record<string, SystemConceptMeta>;
}) {
  const [eraId, setEraId] = useState<string>("roxin");
  const [compareAll, setCompareAll] = useState(false);

  const [query, setQuery] = useState("");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [expandedTiers, setExpandedTiers] = useState<Set<string>>(
    () => new Set(tree.map((t) => t.id)),
  );
  const [openQuestions, setOpenQuestions] = useState<Set<string>>(() => new Set());

  // 支持从任意专题页点击「阶层定位」带 ?focus=<conceptId> 跳转并自动滚到对应节点
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const focus = sp.get("focus");
      if (focus && concepts[focus]) {
        setFocusedId(focus);
        const ownerTier = tree.find((t) =>
          t.branches.some((b) => b.items.some((it) => it.conceptId === focus)),
        );
        if (ownerTier) {
          setExpandedTiers((prev) => new Set([...prev, ownerTier.id]));
        }
        window.setTimeout(() => {
          const el = document.getElementById(`tree-node-${focus}`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 120);
      }
    } catch {
      /* ignore */
    }
  }, [concepts, tree]);

  const activeEra = useMemo(
    () => eras.find((e) => e.id === eraId) ?? eras[0],
    [eras, eraId],
  );

  const focusInfo = useMemo(() => {
    if (!focusedId) return null;
    for (const tier of tree) {
      for (const branch of tier.branches) {
        const item = branch.items.find((it) => it.conceptId === focusedId);
        if (item) {
          return {
            tier,
            branch,
            item,
            meta: concepts[focusedId],
          };
        }
      }
    }
    return null;
  }, [focusedId, tree, concepts]);

  const normQuery = query.trim().toLowerCase();

  const filteredTree = useMemo(() => {
    if (!normQuery) return tree;
    return tree
      .map((tier) => {
        const tierHit =
          tier.title.toLowerCase().includes(normQuery) ||
          (tier.original?.toLowerCase().includes(normQuery) ?? false);
        const branches = tier.branches
          .map((branch) => {
            const branchHit =
              tierHit ||
              branch.title.toLowerCase().includes(normQuery) ||
              (branch.original?.toLowerCase().includes(normQuery) ?? false) ||
              branch.summary.toLowerCase().includes(normQuery) ||
              (branch.crossTierTip?.toLowerCase().includes(normQuery) ?? false);
            const items = branchHit
              ? branch.items
              : branch.items.filter((it) => {
                  const meta = concepts[it.conceptId];
                  return (
                    (meta?.name.toLowerCase().includes(normQuery) ?? false) ||
                    it.placementNote.toLowerCase().includes(normQuery) ||
                    (it.disputeNote?.toLowerCase().includes(normQuery) ?? false) ||
                    (it.keywords?.some((k) => k.toLowerCase().includes(normQuery)) ?? false) ||
                    (meta?.questions.some((q) => q.text.toLowerCase().includes(normQuery)) ?? false)
                  );
                });
            return { ...branch, items };
          })
          .filter((b) => b.items.length > 0);
        return { ...tier, branches };
      })
      .filter((t) => t.branches.length > 0);
  }, [tree, normQuery, concepts]);

  const totalCount = useMemo(
    () => tree.reduce((sum, t) => sum + t.branches.reduce((s, b) => s + b.items.length, 0), 0),
    [tree],
  );
  const visibleCount = useMemo(
    () =>
      filteredTree.reduce(
        (sum, t) => sum + t.branches.reduce((s, b) => s + b.items.length, 0),
        0,
      ),
    [filteredTree],
  );

  const toggleTier = (id: string) => {
    setExpandedTiers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleQuestions = (conceptId: string) => {
    setOpenQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(conceptId)) next.delete(conceptId);
      else next.add(conceptId);
      return next;
    });
  };

  const jumpToConcept = (conceptId: string) => {
    setQuery("");
    setFocusedId(conceptId);
    const ownerTier = tree.find((t) =>
      t.branches.some((b) => b.items.some((it) => it.conceptId === conceptId)),
    );
    if (ownerTier) {
      setExpandedTiers((prev) => new Set([...prev, ownerTier.id]));
    }
    window.setTimeout(() => {
      const el = document.getElementById(`tree-node-${conceptId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  return (
    <div className="space-y-12">
      {/* ==================== 第一部分：犯罪论阶层体系的百年流变 ==================== */}
      <section aria-labelledby="evolution-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="evolution-heading" className="font-serif text-xl font-normal text-ink sm:text-2xl">
              一、犯罪论阶层体系的百年流变
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              看清「故意、过失、主观违法要素、客观归责与预防必要性」如何在百余年间逐步确立各自在三阶层中的位置。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCompareAll((v) => !v)}
            className="glass-pill rounded-full px-3.5 py-1.5 text-xs text-ink-2 transition-colors hover:text-ink"
          >
            {compareAll ? "切回单代精读" : "展开六代全表对比"}
          </button>
        </div>

        {/* 时代流变横向切换条（自动换行避免宽屏右侧截断） */}
        <div
          className="flex flex-wrap items-center gap-2 pb-1"
          role="tablist"
          aria-label="犯罪论体系演进阶段"
        >
          {eras.map((era) => {
            const active = !compareAll && era.id === activeEra.id;
            return (
              <button
                key={era.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCompareAll(false);
                  setEraId(era.id);
                }}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                  active
                    ? "bg-accent font-medium text-[var(--primary-ink)]"
                    : "glass-pill text-ink-2 hover:text-ink"
                }`}
              >
                <span className="mr-1.5 font-mono opacity-75">{era.order}</span>
                <span>{era.name}</span>
                {era.isMainstream && (
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? "bg-surface/20 text-[var(--primary-ink)]" : "bg-accent-soft text-ink"
                    }`}
                  >
                    当前通说
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {compareAll ? (
          /* 六代全表横向对照 */
          <div className="glass-card overflow-x-auto rounded-2xl p-4 sm:p-5">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs leading-relaxed">
              <thead>
                <tr className="border-b border-border text-ink-3">
                  <th className="py-2.5 pr-4 font-medium">体系阶段</th>
                  <th className="py-2.5 pr-4 font-medium">第一阶层（构成要件）</th>
                  <th className="py-2.5 pr-4 font-medium">第二阶层（违法性）</th>
                  <th className="py-2.5 font-medium">第三阶层（责任与答责性）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {eras.map((era) => (
                  <tr
                    key={era.id}
                    className={era.isMainstream ? "bg-accent-soft/50" : undefined}
                  >
                    <td className="w-44 py-3 pr-4 align-top">
                      <div className="font-serif text-sm font-medium text-ink">
                        {era.order} {era.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-ink-3">{era.period}</div>
                      {era.isMainstream && (
                        <span className="mt-1 inline-block rounded-full bg-accent px-2 py-0.5 text-[10px] text-[var(--primary-ink)]">
                          当前通说
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 align-top text-ink-2">{era.tiers.tatbestand}</td>
                    <td className="py-3 pr-4 align-top text-ink-2">{era.tiers.unrecht}</td>
                    <td className="py-3 align-top text-ink-2">{era.tiers.schuld}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* 单代结构精读卡 */
          <article className="glass-card space-y-5 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-ink-3">阶段 {activeEra.order}</span>
                  <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                  <span className="font-mono text-xs text-ink-3">{activeEra.period}</span>
                  {activeEra.isMainstream && (
                    <>
                      <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-medium text-[var(--primary-ink)]">
                        现今德日与我国阶层论通说
                      </span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 font-serif text-2xl font-normal text-ink">
                  {activeEra.name}
                  {activeEra.original && (
                    <span className="ml-2.5 text-sm font-normal text-ink-3">{activeEra.original}</span>
                  )}
                </h3>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">{activeEra.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-ink-3">代表学者：</span>
                {activeEra.scholars.map((sid) => (
                  <Link
                    key={sid}
                    href={`/scholar/${sid}/`}
                    className="glass-pill rounded-full px-2.5 py-0.5 text-ink hover:border-ink/40"
                  >
                    {scholars[sid]?.name ?? sid}
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-surface-2/60 px-4 py-2.5 text-xs text-ink-2">
              <span className="font-medium text-ink">哲学与方法论基石：</span>
              {activeEra.philosophy}
            </div>

            {/* 三阶层结构对照卡片 */}
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface/80 p-4">
                <div className="flex items-center justify-between text-xs text-ink-3">
                  <span className="font-mono">阶层 Ⅰ</span>
                  <span>{activeEra.id === "four-elements" ? "四要件并列" : "构成要件该当性"}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{activeEra.tiers.tatbestand}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface/80 p-4">
                <div className="flex items-center justify-between text-xs text-ink-3">
                  <span className="font-mono">阶层 Ⅱ</span>
                  <span>{activeEra.id === "four-elements" ? "正当行为（外置）" : "违法性"}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{activeEra.tiers.unrecht}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface/80 p-4">
                <div className="flex items-center justify-between text-xs text-ink-3">
                  <span className="font-mono">阶层 Ⅲ</span>
                  <span>{activeEra.id === "roxin" ? "答责性（罪责 + 预防）" : "责任（有责性）"}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{activeEra.tiers.schuld}</p>
              </div>
            </div>

            {/* 核心演进与局限 */}
            <div className="grid gap-3 border-t border-border/70 pt-4 text-xs leading-relaxed md:grid-cols-2">
              <div>
                <span className="font-medium text-ink">本阶段突破：</span>
                <span className="text-ink-2">{activeEra.breakthrough}</span>
              </div>
              <div>
                <span className="font-medium text-ink">局限与演进动因：</span>
                <span className="text-ink-2">{activeEra.limitation}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
              <span className="text-ink-3">要素落位要点：</span>
              {activeEra.keyShifts.map((s) => (
                <span key={s} className="chip">
                  {s}
                </span>
              ))}
            </div>
          </article>
        )}
      </section>

      {/* ==================== 第二部分：罗克辛目的理性阶层体系全站知识树 ==================== */}
      <section aria-labelledby="roxin-tree-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="roxin-tree-heading" className="font-serif text-xl font-normal text-ink sm:text-2xl">
              二、罗克辛目的理性阶层体系全站知识树
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-ink-2">
              以现今通说（Claus Roxin 目的理性体系）为骨架，将全站 {totalCount} 个刑法专题精确落位到对应阶层，并在存在跨阶层学说分歧处（如被害人承诺、故意、假想防卫）直接标出各派归位。
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setExpandedTiers(new Set(tree.map((t) => t.id)))}
              className="glass-pill rounded-full px-3 py-1 text-ink-2 hover:text-ink"
            >
              展开全部
            </button>
            <button
              type="button"
              onClick={() => setExpandedTiers(new Set())}
              className="glass-pill rounded-full px-3 py-1 text-ink-2 hover:text-ink"
            >
              收起总览
            </button>
          </div>
        </div>

        {/* 快速定位搜索栏 + 高频定位胶囊 */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-search flex w-full max-w-lg items-center gap-2.5 rounded-2xl px-3.5 py-2">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
                <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
                <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim()) {
                    setFocusedId(null);
                    setExpandedTiers(new Set(tree.map((t) => t.id)));
                  }
                }}
                placeholder="搜任意理论或议题立即定位，如 被害人承诺、假想防卫、客观归责、期待可能性"
                aria-label="在阶层知识树中定位理论"
                className="bare-input min-w-0 flex-1 text-sm text-ink placeholder:text-ink-3"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded px-1.5 py-0.5 text-xs text-ink-3 hover:bg-accent-soft hover:text-ink"
                >
                  清空
                </button>
              )}
            </div>
            <span className="font-mono text-xs tabular-nums text-ink-3">
              {visibleCount} / {totalCount} 专题
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-ink-3">快速定位：</span>
            {QUICK_LOCATORS.map((ql) => (
              <button
                key={ql.label}
                type="button"
                onClick={() => {
                  if (ql.conceptId) {
                    jumpToConcept(ql.conceptId);
                  } else if (ql.query) {
                    setFocusedId(null);
                    setQuery(ql.query);
                    setExpandedTiers(new Set(tree.map((t) => t.id)));
                  }
                }}
                className="glass-pill rounded-full px-2.5 py-1 text-ink-2 transition-colors hover:text-ink"
              >
                {ql.label}
              </button>
            ))}
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs" aria-label="按阶层直达">
            <span className="shrink-0 text-ink-3">直达阶层：</span>
            {tree.map((tier) => (
              <button
                key={`jump-${tier.id}`}
                type="button"
                onClick={() => {
                  setExpandedTiers((prev) => new Set([...prev, tier.id]));
                  window.setTimeout(() => {
                    const el = document.getElementById(tier.id);
                    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 40);
                }}
                className="glass-pill inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-ink-2 transition-colors hover:text-ink"
              >
                <span className="font-serif text-ink">{tier.numeral}</span>
                <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2" />
                <span>{tier.title.replace(/^第.+?阶层：/, "").replace(/（.+?）$/, "")}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 若有 ?focus= 或点选快速定位，顶部显示精确阶层路径条 */}
        {focusInfo && (
          <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border-ink/30 px-4 py-3 text-xs">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-y-1 text-ink-3">
                <span>当前定位</span>
                <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                <span className="font-medium text-ink">
                  {focusInfo.tier.numeral} {focusInfo.tier.title}
                </span>
                <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                <span className="text-ink">
                  {focusInfo.branch.code} {focusInfo.branch.title}
                </span>
                <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                <span className="font-serif text-sm font-medium text-ink">{focusInfo.meta?.name}</span>
              </div>
              {focusInfo.item.disputeNote && (
                <div className="text-ink-2">跨阶层分歧：{focusInfo.item.disputeNote}</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/concept/${focusInfo.item.conceptId}/`}
                className="btn btn-primary !rounded-full !px-3.5 !py-1 !text-xs"
              >
                进入该专题 →
              </Link>
              <button
                type="button"
                onClick={() => setFocusedId(null)}
                className="glass-pill rounded-full px-2.5 py-1 text-ink-3 hover:text-ink"
              >
                取消高亮
              </button>
            </div>
          </div>
        )}

        {/* 树状阶层主干 */}
        {filteredTree.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-ink-3">
            没有匹配「{query}」的阶层节点，换个关键词试试（例如「承诺」「防卫」「故意」「共犯」）。
          </div>
        ) : (
          <div className="space-y-5">
            {filteredTree.map((tier) => {
              const isOpen = normQuery.length > 0 || expandedTiers.has(tier.id);
              const tierCount = tier.branches.reduce((s, b) => s + b.items.length, 0);
              return (
                <section
                  key={tier.id}
                  id={tier.id}
                  className="glass-card overflow-hidden rounded-2xl"
                >
                  {/* 阶层主干头 */}
                  <button
                    type="button"
                    onClick={() => toggleTier(tier.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-2/60"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent font-serif text-sm font-medium text-[var(--primary-ink)]">
                        {tier.numeral}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h3 className="font-serif text-lg font-normal text-ink sm:text-xl">
                            {tier.title}
                          </h3>
                          {tier.original && (
                            <span className="font-mono text-xs text-ink-3">{tier.original}</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-2">
                          <span className="font-medium text-ink">本层核心问题</span>
                          <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2 align-middle" />
                          {tier.question}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 pt-1 text-xs text-ink-3">
                      <span className="font-mono tabular-nums">{tierCount} 专题</span>
                      <span aria-hidden className="text-sm">
                        {isOpen ? "▾" : "▸"}
                      </span>
                    </div>
                  </button>

                  {/* 展开后的树枝与专题叶节点 */}
                  {isOpen && (
                    <div className="border-t border-border/70 px-5 pb-6 pt-4">
                      <p className="mb-5 rounded-xl bg-surface-2/70 px-3.5 py-2 text-xs leading-relaxed text-ink-2">
                        <span className="font-medium text-ink">罗克辛体系定位</span>
                        <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2 align-middle" />
                        {tier.policyBasis}
                      </p>

                      <div className="space-y-7 border-l-2 border-border/80 pl-4 sm:pl-6">
                        {tier.branches.map((branch) => (
                          <div key={branch.id} id={branch.id} className="relative space-y-3">
                            {/* 左侧水平枝干连接线 */}
                            <span
                              aria-hidden
                              className="absolute -left-[18px] top-3 h-0.5 w-3.5 bg-border sm:-left-[26px] sm:w-5"
                            />
                            <div>
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="chip font-mono text-[11px]">{branch.code}</span>
                                <h4 className="font-serif text-base font-medium text-ink sm:text-[17px]">
                                  {branch.title}
                                </h4>
                                {branch.original && (
                                  <span className="font-mono text-[11px] text-ink-3">
                                    {branch.original}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-ink-2">{branch.summary}</p>
                              {branch.crossTierTip && (
                                <div className="mt-2 rounded-lg border border-border/80 bg-accent-soft/60 px-3 py-2 text-xs leading-relaxed text-ink-2">
                                  <span className="font-medium text-ink">阶层落位提示</span>
                                  <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2 align-middle" />
                                  {branch.crossTierTip}
                                </div>
                              )}
                            </div>

                            {/* 叶节点：挂接全站真实专题 */}
                            <div className="grid gap-2.5 md:grid-cols-2">
                              {branch.items.map((item) => {
                                const meta = concepts[item.conceptId];
                                if (!meta) return null;
                                const isFocused = focusedId === item.conceptId;
                                const showQs = isFocused || openQuestions.has(item.conceptId);
                                return (
                                  <div
                                    key={item.conceptId}
                                    id={`tree-node-${item.conceptId}`}
                                    className={`rounded-xl border p-3.5 transition-all ${
                                      isFocused
                                        ? "border-ink/60 bg-accent-soft/75 ring-2 ring-ink/25"
                                        : "border-border/80 bg-surface/80 hover:border-border-2"
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <Link
                                          href={`/concept/${item.conceptId}/`}
                                          className="font-serif text-[15px] font-medium text-ink hover:underline"
                                        >
                                          {meta.name}
                                        </Link>
                                        {meta.foundation && (
                                          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-ink-2">
                                            根据论
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
                                        <Link
                                          href={`/compare/?concept=${item.conceptId}`}
                                          prefetch={false}
                                          className="rounded px-1.5 py-0.5 text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                                        >
                                          六法域
                                        </Link>
                                        <span aria-hidden className="inline-block h-2.5 w-px bg-border-2" />
                                        <span className="font-mono tabular-nums">{meta.questionCount} 问</span>
                                        {meta.questions.length > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => toggleQuestions(item.conceptId)}
                                            className="rounded px-1.5 py-0.5 text-ink-2 hover:bg-surface-2 hover:text-ink"
                                          >
                                            {showQs ? "收起问题" : "展开问题"}
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
                                      {item.placementNote}
                                    </p>

                                    {item.disputeNote && (
                                      <p className="mt-1.5 rounded-md bg-surface-2/80 px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-2">
                                        <span className="font-medium text-ink">他派定位</span>
                                        <span aria-hidden className="mx-1.5 inline-block h-2.5 w-px bg-border-2 align-middle" />
                                        {item.disputeNote}
                                      </p>
                                    )}

                                    {showQs && meta.questions.length > 0 && (
                                      <ul className="mt-2.5 space-y-1.5 border-t border-border/70 pt-2.5 text-xs">
                                        {meta.questions.map((q) => (
                                          <li key={q.id} className="border-l border-border-2 pl-2 leading-snug">
                                            <Link
                                              href={`/question/${q.id}/`}
                                              className="text-ink-2 hover:text-ink hover:underline"
                                            >
                                              {q.text}
                                            </Link>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
