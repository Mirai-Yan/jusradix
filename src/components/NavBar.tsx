"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GlobalSearchEntry } from "@/app/search-index.json/route";

const PRIMARY = [
  { href: "/ask/", label: "提问" },
  { href: "/case/", label: "案例" },
  { href: "/graph/", label: "繁星图" },
  { href: "/practice/", label: "练习" },
];

const MORE = [
  { href: "/concepts/", label: "专题目录", hint: "按犯罪论体系" },
  { href: "/crimes/", label: "罪名卡片", hint: "刑法分则" },
  { href: "/lens/", label: "根据论透镜", hint: "按学说推演" },
  { href: "/spectrum/", label: "学术光谱", hint: "立场分布" },
  { href: "/jurisdictions/", label: "六个法域", hint: "学说沿革" },
  { href: "/scholars/", label: "学者谱系", hint: "师承与对话" },
];

let cachedIndex: GlobalSearchEntry[] | null = null;

export default function NavBar() {
  const path = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [query, setQuery] = useState("");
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

  // 路由真正切换后再收起下拉菜单，避免点击瞬间卸载 <Link> 导致偶发不跳转
  useEffect(() => {
    setMoreOpen(false);
  }, [path]);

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
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [cmdOpen]);

  const hits = useMemo(() => {
    const s = query.trim().toLowerCase();
    if (!s) return entries.filter((e) => e.k === "专题" || e.k === "问题").slice(0, 8);
    const out: GlobalSearchEntry[] = [];
    for (const e of entries) {
      if (e.t.toLowerCase().includes(s) || e.m.toLowerCase().includes(s) || e.a?.toLowerCase().includes(s)) {
        out.push(e);
        if (out.length >= 16) break;
      }
    }
    return out;
  }, [entries, query]);

  const jump = (href: string) => {
    setCmdOpen(false);
    router.push(href);
  };

  return (
    <>
      <nav className="flex min-w-0 flex-1 items-center gap-0.5 text-sm sm:gap-1.5" aria-label="主导航">
        <div className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-1.5">
          {PRIMARY.map((n) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-md px-2 py-1 transition-colors sm:px-2.5 ${
                  active ? "font-medium text-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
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
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors sm:px-2.5 ${
              moreActive || moreOpen ? "font-medium text-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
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
              className="card absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden py-1 text-sm sm:left-0 sm:right-auto"
              style={{ boxShadow: "var(--elev-3)" }}
            >
              {MORE.map((m) => (
                <a
                  key={m.href}
                  href={m.href}
                  role="menuitem"
                  className={`flex items-baseline justify-between px-3.5 py-2 transition-colors hover:bg-surface-2 ${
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
        className="btn shrink-0 !px-2.5 !py-1 !text-xs text-ink-2"
        aria-label="全局检索"
      >
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden>
          <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <span className="hidden sm:inline">搜索</span>
        <kbd className="hidden font-mono text-[11px] text-ink-3 md:inline">⌘K</kbd>
      </button>

      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-[12vh] backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCmdOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="全局检索"
            className="card w-full max-w-lg overflow-hidden"
            style={{ boxShadow: "var(--elev-3)" }}
          >
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
                <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.4" />
                <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIdx((i) => Math.min(hits.length - 1, i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIdx((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (hits[activeIdx]) jump(hits[activeIdx].h);
                    else if (query.trim()) jump(`/ask/?q=${encodeURIComponent(query.trim())}`);
                  }
                }}
                placeholder="搜问题、专题、罪名或学者"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
              />
              <button type="button" onClick={() => setCmdOpen(false)} className="font-mono text-xs text-ink-3 hover:text-ink">
                ESC
              </button>
            </div>
            <ul className="max-h-80 divide-y divide-border overflow-y-auto text-sm">
              {hits.length > 0 ? (
                hits.map((h, i) => (
                  <li key={`${h.k}-${h.h}-${i}`}>
                    <button
                      type="button"
                      onClick={() => jump(h.h)}
                      onMouseEnter={() => setActiveIdx(i)}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                        i === activeIdx ? "bg-surface-2" : ""
                      }`}
                    >
                      <div className="min-w-0 truncate">
                        <span className="mr-2.5 text-xs text-accent-ink">{h.k}</span>
                        <span className="font-serif text-ink">{h.t}</span>
                      </div>
                      <span className="shrink-0 text-xs text-ink-3">{h.m}</span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-4 py-6 text-center text-xs text-ink-3">
                  {query.trim() ? (
                    <button type="button" onClick={() => jump(`/ask/?q=${encodeURIComponent(query.trim())}`)} className="link">
                      库里没找到，去提问台交给 AI 分析
                    </button>
                  ) : (
                    "正在加载索引"
                  )}
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
