import Link from "next/link";
import HomeDirectory, { type DirectoryGroup } from "@/components/HomeDirectory";
import { JurDot } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { EXAMPLES } from "@/lib/examples";
import { WIKI_RE } from "@/lib/graph";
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
  const jurs = [...db.jurisdictions].sort((a, b) => a.order - b.order);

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

  return (
    <div>
      {/* 首屏：极简留白 + 底线提问框 */}
      <section className="border-b border-border pb-16 pt-10 sm:pb-20 sm:pt-16">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl font-bold leading-[1.3] sm:text-[40px]">
            任何一个刑法问题，
            <br />
            都有它的先决问题。
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-2">
            顺着具体争议，一路追到各家学说的根本分歧。
          </p>

          <form action="/ask/" method="get" className="glass-search mt-9 flex items-center gap-3 rounded-2xl px-4 py-2.5">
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
              placeholder="搜一个问题、罪名或学者，比如偶然防卫"
              className="bare-input min-w-0 flex-1 font-serif text-base text-ink placeholder:text-ink-3 sm:text-[17px]"
            />
            <button type="submit" className="btn btn-primary shrink-0 !rounded-xl !px-4 !py-1.5">
              追问
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-3">
            <span className="mr-1">常问</span>
            {EXAMPLES.slice(0, 4).map((e) => (
              <a
                key={e}
                href={`/ask/?q=${encodeURIComponent(e)}`}
                className="glass-pill rounded-full px-3 py-1 text-ink-2 hover:text-ink"
              >
                {e}
              </a>
            ))}
            <a href="/case/" className="ml-1 text-accent-ink hover:underline underline-offset-4">
              分析一段案情
            </a>
            <Link href="/roadmap/" className="ml-1 text-accent-ink hover:underline underline-offset-4">
              五阶大师路线
            </Link>
            <Link href="/compare/" className="ml-1 text-accent-ink hover:underline underline-offset-4">
              六法域横向对照
            </Link>
          </div>
        </div>
      </section>

      {/* 三条核心学习路径：细线分隔，去卡片堆砌 */}
      <section className="border-b border-border py-12">
        <div className="grid gap-8 md:grid-cols-3 md:divide-x md:divide-border">
          <Link href="/ask/" className="group block md:pr-6">
            <div className="mb-2 font-mono text-xs tabular-nums text-accent-ink">01</div>
            <div className="font-serif text-lg font-semibold group-hover:underline underline-offset-4">顺着先决链往下读</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              先在最根本的立场上表态，再看具体案件的结论怎么一步步推出来。
            </p>
          </Link>
          <Link href="/graph/" className="group block md:px-6">
            <div className="mb-2 font-mono text-xs tabular-nums text-accent-ink">02</div>
            <div className="font-serif text-lg font-semibold group-hover:underline underline-offset-4">在繁星图里看全貌</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              {db.concepts.length} 个刑法概念聚成星群，一眼看清谁是上位起点、谁牵动谁。
            </p>
          </Link>
          <Link href="/case/" className="group block md:pl-6">
            <div className="mb-2 font-mono text-xs tabular-nums text-accent-ink">03</div>
            <div className="font-serif text-lg font-semibold group-hover:underline underline-offset-4">拿一段案情来解剖</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              用大白话写下经过，系统帮你理出争点并对照各家学说。
            </p>
          </Link>
        </div>
      </section>

      {/* 按体系翻阅：期刊目录式排版，取代 74 个芯片墙 */}
      <section className="border-b border-border py-12">
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="section-title">按体系翻阅</h2>
            <p className="mt-1 text-xs text-ink-3">点左侧分卷，每次只看一章</p>
          </div>
          <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-ink-3">
            <span>{db.concepts.length} 专题</span>
            <span>{db.questions.length} 问题</span>
            <span>{db.crimes.length} 罪名</span>
          </div>
        </div>
        <HomeDirectory groups={groups} />
      </section>

      {/* 六个法域极简横条 */}
      <section className="py-10">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-base font-semibold">六个法域</h2>
          <Link href="/jurisdictions/" className="text-xs text-ink-3 hover:text-ink hover:underline">
            看全部学说演变与继受关系
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
          {jurs.map((j) => {
            const sc = db.scholars.filter((s) => s.jurisdiction === j.id).length;
            return (
              <Link key={j.id} href={`/jurisdiction/${j.id}/`} className="group flex items-center gap-2 py-1">
                <JurDot id={j.id} size={8} />
                <span className="font-serif group-hover:underline underline-offset-4">{j.name}</span>
                <span className="ml-auto font-mono text-xs tabular-nums text-ink-3">{sc}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
