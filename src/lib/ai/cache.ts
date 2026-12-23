import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * AI 原始返回缓存：
 * - 本机 / 自建 Node 写入项目下的 .cache/ai（支持演示断网回放）；
 * - Netlify 等无服务器平台运行目录只读，自动回退到系统临时目录，保障热实例命中缓存。
 */
const DIR = process.env.NETLIFY ? path.join(os.tmpdir(), "fm-ai-cache") : path.join(process.cwd(), ".cache", "ai");

export function cacheKey(...parts: string[]): string {
  return createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 32);
}

export function readCache(key: string): unknown | undefined {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, `${key}.json`), "utf8"));
  } catch {
    return undefined;
  }
}

export function writeCache(key: string, value: unknown): void {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, `${key}.json`), JSON.stringify(value, null, 2));
  } catch {
    /* 缓存失败不影响主流程 */
  }
}
