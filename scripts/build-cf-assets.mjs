/**
 * 将 Next.js 构建生成的 789 个静态页面、RSC 载荷、静态资源与 public/
 * 打包为可直接托管到 Cloudflare Workers Static Assets 的 `.cf-assets/` 目录。
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, ".next", "server", "app");
const STATIC_DIR = path.join(ROOT, ".next", "static");
const PUBLIC_DIR = path.join(ROOT, "public");
const OUT = path.join(ROOT, ".cf-assets");

if (!existsSync(APP_DIR) || !existsSync(STATIC_DIR)) {
  console.error("缺少 .next 构建产物，请先运行 FM_ONLINE_DEMO=1 npm run build");
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

let htmlCount = 0;
let rscCount = 0;
let bodyCount = 0;

function ensureDir(p) {
  mkdirSync(path.dirname(p), { recursive: true });
}

function walkApp(dir, rel = "") {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    const subRel = rel ? `${rel}/${entry}` : entry;

    if (st.isDirectory()) {
      // 跳过服务端 API 与 Next 内部目录
      if (!rel && (entry === "api" || entry.startsWith("_"))) continue;
      walkApp(full, subRel);
      continue;
    }

    if (entry.endsWith(".html")) {
      const base = subRel.slice(0, -".html".length);
      if (base === "index") {
        const dest = path.join(OUT, "index.html");
        ensureDir(dest);
        cpSync(full, dest);
      } else if (base === "_not-found") {
        const dest = path.join(OUT, "404.html");
        ensureDir(dest);
        cpSync(full, dest);
      } else {
        const dest = path.join(OUT, base, "index.html");
        ensureDir(dest);
        cpSync(full, dest);
      }
      htmlCount++;
      continue;
    }

    if (entry.endsWith(".rsc")) {
      const base = subRel.slice(0, -".rsc".length);
      if (base === "_not-found") continue;
      const dest = path.join(OUT, "__rsc", `${base}.rsc`);
      ensureDir(dest);
      cpSync(full, dest);
      rscCount++;
      continue;
    }

    if (entry.endsWith(".body")) {
      const base = subRel.slice(0, -".body".length);
      const dest = path.join(OUT, base);
      ensureDir(dest);
      cpSync(full, dest);
      bodyCount++;
    }
  }
}

walkApp(APP_DIR);

// 复制 /_next/static/*
cpSync(STATIC_DIR, path.join(OUT, "_next", "static"), { recursive: true });

// 复制 public/*（不覆盖已生成的同名文件）
if (existsSync(PUBLIC_DIR)) {
  cpSync(PUBLIC_DIR, OUT, { recursive: true, force: false });
}

// 写入 Cloudflare Static Assets 缓存与安全响应头
const headersTxt = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cache-Control: public, max-age=0, must-revalidate

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/bundle.json
  Cache-Control: public, max-age=300, stale-while-revalidate=3600

/search-index.json
  Cache-Control: public, max-age=300, stale-while-revalidate=3600

/sw.js
  Cache-Control: no-cache, no-store, must-revalidate
`;
writeFileSync(path.join(OUT, "_headers"), headersTxt, "utf8");

console.log(`Cloudflare 静态资产打包完成：${htmlCount} HTML · ${rscCount} RSC · ${bodyCount} 路由文件 → .cf-assets/`);
