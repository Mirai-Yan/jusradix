"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/explore/", label: "总论专题", match: ["/explore/", "/system/", "/concepts/", "/graph/"] },
  { href: "/crimes/", label: "分则罪名", match: ["/crimes/", "/crime/"] },
  {
    href: "/schools/",
    label: "学派与法域",
    match: ["/schools/", "/compare/", "/lens/", "/spectrum/", "/scholars/", "/scholar/", "/jurisdictions/", "/jurisdiction/"],
  },
];

export default function ExploreSubNav() {
  const path = usePathname();
  const norm = path.endsWith("/") ? path : `${path}/`;

  return (
    <nav aria-label="专题板块" className="no-scrollbar mb-6 flex items-center gap-1.5 overflow-x-auto border-b border-border pb-3 text-xs">
      {ITEMS.map((item) => {
        const active = item.match.some((m) => norm === m || norm.startsWith(m));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
              active
                ? "pill-active"
                : "text-ink-2 hover:bg-accent-soft hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
