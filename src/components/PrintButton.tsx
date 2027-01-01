"use client";

export default function PrintButton({
  label = "打印 / PDF",
  ariaLabel = "打印或导出当前页面为 PDF",
}: {
  label?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        if (typeof window !== "undefined") window.print();
      }}
      className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-ink-2 transition-colors hover:text-ink"
      aria-label={ariaLabel}
    >
      <span>{label}</span>
    </button>
  );
}
