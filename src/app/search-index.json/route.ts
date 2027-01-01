import fs from "node:fs";
import path from "node:path";
import { articleSearchAliases } from "@/lib/article-num";
import { getIndex } from "@/lib/content";
import { pinyinInitials } from "@/lib/pinyin-lite";
import { AREA_LABEL } from "@/lib/schema";

export const dynamic = "force-static";

export type GlobalSearchEntry = {
  k: "问题" | "专题" | "罪名" | "案例" | "学者" | "著作" | "术语";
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
  const items: GlobalSearchEntry[] = [
    {
      k: "专题",
      t: "犯罪论阶层体系与知识树（罗克辛目的理性体系）",
      m: "古典 / 新古典 / 目的行为论 / 罗克辛 / 雅科布斯 / 四要件流变与全站 95 专题阶层定位",
      h: "/system/",
      a: "阶层论 阶层流变 知识树 三阶层 二阶层 四要件 罗克辛 贝林 韦尔策尔 雅科布斯 Roxin Tatbestand Rechtswidrigkeit Verantwortlichkeit",
      p: "fzljctxyzss lkxmdlxtx",
    },
  ];

  // 内置经典研习案例直达（0ms 秒开结构化剖析）
  try {
    const rawCases = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "content/_demo/cases.json"), "utf8"),
    ) as {
      cases?: {
        id: string;
        title: string;
        sample?: boolean;
        result?: { summary?: string; issues?: { title: string }[] } | null;
      }[];
    };
    for (const cs of rawCases.cases ?? []) {
      if (cs.sample || !cs.result) continue;
      const issueCount = (cs.result.issues ?? []).length;
      const issueTitles = (cs.result.issues ?? []).map((x) => x.title).join(" ");
      items.push({
        k: "案例",
        t: cs.title,
        m: issueCount > 0 ? `经典案（${issueCount} 争点）` : "经典研习案",
        h: `/case/?demo=${cs.id}`,
        a: `经典案例 案例分析 ${issueTitles} ${(cs.result.summary ?? "").slice(0, 80)}`,
        p: pinyinInitials(cs.title, 16) || undefined,
      });
    }
  } catch {
    /* ignore missing demo file */
  }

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
  for (const sp of db.spectra) {
    const axisLabels = sp.axes.map((a) => `${a.label} ${a.left} ${a.right}`).join(" ");
    items.push({
      k: "专题",
      t: sp.title,
      m: "二维学术光谱",
      h: `/spectrum/${sp.id}/`,
      a: `学术光谱 光谱 ${axisLabels}`,
      p: pinyinInitials(sp.title, 16) || undefined,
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
      a: articleSearchAliases(cr.article),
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
  for (const w of db.works) {
    if (w.type === "case" || w.type === "statute") continue;
    const authorNames = w.authors.map((aid) => ix.scholar.get(aid)?.name).filter(Boolean).join("、");
    const primaryScholar = w.authors.find((aid) => ix.scholar.has(aid));
    const displayTitle = w.titleZh && w.titleZh !== w.title ? w.titleZh : w.title;
    const aliases = [w.titleZh && w.titleZh !== w.title ? w.title : "", authorNames].filter(Boolean).join(" ");
    items.push({
      k: "著作",
      t: displayTitle,
      m: authorNames ? `${authorNames} ${w.year}` : `${w.year}`,
      h: primaryScholar ? `/scholar/${primaryScholar}/#works` : `/jurisdiction/${w.jurisdiction}/#people`,
      a: aliases || undefined,
      p: pinyinInitials(displayTitle, 16) || undefined,
    });
  }
  for (const tm of db.terms) {
    const orig = [tm.original.de, tm.original.ja, tm.original.en].filter(Boolean);
    const aliases = [...tm.aliases, ...orig].filter(Boolean).join(" ");
    items.push({
      k: "术语",
      t: tm.term,
      m: tm.short,
      h: tm.concept && ix.concept.has(tm.concept) ? `/concept/${tm.concept}/` : `/ask/?q=${encodeURIComponent(tm.term)}`,
      a: aliases || undefined,
      p: pinyinInitials(tm.term, 14) || undefined,
    });
  }

  return new Response(JSON.stringify(items), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
