import Link from "next/link";
import { notFound } from "next/navigation";
import EvolutionLanes from "@/components/EvolutionLanes";
import ExploreSubNav from "@/components/ExploreSubNav";
import Genealogy from "@/components/Genealogy";
import PrintButton from "@/components/PrintButton";
import { InlineRich } from "@/components/RichText";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import TocLayout from "@/components/TocLayout";
import { IconStar } from "@/components/icons";
import { JurDot, PageHeader, SectionTitle, StatusBadge } from "@/components/ui";
import { getIndex } from "@/lib/content";
import { EVENT_TYPE_LABEL } from "@/lib/schema";
import { genealogyData, toLaneEvents, workCitation } from "@/lib/view";

export const dynamicParams = false;

export function generateStaticParams() {
  return getIndex().db.jurisdictions.map((j) => ({ id: j.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getIndex().jurisdiction.get(id)?.name ?? "法域" };
}

export default async function JurisdictionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ix = getIndex();
  const j = ix.jurisdiction.get(id);
  if (!j) notFound();

  const allJurs = [...ix.db.jurisdictions].sort((a, b) => a.order - b.order);
  const own = ix.db.events.filter((e) => e.jurisdiction === id).sort((a, b) => a.year - b.year);
  const ownIds = new Set(own.map((e) => e.id));
  // 继受来源：本法域事件所派生自的、其他法域的事件
  const sources = new Map<string, { from: string; to: string }[]>();
  // 影响去向：其他法域中派生自本法域事件的事件
  const targets = new Map<string, { from: string; to: string }[]>();
  for (const e of ix.db.events) {
    for (const p of e.derivedFrom) {
      const pe = ix.event.get(p);
      if (!pe) continue;
      if (ownIds.has(e.id) && pe.jurisdiction !== id) {
        const l = sources.get(pe.jurisdiction) ?? [];
        l.push({ from: p, to: e.id });
        sources.set(pe.jurisdiction, l);
      }
      if (ownIds.has(p) && e.jurisdiction !== id) {
        const l = targets.get(e.jurisdiction) ?? [];
        l.push({ from: p, to: e.id });
        targets.set(e.jurisdiction, l);
      }
    }
  }
  const ctxIds = new Set([...sources.values()].flat().map((x) => x.from));
  const laneEvents = toLaneEvents(ix, [...own, ...[...ctxIds].map((x) => ix.event.get(x)!)], ctxIds);
  const scholars = ix.db.scholars.filter((s) => s.jurisdiction === id).sort((a, b) => (a.born ?? 3000) - (b.born ?? 3000));
  const works = ix.db.works.filter((w) => w.jurisdiction === id).sort((a, b) => a.year - b.year);

  // 本法域师承谱系（含跨法域直接导师，方便看清如德→日、德→台等留洋传承）
  const genIds = new Set<string>(scholars.map((s) => s.id));
  for (const s of scholars) {
    for (const t of s.teachers) genIds.add(t);
  }
  const gen = genealogyData(ix, genIds);
  const hasGenealogy = gen.edges.filter((e) => e.kind === "teacher").length > 0;

  const Flow = ({ map, dir }: { map: Map<string, { from: string; to: string }[]>; dir: "in" | "out" }) =>
    map.size === 0 ? (
      <p className="text-sm text-ink-3">{dir === "in" ? "没有收录来自其他法域的继受。" : "没有收录对其他法域的影响。"}</p>
    ) : (
      <ul className="space-y-3 text-sm">
        {[...map].map(([jid, links]) => (
          <li key={jid}>
            <div className="mb-1 flex items-center gap-2 font-semibold">
              <JurDot id={jid} />
              <Link href={`/jurisdiction/${jid}/`} className="hover:underline">
                {ix.jurisdiction.get(jid)?.name}
              </Link>
            </div>
            <ul className="space-y-1 pl-4 text-ink-2">
              {links.map((l) => {
                const fromEv = ix.event.get(l.from);
                const toEv = ix.event.get(l.to);
                if (!fromEv || !toEv) return null;
                return (
                  <li key={`${l.from}>${l.to}`}>
                    <Link
                      href={fromEv.jurisdiction === id ? `#${fromEv.id}` : `/jurisdiction/${fromEv.jurisdiction}/#${fromEv.id}`}
                      className="hover:text-ink hover:underline"
                    >
                      <span className="tabular-nums text-ink-3">{fromEv.year}</span> {fromEv.title}
                    </Link>
                    <span className="mx-1.5 text-ink-3">→</span>
                    <Link
                      href={toEv.jurisdiction === id ? `#${toEv.id}` : `/jurisdiction/${toEv.jurisdiction}/#${toEv.id}`}
                      className="hover:text-ink hover:underline"
                    >
                      <span className="tabular-nums text-ink-3">{toEv.year}</span> {toEv.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    );

  const toc = [
    { id: "evolution", label: "学说演变" },
    { id: "flows", label: "继受来源与影响去向" },
    ...(hasGenealogy ? [{ id: "genealogy", label: "本法域师承谱系" }] : []),
    { id: "events", label: "演化事件" },
    { id: "people", label: "学者与文献" },
  ];

  return (
    <div className="space-y-2">
      <ExploreSubNav />
      <SchoolsSubNav />

      {/* 六法域一键横向切换 */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs" role="navigation" aria-label="切换法域">
        <span className="text-ink-3">切换法域</span>
        <div className="glass-pill inline-flex flex-wrap items-center gap-0.5 rounded-full p-1">
          {allJurs.map((item) => {
            const active = item.id === id;
            return (
              <Link
                key={item.id}
                href={`/jurisdiction/${item.id}/`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors ${
                  active ? "pill-active" : "text-ink-2 hover:text-ink"
                }`}
              >
                <JurDot id={item.id} size={7} />
                {item.name}
              </Link>
            );
          })}
        </div>
      </div>

      <TocLayout items={toc}>
        <PageHeader
          eyebrow={
            <span className="inline-flex items-center gap-2">
              <JurDot id={id} /> {j.tradition === "common" ? "英美法系" : "大陆法系"}
            </span>
          }
          title={j.name}
        >
          <p className="max-w-3xl text-ink-2">{j.summary}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2.5 font-mono text-xs tabular-nums text-ink-3">
            <span>{scholars.length} 位学者</span>
            <span aria-hidden className="inline-block h-3 w-px bg-border-2" />
            <span>{works.length} 部文献</span>
            <span aria-hidden className="inline-block h-3 w-px bg-border-2" />
            <span>{own.length} 条演化事件</span>
            <span aria-hidden className="inline-block h-3 w-px bg-border-2" />
            <PrintButton />
          </div>
        </PageHeader>

        <section id="evolution" className="mb-10">
          <SectionTitle sub="本法域的事件，以及它们所继受的其他法域事件（淡色）">学说演变</SectionTitle>
          <EvolutionLanes events={laneEvents} jurisdictions={ix.db.jurisdictions} />
        </section>

        <section id="flows" className="mb-10 grid gap-8 md:grid-cols-2">
          <div>
            <SectionTitle sub="本法域的学说从哪里来，点击任意事件可直达详情">继受来源</SectionTitle>
            <Flow map={sources} dir="in" />
          </div>
          <div>
            <SectionTitle sub="本法域的学说影响了哪里，点击任意事件可直达详情">影响去向</SectionTitle>
            <Flow map={targets} dir="out" />
          </div>
        </section>

        {hasGenealogy && (
          <section id="genealogy" className="mb-10">
            <SectionTitle sub="实线箭头表示正式师承（含跨法域留学导师），虚线表示学术影响；点任意节点打开学者页">
              {j.name}师承谱系
            </SectionTitle>
            <Genealogy scholars={gen.scholars} edges={gen.edges} theories={gen.theories} jurisdictions={ix.db.jurisdictions} />
          </section>
        )}

        <section id="events" className="mb-10">
          <SectionTitle>演化事件</SectionTitle>
          <ol className="space-y-3">
            {own.map((e) => (
              <li key={e.id} id={e.id} data-toc-target className="card p-4">
                <div className="flex flex-wrap items-center gap-y-1 text-xs text-ink-3">
                  <span className="font-mono tabular-nums text-ink-2">
                    {e.year}
                    {e.circa ? "（约）" : ""}
                  </span>
                  <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                  <span>
                    {e.originOf ? (
                      <span className="inline-flex items-center gap-1 text-accent-ink">
                        <IconStar size={12} filled />
                        起点
                      </span>
                    ) : (
                      EVENT_TYPE_LABEL[e.type]
                    )}
                  </span>
                  {e.concepts.length > 0 && (
                    <span aria-hidden className="mx-2 inline-block h-3 w-px bg-border-2" />
                  )}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {e.concepts.map((c) => (
                      <Link key={c} href={`/concept/${c}/?tab=trace`} className="chip hover:bg-surface-2">
                        {ix.concept.get(c)?.name}
                      </Link>
                    ))}
                  </div>
                  <span className="ml-2">
                    <StatusBadge item={e} compact />
                  </span>
                </div>
                <div className="mt-1 font-serif font-bold">{e.title}</div>
                {e.description && (
                  <p className="prose-cn mt-1 text-sm text-ink-2">
                    <InlineRich text={e.description} ix={ix} />
                  </p>
                )}
                {e.works.length > 0 && <p className="mt-1 text-xs text-ink-3">文献：{e.works.map((w) => workCitation(ix, w)).join("；")}</p>}
              </li>
            ))}
          </ol>
        </section>

        <section id="people" className="grid gap-8 md:grid-cols-2">
          <div>
            <SectionTitle sub={`${scholars.length} 位代表学者`}>学者</SectionTitle>
            <ul className="space-y-1.5 text-sm">
              {scholars.map((s) => {
                const teacherNames = s.teachers.map((tid) => ix.scholar.get(tid)?.name).filter(Boolean);
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-y-0.5">
                    <Link href={`/scholar/${s.id}/`} className="link font-serif font-medium">
                      {s.name}
                    </Link>
                    {s.nameOriginal && s.nameOriginal !== s.name && (
                      <>
                        <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                        <span className="text-xs text-ink-3">{s.nameOriginal}</span>
                      </>
                    )}
                    {s.born && (
                      <>
                        <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                        <span className="font-mono text-xs tabular-nums text-ink-3">{s.born}–{s.died ?? ""}</span>
                      </>
                    )}
                    {teacherNames.length > 0 && (
                      <>
                        <span aria-hidden className="mx-2 inline-block h-2.5 w-px bg-border-2" />
                        <span className="text-xs text-ink-3">师从 {teacherNames.join("、")}</span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <SectionTitle sub={`${works.length} 部代表著作与文献`}>文献</SectionTitle>
            <ul className="space-y-1.5 text-sm text-ink-2">
              {works.map((w) => (
                <li key={w.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span>{workCitation(ix, w.id)}</span>
                  {w.url && (
                    <a href={w.url} target="_blank" rel="noreferrer" className="link text-xs">
                      {w.urlLabel ?? "书目"} ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </TocLayout>
    </div>
  );
}
