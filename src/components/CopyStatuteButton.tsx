"use client";

import { useState } from "react";
import { IconCheck } from "./icons";

export default function CopyStatuteButton({
  article,
  text,
  payload: customPayload,
  label = "复制法条",
  ariaLabel = "复制刑法条文",
}: {
  article?: string;
  text?: string;
  payload?: string;
  label?: string;
  ariaLabel?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const payload =
      customPayload ??
      (article
        ? `《中华人民共和国刑法》${article}\n${(text ?? "").trim()}`
        : (text ?? "").trim());
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback for restricted clipboard contexts
      const ta = document.createElement("textarea");
      ta.value = payload;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-ink-2 transition-colors hover:text-ink"
      aria-label={ariaLabel}
    >
      {copied ? (
        <>
          <IconCheck size={12} />
          <span>已复制</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </button>
  );
}
