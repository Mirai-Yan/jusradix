"use client";

import { useMemo, useState } from "react";
import GlassSelect from "./GlassSelect";
import { IconAlert, IconCheckCircle, IconClock } from "./icons";

export type ReviewItem = {
  key: string;
  kind: string;
  kindLabel: string;
  label: string;
  file: string;
  jurisdiction?: string;
  status: string;
  needsSource: boolean;
  note?: string;
  href?: string;
  /** 本机私有的原文锚点（只在开发模式下传入） */
  anchors?: { page: number; text: string; of: string }[];
};

const PAGE_SIZE = 50;

export default function ReviewList({
  items: initial,
  jurisdictions,
  editable = false,
}: {
  items: ReviewItem[];
  jurisdictions: { id: string; name: string }[];
  editable?: boolean;
}) {
  const [changed, setChanged] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const items = useMemo(() => initial.map((i) => (changed[i.key] ? { ...i, status: changed[i.key] } : i)), [initial, changed]);

  const setStatus = async (i: ReviewItem, status: string) => {
    const r = await fetch("/api/review/", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: i.kind, key: i.key, status }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) {
      setChanged((c) => ({ ...c, [i.key]: status }));
      setErrors((e) => {
        const next = { ...e };
        delete next[i.key];
        return next;
      });
    } else setErrors((e) => ({ ...e, [i.key]: d.error ?? "写入失败" }));
  };

  const [kind, setKind] = useState("all");
  const [jur, setJur] = useState("all");
  const [flag, setFlag] = useState<"pending" | "needsSource" | "verified" | "all">("pending");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const kinds = useMemo(() => [...new Map(items.map((i) => [i.kind, i.kindLabel]))], [items]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (kind === "all" || i.kind === kind) &&
        (jur === "all" || i.jurisdiction === jur) &&
        (flag === "all" ||
          (flag === "pending" && i.status !== "verified") ||
          (flag === "needsSource" && i.needsSource) ||
          (flag === "verified" && i.status === "verified")) &&
        (!q || i.label.toLowerCase().includes(q) || i.file.toLowerCase().includes(q) || i.key.toLowerCase().includes(q)),
    );
  }, [items, kind, jur, flag, query]);

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const slice = useMemo(() => shown.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE), [shown, safePage]);

  const byFile = useMemo(() => {
    const m = new Map<string, ReviewItem[]>();
    for (const i of slice) {
      const l = m.get(i.file) ?? [];
      l.push(i);
      m.set(i.file, l);
    }
    return m;
  }, [slice]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <GlassSelect
          value={flag}
          onChange={(v) => {
            setFlag(v as typeof flag);
            setPage(1);
          }}
          ariaLabel="审核状态"
          options={[
            { value: "pending", label: "待核实" },
            { value: "needsSource", label: "缺出处" },
            { value: "verified", label: "已核实" },
            { value: "all", label: "全部" },
          ]}
        />
        <GlassSelect
          value={kind}
          onChange={(v) => {
            setKind(v);
            setPage(1);
          }}
          ariaLabel="实体类型"
          options={[
            { value: "all", label: "全部类型" },
            ...kinds.map(([k, l]) => ({ value: k, label: l || k })),
          ]}
        />
        <GlassSelect
          value={jur}
          onChange={(v) => {
            setJur(v);
            setPage(1);
          }}
          ariaLabel="法域"
          options={[
            { value: "all", label: "全部法域" },
            ...jurisdictions.map((j) => ({ value: j.id, label: j.name })),
          ]}
        />
        <div className="glass-search flex w-48 items-center gap-2 rounded-xl px-3 py-1.5 sm:w-56">
          <input
            type="text"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="筛选词条、文件名或编号"
            aria-label="筛选审核项"
            className="bare-input min-w-0 flex-1 text-sm text-ink placeholder:text-ink-3"
          />
        </div>
        <span className="ml-auto font-mono text-xs tabular-nums text-ink-3">
          {shown.length} 条 第 {safePage} / {totalPages} 页
        </span>
      </div>

      {slice.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-ink-3">没有符合条件的条目</p>
      ) : (
        <div className="space-y-6">
          {[...byFile].map(([file, list]) => (
            <section key={file}>
              <h3 className="mb-2 font-mono text-xs text-ink-3">{file}</h3>
              <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
                {list.map((i) => (
                  <li key={i.key} id={i.kind === "works" ? `work-${i.key.split(":")[1]}` : undefined} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-3 py-2.5 text-sm">
                    <span className="w-16 shrink-0 text-xs text-ink-3">{i.kindLabel}</span>
                    <span className="min-w-0 flex-1">
                      {i.href ? (
                        <a href={i.href} className="hover:underline">
                          {i.label}
                        </a>
                      ) : (
                        i.label
                      )}
                      {i.note && <span className="block text-xs text-ink-3">编者注 {i.note}</span>}
                      {i.anchors && i.anchors.length > 0 && (
                        <span className="mt-1 block space-y-0.5 text-xs text-ink-3">
                          {i.anchors.map((a, k) => (
                            <span key={k} className="block">
                              <span className="tabular-nums">p.{a.page}</span> {a.of}「{a.text}」
                            </span>
                          ))}
                        </span>
                      )}
                      {errors[i.key] && (
                        <span className="block text-xs" style={{ color: "var(--status-serious)" }}>
                          <IconAlert size={13} className="mr-1 inline-block shrink-0 align-[-0.15em]" />
                          {errors[i.key]}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-xs">
                      {i.status === "verified" ? (
                        <span className="inline-flex items-center gap-1" style={{ color: "var(--status-good)" }}>
                          <IconCheckCircle size={13} />
                          已核实
                        </span>
                      ) : i.status === "disputed" ? (
                        <span className="inline-flex items-center gap-1" style={{ color: "var(--status-serious)" }}>
                          <IconAlert size={13} />
                          存疑
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-ink-3">
                          <IconClock size={12} />
                          待核实
                        </span>
                      )}
                      {i.needsSource && <span className="text-ink-3">缺出处</span>}
                    </span>
                    {editable && i.kind !== "spectra" && (
                      <span className="flex shrink-0 gap-1">
                        {i.status !== "verified" && (
                          <button className="btn !px-2 !py-0.5 !text-xs" onClick={() => setStatus(i, "verified")}>
                            通过
                          </button>
                        )}
                        {i.status !== "disputed" && (
                          <button className="btn !px-2 !py-0.5 !text-xs" onClick={() => setStatus(i, "disputed")}>
                            存疑
                          </button>
                        )}
                        {i.status !== "draft" && (
                          <button className="btn !px-2 !py-0.5 !text-xs" onClick={() => setStatus(i, "draft")}>
                            撤回
                          </button>
                        )}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-xs text-ink-3">
          <button
            type="button"
            className="btn !px-3 !py-1 !text-xs"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            上一页
          </button>
          <span className="font-mono tabular-nums">
            第 {safePage} / {totalPages} 页
          </span>
          <button
            type="button"
            className="btn !px-3 !py-1 !text-xs"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}
