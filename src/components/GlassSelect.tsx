"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { IconCheck } from "./icons";

export type SelectOption = {
  value: string;
  label: string;
  hint?: string;
  group?: string;
};

/**
 * 统一磨砂玻璃下拉选择器：取代深黑生硬的浏览器原生 <select>，
 * 触发框与顶栏「搜索/更多」同源轻透，展开浮层使用 .glass-modal，支持分组与键盘导航。
 */
export default function GlassSelect({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = "请选择",
  className = "",
  menuClassName = "",
  size = "sm",
  align = "left",
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  menuClassName?: string;
  size?: "xs" | "sm";
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const current = useMemo(() => options.find((o) => o.value === value), [options, value]);

  // 按 group 分段（保持原始顺序）
  const sections = useMemo(() => {
    const out: { group?: string; items: { opt: SelectOption; idx: number }[] }[] = [];
    options.forEach((opt, idx) => {
      const last = out[out.length - 1];
      if (last && last.group === opt.group) last.items.push({ opt, idx });
      else out.push({ group: opt.group, items: [{ opt, idx }] });
    });
    return out;
  }, [options]);

  useEffect(() => {
    if (!open) return;
    const selIdx = options.findIndex((o) => o.value === value);
    setActiveIdx(selIdx >= 0 ? selIdx : 0);

    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, options, value]);

  // 打开或键盘移动时确保当前高亮项滚入视口
  useEffect(() => {
    if (!open || activeIdx < 0) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-opt-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, activeIdx]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onTriggerKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActiveIdx((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      if (open && activeIdx >= 0 && options[activeIdx]) {
        e.preventDefault();
        pick(options[activeIdx].value);
      }
    }
  };

  const padCls = size === "xs" ? "rounded-xl px-3 py-1.5 text-xs" : "rounded-xl px-3.5 py-1.5 text-sm";

  return (
    <div ref={rootRef} className={`relative inline-block max-w-full ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onTriggerKey}
        className={`glass-pill inline-flex w-full max-w-full items-center justify-between gap-2 text-left text-ink ${padCls}`}
      >
        <span className="truncate">{current?.label ?? placeholder}</span>
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          className={`shrink-0 text-ink-3 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          id={listId}
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          className={`glass-modal absolute top-full z-50 mt-2 max-h-80 min-w-[12.5rem] max-w-[min(24rem,90vw)] overflow-y-auto !rounded-xl py-1.5 ${
            align === "right" ? "right-0" : "left-0"
          } ${menuClassName}`}
        >
          {sections.map((sec, si) => (
            <div key={sec.group ?? `sec-${si}`} className={si > 0 ? "mt-1 border-t border-border pt-1" : ""}>
              {sec.group && (
                <div className="px-3.5 pb-1 pt-1.5 text-[11px] leading-snug text-ink-3">{sec.group}</div>
              )}
              {sec.items.map(({ opt, idx }) => {
                const selected = opt.value === value;
                const active = idx === activeIdx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    data-opt-idx={idx}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => pick(opt.value)}
                    className={`flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors ${
                      size === "xs" ? "text-xs" : "text-sm"
                    } ${active || selected ? "bg-accent-soft text-ink" : "text-ink-2 hover:bg-accent-soft/70 hover:text-ink"}`}
                  >
                    <div className="min-w-0">
                      <div className={`truncate ${selected ? "font-medium text-ink" : ""}`}>{opt.label}</div>
                      {opt.hint && <div className="truncate text-[11px] text-ink-3">{opt.hint}</div>}
                    </div>
                    {selected && (
                      <span className="shrink-0 text-accent-ink">
                        <IconCheck size={13} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
