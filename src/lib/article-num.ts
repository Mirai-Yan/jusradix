const DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** 将 1~999 的正整数转为规范中文条文数字（如 264 -> 二百六十四，105 -> 一百零五，13 -> 十三） */
export function intToChineseNum(n: number): string {
  if (!Number.isInteger(n) || n <= 0 || n >= 1000) return String(n);
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  let out = "";
  if (h > 0) out += `${DIGITS[h]}百`;
  if (t > 0) {
    out += h === 0 && t === 1 ? "十" : `${DIGITS[t]}十`;
  } else if (h > 0 && o > 0) {
    out += "零";
  }
  if (o > 0) out += DIGITS[o];
  return out;
}

/** 将「第264条」「第133条之一」等展开为便于检索的别名串（含纯数字与中文条号） */
export function articleSearchAliases(article?: string): string | undefined {
  if (!article) return undefined;
  const parts = new Set<string>();
  const re = /第(\d+)条(之[一二三四五六七八九十]+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(article)) !== null) {
    const num = Number(m[1]);
    const suffix = m[2] ?? "";
    parts.add(`${num}`);
    parts.add(`第${num}条${suffix}`);
    const zh = intToChineseNum(num);
    parts.add(`第${zh}条${suffix}`);
    parts.add(`${zh}条${suffix}`);
  }
  return parts.size > 0 ? [...parts].join(" ") : undefined;
}

const ZH_DIGIT: Record<string, number> = {
  零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};

/** 将查询中的中文条文数字转为阿拉伯数字（如「第二百六十四条」→「264」，「第一百三十三条之一」→「133条之一」），不匹配时返回原串 */
export function normalizeArticleQuery(raw: string): string {
  const s = raw.trim().replace(/^第/, "").replace(/条$/, "");
  if (/^\d+/.test(s)) return s;
  const m = s.match(/^([零〇一二两三四五六七八九十百]+)(?:条)?(之[一二三四五六七八九十]+)?$/);
  if (!m) return s;
  const body = m[1];
  const suffix = m[2] ? `条${m[2]}` : "";
  let total = 0;
  let cur = 0;
  for (const ch of body) {
    if (ch === "百") {
      total += (cur || 1) * 100;
      cur = 0;
    } else if (ch === "十") {
      total += (cur || 1) * 10;
      cur = 0;
    } else if (ch in ZH_DIGIT) {
      cur = ZH_DIGIT[ch];
    }
  }
  total += cur;
  return total > 0 ? `${total}${suffix}` : s;
}
