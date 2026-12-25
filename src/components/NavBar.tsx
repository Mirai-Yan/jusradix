"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GlobalSearchEntry } from "@/app/search-index.json/route";
import { scoreSearchMatch } from "@/lib/pinyin-lite";
import { warmSharedBundle } from "./useBundle";

const PRIMARY = [
  { href: "/ask/", label: "提问" },
  { href: "/case/", label: "案例" },
  { href: "/graph/", label: "繁星图" },
  { href: "/practice/", label: "练习" },
];

const MORE = [
  { href: "/roadmap/", label: "大师路线", hint: "五阶修炼" },
  { href: "/compare/", label: "六法域对照", hint: "横向矩阵" },
  { href: "/concepts/", label: "专题目录", hint: "按犯罪论体系" },
  { href: "/crimes/", label: "罪名卡片", hint: "刑法分则" },
  { href: "/lens/", label: "根据论透镜", hint: "按学说推演" },
  { href: "/spectrum/", label: "学术光谱", hint: "立场分布" },
  { href: "/jurisdictions/", label: "六个法域", hint: "学说沿革" },
  { href: "/scholars/", label: "学者谱系", hint: "师承与对话" },
];

const SEARCH_CATS = ["全部", "专题", "问题", "罪名", "学者"] as const;
type SearchCat = (typeof SEARCH_CATS)[number];

let cachedIndex: GlobalSearchEntry[] | null = null;
const warmedUrls = new Set<string>();

/** 悬停/聚焦时低优先级预热目标页面 HTML，点击时可秒开 */
function warmUrl(href: string) {
  if (typeof window === "undefined" || warmedUrls.has(href)) return;
  warmedUrls.add(href);
  fetch(href, { credentials: "same-origin", headers: { "X-Warm": "1" }, priority: "low" } as RequestInit).catch(() => {});
}

