"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SUB_ITEMS = [
  { href: "/schools/", label: "六法域对比", match: ["/schools/", "/compare/"] },
  { href: "/lens/", label: "按学说推演", match: ["/lens/"] },
  { href: "/spectrum/", label: "学术光谱", match: ["/spectrum/"] },
  { href: "/scholars/", label: "学者与法域", match: ["/scholars/", "/scholar/", "/jurisdictions/", "/jurisdiction/"] },
];

export default function SchoolsSubNav() {
  const path = usePathname();
  const norm = path.endsWith("/") ? path : `${path}/`;

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 text-xs" role="navigation" aria-label="学派与法域视图">
      <div className="glass-pill inline-flex flex-wrap items-center gap-0.5 rounded-full p-1">
        {SUB_ITEMS.map((item) => {
          const active = item.match.some((m) => norm === m || norm.startsWith(m));
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 transition-colors ${
                active ? "pill-active" : "text-ink-2 hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
