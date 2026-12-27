import Link from "next/link";
import ExploreSubNav from "@/components/ExploreSubNav";
import StarMap from "@/components/StarMap";
import { getIndex } from "@/lib/content";
import { starGraph } from "@/lib/starmap";

export const metadata = {
  title: "概念关系图",
  description: "以关系图方式呈现刑法概念的上下位层级与跨法系对应关系。",
};

export default function GraphPage() {
  const { nodes, links } = starGraph(getIndex());
  return (
    <div className="pt-2">
      <ExploreSubNav />
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-normal sm:text-[28px]">概念关系图</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-2">
            每个节点是一个刑法概念，连线指向它影响到的下游问题。鼠标移上去看上下游关联，点任意节点查看详情。
          </p>
        </div>
        <div className="glass-pill inline-flex items-center gap-0.5 rounded-full p-1 text-xs" role="navigation" aria-label="总论视图切换">
          <Link href="/explore/" className="rounded-full px-3 py-1 text-ink-2 hover:text-ink">
            列表
          </Link>
          <Link href="/system/" className="rounded-full px-3 py-1 text-ink-2 hover:text-ink">
            阶层树
          </Link>
          <Link href="/graph/" aria-current="page" className="pill-active rounded-full px-3 py-1">
            关系图
          </Link>
        </div>
      </header>
      <StarMap nodes={nodes} links={links} />
    </div>
  );
}
