import { getIndex } from "@/lib/content";
import { pinyinInitials } from "@/lib/pinyin-lite";
import { AREA_LABEL } from "@/lib/schema";

export const dynamic = "force-static";

export type GlobalSearchEntry = {
  k: "问题" | "专题" | "罪名" | "学者" | "词条";
  t: string;
  m: string;
  h: string;
  a?: string;
  /** 预计算拼音首字母，支持 jxfw / kggz / zlbz 等零延迟缩写检索 */
  p?: string;
};

/** 静态生成全站轻量检索索引，仅在打开 ⌘K 搜索时按需拉取，不进入任何页面 HTML */
export function GET() {
  const ix = getIndex();
  const { db } = ix;
  const items: GlobalSearchEntry[] = [];

  for (const q of db.questions) {
    const c = ix.concept.get(q.concept);
    const aliasPinyin = q.aliases.slice(0, 2).map((al) => pinyinInitials(al, 12)).join(" ");
    const p = [pinyinInitials(q.text, 18), aliasPinyin].filter(Boolean).join(" ");
    items.push({
      k: "问题",
      t: q.text,
      m: c?.name ?? "",
      h: `/question/${q.id}/`,
      a: q.aliases.length ? q.aliases.join(" ") : undefined,
      p: p || undefined,
    });
  }
  for (const c of db.concepts) {
    items.push({
      k: "专题",
      t: c.name,
      m: AREA_LABEL[c.area],
      h: `/concept/${c.id}/`,
      a: [c.original.de, c.original.ja, c.original.en].filter(Boolean).join(" ") || undefined,
      p: pinyinInitials(c.name, 16) || undefined,
    });
  }
  for (const cr of db.crimes) {
    items.push({
      k: "罪名",
      t: cr.name,
      m: cr.article ? `刑法${cr.article}` : cr.chapter,
      h: `/crime/${cr.id}/`,
      p: pinyinInitials(cr.name, 16) || undefined,
    });
  }
  for (const s of db.scholars) {
    const j = ix.jurisdiction.get(s.jurisdiction);
    items.push({
      k: "学者",
      t: s.name,
      m: j?.name ?? "",
      h: `/scholar/${s.id}/`,
      a: s.nameOriginal,
      p: pinyinInitials(s.name, 12) || undefined,
    });
  }

  return new Response(JSON.stringify(items), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
