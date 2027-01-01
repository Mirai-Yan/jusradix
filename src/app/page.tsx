import Link from "next/link";
import HomeContinueBanner from "@/components/HomeContinueBanner";
import HomeDirectory, { type DirectoryGroup } from "@/components/HomeDirectory";
import { getIndex } from "@/lib/content";
import { EXAMPLES } from "@/lib/examples";
import { WIKI_RE } from "@/lib/graph";
import { buildRoadmapSequence } from "@/lib/roadmap";
import { AREA_LABEL, AREA_ORDER } from "@/lib/schema";

const plain = (ix: ReturnType<typeof getIndex>, s?: string) =>
  (s ?? "").replace(WIKI_RE, (_m, kind, id, label) => {
    if (label) return label;
    if (kind === "concept") return ix.concept.get(id)?.name ?? id;
    if (kind === "scholar") return ix.scholar.get(id)?.name ?? id;
    if (kind === "theory") return ix.theory.get(id)?.name ?? id;
    if (kind === "crime") return ix.crime.get(id)?.name ?? id;
    return id;
  });

export default function Home() {
  const ix = getIndex();
  const { db } = ix;

  const groups: DirectoryGroup[] = AREA_ORDER.filter((a) => db.concepts.some((c) => c.area === a)).map((a) => ({
    area: a,
    label: AREA_LABEL[a],
    items: db.concepts
      .filter((c) => c.area === a)
      .sort((x, y) => (x.kind === y.kind ? 0 : x.kind === "foundation" ? -1 : 1))
      .map((c) => ({
        id: c.id,
        name: c.name,
        foundation: c.kind === "foundation",
        questionCount: ix.questionsOfConcept.get(c.id)?.length ?? 0,
        summary: plain(ix, c.summary),
      })),
  }));

  const orderedConcepts = buildRoadmapSequence(
    db.concepts,
    (cid) => ix.questionsOfConcept.get(cid)?.length ?? 0,
  ).map((c) => ({ id: c.id, name: c.name }));

  return (
    <div>
      {/* 首屏：刻本大标题 + 玻璃追问框 */}
      <section className="border-b border-border pb-14 pt-10 sm:pb-18 sm:pt-14">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl font-normal leading-[1.35] sm:text-[42px]">
            任何一个刑法问题，
            <br />
            都有它的先决问题。
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-2">
            顺着具体争议，一路追到各家学说的根本分歧。
          </p>

          <form action="/ask/" method="get" className="glass-search mt-8 flex items-center gap-3 rounded-2xl px-4 py-2.5">
            <svg width="17" height="17" viewBox="0 0 16 16" fill="none" className="shrink-0 text-ink-3" aria-hidden>
              <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.45" />
              <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
            </svg>
            <label htmlFor="home-q" className="sr-only">
              输入一个刑法问题
            </label>
            <input
              id="home-q"
              name="q"
              type="text"
              autoComplete="off"
              placeholder="搜一个争点、专题、罪名或学者，比如偶然防卫"
              className="bare-input min-w-0 flex-1 font-serif text-base text-ink placeholder:text-ink-3 sm:text-[17px]"
            />
            <button type="submit" className="btn btn-primary shrink-0 !rounded-xl !px-4 !py-1.5">
              追问
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-3">
            <span className="mr-1">常问</span>
            {EXAMPLES.slice(0, 3).map((e) => (
              <a
                key={e}
                href={`/ask/?q=${encodeURIComponent(e)}`}
                className="glass-pill rounded-full px-3 py-1 text-ink-2 hover:text-ink"
              >
                {e}
              </a>
            ))}
            <Link href="/case/" className="ml-1 text-accent-ink hover:underline underline-offset-4">
              或剖一段案情
            </Link>
          </div>
        </div>
      </section>

      {/* 四个核心入口：循序 / 专题 / 追问 / 检验 */}
      <section className="border-b border-border py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-border">
          <Link href="/roadmap/" className="group block lg:pr-6">
            <div className="mb-2 font-mono text-xs tabular-nums text-ink-3">01</div>
            <div className="font-serif text-xl font-normal group-hover:underline underline-offset-4">循序</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              从零开始按五个部分学完，把刑法总论和分则理顺。
            </p>
          </Link>
          <Link href="/explore/" className="group block lg:px-6">
            <div className="mb-2 font-mono text-xs tabular-nums text-ink-3">02</div>
            <div className="font-serif text-xl font-normal group-hover:underline underline-offset-4">专题</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              随时打开 {db.concepts.length} 个总论专题、{db.crimes.length} 个分则罪名，或对照不同学派与法域。
            </p>
          </Link>
          <Link href="/ask/" className="group block lg:px-6">
            <div className="mb-2 font-mono text-xs tabular-nums text-ink-3">03</div>
            <div className="font-serif text-xl font-normal group-hover:underline underline-offset-4">追问</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              遇到问题或案例随时提问，向上查清先决争点，看各家学说怎么答。
            </p>
          </Link>
          <Link href="/practice/" className="group block lg:pl-6">
            <div className="mb-2 font-mono text-xs tabular-nums text-ink-3">04</div>
            <div className="font-serif text-xl font-normal group-hover:underline underline-offset-4">检验</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              按记忆曲线和薄弱章节出题自测，检查是不是真的学会了。
            </p>
          </Link>
        </div>
      </section>

      <HomeContinueBanner orderedConcepts={orderedConcepts} />

      {/* 按卷翻阅目录：保留高效直达，去掉多余底栏重复 */}
      <section className="py-12">
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="section-title">按卷翻阅</h2>
            <p className="mt-1 text-xs text-ink-3">点左侧分卷，每次只看一章</p>
          </div>
          <div className="flex flex-wrap items-center gap-y-1 font-mono text-xs tabular-nums text-ink-3">
            <span>{db.concepts.length} 专题</span>
            <span aria-hidden className="mx-2.5 inline-block h-3 w-px bg-border-2" />
            <span>{db.questions.length} 问题</span>
            <span aria-hidden className="mx-2.5 inline-block h-3 w-px bg-border-2" />
            <span>{db.crimes.length} 罪名</span>
            <span aria-hidden className="mx-3 inline-block h-3 w-px bg-border" />
            <Link href="/system/" className="font-sans text-ink-2 hover:text-ink hover:underline">
              阶层知识树 →
            </Link>
            <span aria-hidden className="mx-2.5 inline-block h-3 w-px bg-border-2" />
            <Link href="/explore/" className="font-sans text-ink-2 hover:text-ink hover:underline">
              更多视图 →
            </Link>
          </div>
        </div>
        <HomeDirectory groups={groups} />
      </section>
    </div>
  );
}
