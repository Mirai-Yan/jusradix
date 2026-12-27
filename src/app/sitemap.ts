import type { MetadataRoute } from "next";
import { getIndex } from "@/lib/content";

export const dynamic = "force-static";

const SITE = (process.env.URL || process.env.DEPLOY_PRIME_URL || "https://jusradix.netlify.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const { db } = getIndex();
  const now = new Date();
  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${SITE}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority,
  });

  return [
    entry("/", 1.0),
    entry("/roadmap/", 0.9),
    entry("/explore/", 0.9),
    entry("/system/", 0.9),
    entry("/schools/", 0.9),
    entry("/compare/", 0.9),
    entry("/ask/", 0.9),
    entry("/case/", 0.9),
    entry("/graph/", 0.85),
    entry("/concepts/", 0.85),
    entry("/crimes/", 0.85),
    entry("/lens/", 0.8),
    entry("/practice/", 0.8),
    entry("/spectrum/", 0.75),
    entry("/jurisdictions/", 0.75),
    entry("/scholars/", 0.75),
    entry("/about/", 0.5),
    ...db.concepts.map((c) => entry(`/concept/${c.id}/`, 0.8)),
    ...db.questions.map((q) => entry(`/question/${q.id}/`, 0.8)),
    ...db.crimes.map((c) => entry(`/crime/${c.id}/`, 0.7)),
    ...db.scholars.map((s) => entry(`/scholar/${s.id}/`, 0.65)),
    ...db.jurisdictions.map((j) => entry(`/jurisdiction/${j.id}/`, 0.7)),
    ...db.spectra.map((s) => entry(`/spectrum/${s.id}/`, 0.65)),
  ];
}