export default function NavBar() {
  const path = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<SearchCat>("全部");
  const [entries, setEntries] = useState<GlobalSearchEntry[]>(cachedIndex ?? []);
  const [activeIdx, setActiveIdx] = useState(0);
  const moreRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const normPath = path.endsWith("/") ? path : `${path}/`;
  const isActive = (href: string) => normPath === href || (href !== "/" && normPath.startsWith(href));
  const moreActive = MORE.some((m) => isActive(m.href));

  // 加载轻量索引（首次打开 ⌘K 时拉取一次）
  useEffect(() => {
    if (!cmdOpen || cachedIndex) return;
    fetch("/search-index.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: GlobalSearchEntry[]) => {
        cachedIndex = data;
        setEntries(data);
      })
      .catch(() => {});
  }, [cmdOpen]);

  useEffect(() => {
    setMoreOpen(false);
    setNavigating(false);
  }, [path]);

  // 防止极端情况下进度条残留
  useEffect(() => {
    if (!navigating) return;
    const t = window.setTimeout(() => setNavigating(false), 6000);
    return () => window.clearTimeout(t);
  }, [navigating]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [moreOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (cmdOpen) {
      setQuery("");
      setCat("全部");
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [cmdOpen]);

  const hits = useMemo(() => {
    const s = query.trim().toLowerCase();
    const pool = cat === "全部" ? entries : entries.filter((e) => e.k === cat);
    if (!s) {
      if (cat === "全部") {
        // 默认精选：优先展示专题概念与代表问题，清晰易读
        const topics = pool.filter((e) => e.k === "专题").slice(0, 4);
        const qs = pool.filter((e) => e.k === "问题").slice(0, 4);
        return [...topics, ...qs];
      }
      return pool.slice(0, 8);
    }
    const scored: { e: GlobalSearchEntry; s: number }[] = [];
    for (const e of pool) {
      const sc = scoreSearchMatch(e, s);
      if (sc > 0) scored.push({ e, s: sc });
    }
    scored.sort((a, b) => b.s - a.s);
    return scored.slice(0, 16).map((x) => x.e);
  }, [entries, query, cat]);

  const navigate = (href: string) => {
    setNavigating(true);
    window.location.assign(href);
  };

  return (
    <>
      {navigating && <div aria-hidden className="nav-progress" />}
      <nav className="flex min-w-0 flex-1 items-center gap-0.5 text-sm sm:gap-1.5" aria-label="主导航">
        <div className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-1.5">
          {PRIMARY.map((n) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                onPointerEnter={() => {
                  if (n.href === "/ask/" || n.href === "/case/" || n.href === "/practice/") warmSharedBundle();
                }}
                onClick={() => {
                  if (!active) setNavigating(true);
                }}
                className={`shrink-0 rounded-lg px-2.5 py-1 transition-colors ${
                  active ? "bg-accent-soft font-medium text-ink" : "text-ink-2 hover:bg-surface-2/80 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </div>

        <div ref={moreRef} className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((o) => !o)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors ${
              moreActive || moreOpen ? "bg-accent-soft font-medium text-ink" : "text-ink-2 hover:bg-surface-2/80 hover:text-ink"
            }`}
          >
            更多
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </button>
          {moreOpen && (
            <div
              role="menu"
              className="glass-modal absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden !rounded-xl py-1 text-sm sm:left-0 sm:right-auto"
            >
              {MORE.map((m) => (
                <a
                  key={m.href}
                  href={m.href}
                  role="menuitem"
                  onPointerEnter={() => warmUrl(m.href)}
                  onFocus={() => warmUrl(m.href)}
                  onClick={() => {
                    if (!isActive(m.href)) setNavigating(true);
                  }}
                  className={`flex items-baseline justify-between px-3.5 py-2 transition-colors hover:bg-accent-soft ${
                    isActive(m.href) ? "font-medium text-ink" : "text-ink-2 hover:text-ink"
                  }`}
                >
                  <span>{m.label}</span>
                  <span className="text-xs text-ink-3">{m.hint}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </nav>

      <button
        type="button"
        onClick={() => setCmdOpen(true)}
        className="glass-pill inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs text-ink-2 hover:text-ink"
        aria-label="全局检索"
      >
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden>
          <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
          <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
        </svg>
        <span className="hidden sm:inline">搜索</span>
        <kbd className="hidden rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] text-ink-3 md:inline">⌘K</kbd>
      </button>

      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[11vh] backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCmdOpen(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label="全局检索" className="glass-modal w-full max-w-xl overflow-hidden">
            {/* 顶部一体化无内框搜索栏 */}
            <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
                <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
                <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIdx((i) => Math.min(Math.max(0, hits.length - 1), i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIdx((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (hits[activeIdx]) navigate(hits[activeIdx].h);
                    else if (query.trim()) navigate(`/ask/?q=${encodeURIComponent(query.trim())}`);
                  }
                }}
                placeholder="搜问题、专题、罪名、学者或拼音缩写（如 jxfw）"
                className="bare-input min-w-0 flex-1 text-[15px] text-ink placeholder:text-ink-3"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIdx(0);
                    inputRef.current?.focus();
                  }}
                  className="rounded-md px-1.5 py-0.5 text-xs text-ink-3 hover:bg-accent-soft hover:text-ink"
                  aria-label="清空搜索"
                >
                  清空
                </button>
              )}
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[11px] text-ink-3 hover:text-ink"
              >
                ESC
              </button>
            </div>

            {/* 分类筛选胶囊 */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-border px-4 py-2 text-xs">
              {SEARCH_CATS.map((c) => {
                const on = cat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCat(c);
                      setActiveIdx(0);
                      inputRef.current?.focus();
                    }}
                    className={`shrink-0 rounded-full px-2.5 py-0.5 transition-colors ${
                      on ? "bg-accent font-medium text-[var(--primary-ink)]" : "text-ink-3 hover:bg-accent-soft hover:text-ink"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>

            {/* 结果列表：使用原生 <a href> 确保每次点击瞬间直达，零卡死 */}
            <ul className="max-h-80 divide-y divide-border overflow-y-auto text-sm">
              {hits.length > 0 ? (
                hits.map((h, i) => (
                  <li key={`${h.k}-${h.h}-${i}`}>
                    <a
                      href={h.h}
                      onMouseEnter={() => {
                        setActiveIdx(i);
                        warmUrl(h.h);
                      }}
                      onFocus={() => warmUrl(h.h)}
                      onClick={() => setNavigating(true)}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                        i === activeIdx ? "bg-accent-soft" : "hover:bg-accent-soft/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 text-[11px] text-ink-2">{h.k}</span>
                        <span className="truncate font-serif text-ink">{h.t}</span>
                      </div>
                      <span className="shrink-0 text-xs text-ink-3">
                        {h.m} <span aria-hidden className="ml-0.5 opacity-60">↗</span>
                      </span>
                    </a>
                  </li>
                ))
              ) : (
                <li className="px-4 py-7 text-center text-xs text-ink-3">
                  {query.trim() ? (
                    <a href={`/ask/?q=${encodeURIComponent(query.trim())}`} className="link">
                      库里没找到，去提问台交给 AI 分析
                    </a>
                  ) : (
                    "正在加载索引"
                  )}
                </li>
              )}
            </ul>

            {/* 底部极简键盘提示 */}
            <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[11px] text-ink-3">
              <span>↑↓ 选择 &nbsp;&nbsp; ↵ 打开</span>
              <span>点击条目直接跳转</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
