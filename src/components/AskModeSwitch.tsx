"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MODES = [
  { href: "/ask/", label: "问一个争点" },
  { href: "/case/", label: "剖一段案情" },
];

export default function AskModeSwitch() {
  const path = usePathname();
  const norm = path.endsWith("/") ? path : `${path}/`;

  return (
    <div className="mb-6 flex items-center gap-2 border-b border-border pb-3 text-xs" role="tablist" aria-label="追问方式">
      {MODES.map((m) => {
        const active = norm === m.href || norm.startsWith(m.href);
        return (
          <Link
            key={m.href}
            href={m.href}
            role="tab"
            aria-selected={active}
            className={`rounded-full px-3.5 py-1.5 transition-colors ${
              active
                ? "bg-accent font-medium text-[var(--primary-ink)]"
                : "text-ink-2 hover:bg-accent-soft hover:text-ink"
            }`}
          >
            {m.label}
          </Link>
        );
      })}
    </div>
  );
}
