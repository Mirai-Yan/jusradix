"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/explore/", label: "专题目录", match: ["/explore/", "/concepts/"] },
  { href: "/graph/", label: "繁星全景", match: ["/graph/"] },
  { href: "/crimes/", label: "分则罪名", match: ["/crimes/", "/crime/"] },
  { href: "/compare/", label: "六法域对照", match: ["/compare/"] },
  { href: "/lens/", label: "学说透镜", match: ["/lens/"] },
  { href: "/spectrum/", label: "学术光谱", match: ["/spectrum/"] },
  { href: "/scholars/", label: "学者谱系", match: ["/scholars/", "/scholar/"] },
  { href: "/jurisdictions/", label: "六个法域", match: ["/jurisdictions/", "/jurisdiction/"] },
];

export default function ExploreSubNav() {
  const path = usePathname();
  const norm = path.endsWith("/") ? path : `${path}/`;

  return (
    <nav aria-label="专题探索视图" className="no-scrollbar mb-6 flex items-center gap-1.5 overflow-x-auto border-b border-border pb-3 text-xs">
      {ITEMS.map((item) => {
        const active = item.match.some((m) => norm === m || norm.startsWith(m));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
              active
                ? "bg-accent font-medium text-[var(--primary-ink)]"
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
