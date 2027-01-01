import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import {
  ContentFileSchema,
  DB_KEYS,
  emptyDb,
  type CrimeSupplement,
  type Db,
  type QuestionSupplement,
  type ScholarSupplement,
  type WorkSupplement,
} from "./schema";

export type LoadIssue = { file: string; message: string };

export type LoadResult = {
  db: Db;
  issues: LoadIssue[];
  /** entityKey → 相对文件路径，供审核台显示 */
  locations: Record<string, string>;
};

/** 给每条实体一个稳定键，供审核台和 validator 报错使用 */
export function entityKey(kind: (typeof DB_KEYS)[number], item: unknown): string {
  const o = item as Record<string, unknown>;
  switch (kind) {
    case "prerequisites":
      return `prerequisites:${o.question}<-${o.requires}`;
    case "positions":
      return `positions:${o.theory}@${o.question}`;
    case "scholarPositions":
      return `scholarPositions:${o.scholar}@${o.question}`;
    case "relations":
      return `relations:${o.from}-${o.type}-${o.to}`;
    case "scholarWiki":
      return `scholarWiki:${o.scholar}`;
    default:
      return `${kind}:${o.id}`;
  }
}

export function parseContentFiles(
  files: { path: string; text: string }[],
): LoadResult {
  const db = emptyDb();
  const issues: LoadIssue[] = [];
  const locations: Record<string, string> = {};
  const supplements: { file: string; item: CrimeSupplement }[] = [];
  const scholarSups: { file: string; item: ScholarSupplement }[] = [];
  const workSups: { file: string; item: WorkSupplement }[] = [];
  const questionSups: { file: string; item: QuestionSupplement }[] = [];

  for (const f of files) {
    let raw: unknown;
    try {
      raw = yaml.load(f.text);
    } catch (e) {
      issues.push({ file: f.path, message: `YAML 解析失败：${(e as Error).message}` });
      continue;
    }
    if (raw == null) continue;

    const parsed = ContentFileSchema.safeParse(raw);
    if (!parsed.success) {
      for (const iss of parsed.error.issues) {
        issues.push({ file: f.path, message: `${iss.path.join(".")}: ${iss.message}` });
      }
      continue;
    }

    for (const key of DB_KEYS) {
      const arr = parsed.data[key];
      if (!arr) continue;
      for (const item of arr) {
        (db[key] as unknown[]).push(item);
        locations[entityKey(key, item)] = f.path;
      }
    }

    if (parsed.data.crimeSupplements) {
      for (const item of parsed.data.crimeSupplements) {
        supplements.push({ file: f.path, item });
      }
    }
    if (parsed.data.scholarSupplements) {
      for (const item of parsed.data.scholarSupplements) {
        scholarSups.push({ file: f.path, item });
      }
    }
    if (parsed.data.workSupplements) {
      for (const item of parsed.data.workSupplements) {
        workSups.push({ file: f.path, item });
      }
    }
    if (parsed.data.questionSupplements) {
      for (const item of parsed.data.questionSupplements) {
        questionSups.push({ file: f.path, item });
      }
    }
  }

  if (supplements.length > 0) {
    const crimeById = new Map(db.crimes.map((c) => [c.id, c]));
    for (const { file, item } of supplements) {
      const target = crimeById.get(item.crime);
      if (!target) {
        issues.push({ file, message: `crimeSupplements 引用了不存在的罪名「${item.crime}」` });
        continue;
      }
      if (item.article) target.article = item.article;
      if (item.statuteText) target.statuteText = item.statuteText;
      if (item.statuteNote) target.statuteNote = item.statuteNote;
      if (item.practiceStance) target.practiceStance = item.practiceStance;
      if (item.legalInterest) target.legalInterest = item.legalInterest;
      if (item.elements && item.elements.length > 0) target.elements = item.elements;
      if (item.issues && item.issues.length > 0) {
        target.issues = [...new Set([...target.issues, ...item.issues])];
      }
      if (item.related && item.related.length > 0) {
        const seenRel = new Set(target.related.map((r) => r.crime));
        for (const rel of item.related) {
          if (rel.crime !== target.id && !seenRel.has(rel.crime)) {
            target.related.push(rel);
            seenRel.add(rel.crime);
          }
        }
      }
      if (item.interpretations.length > 0) {
        const seen = new Set(target.interpretations.map((x) => `${x.title}|${x.docNo ?? ""}`));
        for (const doc of item.interpretations) {
          const k = `${doc.title}|${doc.docNo ?? ""}`;
          if (!seen.has(k)) {
            target.interpretations.push(doc);
            seen.add(k);
          }
        }
      }
      if (item.disputes.length > 0) {
        const seen = new Set(target.disputes.map((d) => d.title));
        for (const d of item.disputes) {
          if (!seen.has(d.title)) {
            target.disputes.push(d);
            seen.add(d.title);
          }
        }
      }
    }
  }

  if (scholarSups.length > 0) {
    const scholarById = new Map(db.scholars.map((s) => [s.id, s]));
    for (const { file, item } of scholarSups) {
      const target = scholarById.get(item.scholar);
      if (!target) {
        issues.push({ file, message: `scholarSupplements 引用了不存在的学者「${item.scholar}」` });
        continue;
      }
      if (item.nameOriginal) target.nameOriginal = item.nameOriginal;
      if (item.born !== undefined) target.born = item.born;
      if (item.died !== undefined) target.died = item.died;
      if (item.bio) target.bio = item.bio;
      if (item.affiliations && item.affiliations.length > 0) {
        target.affiliations = [...new Set([...target.affiliations, ...item.affiliations])];
      }
      if (item.teachers && item.teachers.length > 0) {
        target.teachers = [...new Set([...target.teachers, ...item.teachers])];
      }
      if (item.influencedBy && item.influencedBy.length > 0) {
        target.influencedBy = [...new Set([...target.influencedBy, ...item.influencedBy])];
      }
      if (item.links.length > 0) {
        const seen = new Set(target.links.map((l) => l.url));
        for (const l of item.links) {
          if (!seen.has(l.url)) {
            target.links.push(l);
            seen.add(l.url);
          }
        }
      }
    }
  }

  if (workSups.length > 0) {
    const workById = new Map(db.works.map((w) => [w.id, w]));
    for (const { file, item } of workSups) {
      const target = workById.get(item.work);
      if (!target) {
        issues.push({ file, message: `workSupplements 引用了不存在的文献「${item.work}」` });
        continue;
      }
      if (item.url) target.url = item.url;
      if (item.urlLabel) target.urlLabel = item.urlLabel;
    }
  }

  if (questionSups.length > 0) {
    const questionById = new Map(db.questions.map((q) => [q.id, q]));
    for (const { file, item } of questionSups) {
      const target = questionById.get(item.question);
      if (!target) {
        issues.push({ file, message: `questionSupplements 引用了不存在的问题「${item.question}」` });
        continue;
      }
      if (item.summary && (!target.summary || !target.summary.trim())) {
        target.summary = item.summary;
      }
      if (item.answerSummaries) {
        const ansById = new Map(target.answers.map((a) => [a.id, a]));
        for (const [aid, text] of Object.entries(item.answerSummaries)) {
          const ans = ansById.get(aid);
          if (!ans) {
            issues.push({
              file,
              message: `questionSupplements 引用了问题「${item.question}」中不存在的答案「${aid}」`,
            });
            continue;
          }
          if (!ans.summary || !ans.summary.trim()) {
            ans.summary = text;
          }
        }
      }
    }
  }

  return { db, issues, locations };
}

/** 递归读取内容目录；以 `_` 开头的目录（如 `_inbox`）默认跳过 */
export function readContentDir(
  dir: string,
  opts: { includeUnderscored?: boolean } = {},
): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = [];
  const walk = (d: string) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.startsWith("_") && !opts.includeUnderscored) continue;
        walk(full);
      } else if (/\.ya?ml$/.test(entry.name)) {
        out.push({ path: path.relative(path.dirname(dir), full), text: fs.readFileSync(full, "utf8") });
      }
    }
  };
  walk(dir);
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

export function loadContent(dir: string): LoadResult {
  return parseContentFiles(readContentDir(dir));
}
