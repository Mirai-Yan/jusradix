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
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/35 px-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel();
      }}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="输入访问口令"
        className="glass-modal w-full max-w-sm p-5"
      >
        <h2 className="font-serif text-lg font-semibold">输入访问口令</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{reason}</p>
        <div className="glass-search mt-4 rounded-xl px-3.5 py-2">
          <input
            ref={inputRef}
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="请输入口令"
            autoComplete="off"
            className="bare-input w-full text-sm text-ink placeholder:text-ink-3"
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={cancel} className="btn !rounded-xl">
            取消
          </button>
          <button type="submit" disabled={!value.trim()} className="btn btn-primary !rounded-xl">
            确认
          </button>
        </div>
      </form>
    </div>
  );
}
