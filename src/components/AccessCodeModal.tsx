"use client";

import { useEffect, useRef, useState } from "react";
import { resolveAccessCodePrompt, subscribeAccessCodePrompt } from "@/lib/ai/client";

/** 站内访问口令弹窗，替代浏览器原生 window.prompt */
export default function AccessCodeModal() {
  const [reason, setReason] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return subscribeAccessCodePrompt((msg) => {
      setValue("");
      setReason(msg || "实时 AI 功能需要访问口令");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    });
  }, []);

  if (!reason) return null;

  const cancel = () => {
    setReason(null);
    resolveAccessCodePrompt(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    setReason(null);
    resolveAccessCodePrompt(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel();
      }}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="输入访问口令"
        className="card w-full max-w-sm p-5"
        style={{ boxShadow: "var(--elev-3)" }}
      >
        <h2 className="font-serif text-lg font-semibold">输入访问口令</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{reason}</p>
        <input
          ref={inputRef}
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="请输入口令"
          autoComplete="off"
          className="mt-4 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={cancel} className="btn">
            取消
          </button>
          <button type="submit" disabled={!value.trim()} className="btn btn-primary">
            确认
          </button>
        </div>
      </form>
    </div>
  );
}
