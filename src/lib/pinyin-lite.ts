/**
 * 零依赖轻量汉语拼音首字母与子序列模糊匹配。
 * 基于 Intl.Collator("zh-Hans-CN") 23 个声母分界字，覆盖常用汉字并可在构建期预计算。
 */

const BOUNDARIES: [string, string][] = [
  ["a", "阿"],
  ["b", "芭"],
  ["c", "擦"],
  ["d", "搭"],
  ["e", "蛾"],
  ["f", "发"],
  ["g", "噶"],
  ["h", "哈"],
  ["j", "击"],
  ["k", "喀"],
  ["l", "垃"],
  ["m", "妈"],
  ["n", "拿"],
  ["o", "哦"],
  ["p", "啪"],
  ["q", "期"],
  ["r", "然"],
  ["s", "撒"],
  ["t", "塌"],
  ["w", "挖"],
  ["x", "昔"],
  ["y", "压"],
  ["z", "匝"],
];

const SPECIAL: Record<string, string> = {
  重: "c",
  长: "c",
  行: "x",
  着: "z",
  量: "l",
  强: "q",
  假: "j",
  解: "j",
  调: "d",
  参: "c",
  累: "l",
  藏: "c",
  传: "c",
  还: "h",
  教: "j",
  为: "w",
  没: "m",
  说: "s",
  处: "c",
  正: "z",
  分: "f",
  当: "d",
  应: "y",
  结: "j",
  系: "x",
  数: "s",
  抢: "q",
  窃: "q",
  诈: "z",
  骗: "p",
};

let collator: Intl.Collator | null = null;
function getCollator(): Intl.Collator {
  if (!collator) collator = new Intl.Collator("zh-Hans-CN");
  return collator;
}

export function charInitial(ch: string): string {
  if (/[a-zA-Z0-9]/.test(ch)) return ch.toLowerCase();
  if (SPECIAL[ch]) return SPECIAL[ch];
  const code = ch.charCodeAt(0);
  if (code < 0x4e00 || code > 0x9fff) return "";
  const col = getCollator();
  if (col.compare(ch, BOUNDARIES[0][1]) < 0) return "";
  let lo = 0;
  let hi = BOUNDARIES.length - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (col.compare(ch, BOUNDARIES[mid][1]) >= 0) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return BOUNDARIES[best][0];
}

/** 将中文词组转换为拼音首字母串（如「假想防卫」→「jxfw」） */
export function pinyinInitials(text: string, maxChars = 24): string {
  let out = "";
  let count = 0;
  for (const ch of text) {
    if (count >= maxChars) break;
    const init = charInitial(ch);
    if (init) {
      out += init;
      count++;
    }
  }
  return out;
}

/** 判断 needle 是否为 haystack 的按序子序列（如「客规」匹配「客观归责」，「正犯后正犯」匹配「正犯背后的正犯」） */
export function isSubsequence(needle: string, haystack: string): boolean {
  if (!needle || needle.length > haystack.length) return false;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (haystack[j] === needle[i]) i++;
  }
  return i === needle.length;
}

/**
 * 综合检索打分（0 表示不命中）：
 * 精确前缀 > 标题包含 > 别名/元信息包含 > 拼音首字母匹配 > 汉字跨字模糊子序列
 */
export function scoreSearchMatch(
  entry: { t: string; m: string; a?: string; p?: string },
  rawQuery: string,
): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;
  const t = entry.t.toLowerCase();
  const m = entry.m.toLowerCase();
  const a = entry.a?.toLowerCase() ?? "";
  const p = entry.p ?? "";

  if (t === q) return 120;
  if (t.startsWith(q)) return 105;
  if (t.includes(q)) return 90;
  if (a && a.includes(q)) return 80;
  if (m.includes(q)) return 72;

  const asciiOnly = /^[a-z0-9]+$/.test(q);
  if (asciiOnly && p) {
    if (p.startsWith(q)) return 88;
    if (p.includes(q)) return 76;
    if (q.length >= 2 && isSubsequence(q, p)) return 62;
  }

  if (!asciiOnly && q.length >= 2) {
    const compactQ = q.replace(/\s+/g, "");
    if (isSubsequence(compactQ, t)) return 64;
    if (a && isSubsequence(compactQ, a)) return 56;
  }
  return 0;
}
