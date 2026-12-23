"use client";

import { useState, type ReactNode } from "react";

/** 问题详情页双视图切换：避免把学习导引与完整资料重复铺满同一屏 */
export default function QuestionViewShell({
  reference,
  guided,
}: {
  reference: ReactNode;
  guided: ReactNode;
}) {
  const [mode, setMode] = useState<"reference" | "guided">("reference");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="seg" role="group" aria-label="阅读模式">
          <button
            type="button"
            className="btn !px-3 !py-1 !text-xs"
            aria-pressed={mode === "reference"}
            onClick={() => setMode("reference")}
          >
            全貌
          </button>
          <button
            type="button"
            className="btn !px-3 !py-1 !text-xs"
            aria-pressed={mode === "guided"}
            onClick={() => setMode("guided")}
          >
            逐步推导
          </button>
        </div>
        <span className="text-xs text-ink-3">
          {mode === "reference" ? "完整资料与各家立场" : "按先决顺序一步步推导"}
        </span>
      </div>

      <div className={mode === "reference" ? "block" : "hidden"}>{reference}</div>
      <div className={mode === "guided" ? "block" : "hidden"}>{guided}</div>
    </div>
  );
}
