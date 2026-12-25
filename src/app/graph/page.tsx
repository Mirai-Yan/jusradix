import ExploreSubNav from "@/components/ExploreSubNav";
import StarMap from "@/components/StarMap";
import { getIndex } from "@/lib/content";
import { starGraph } from "@/lib/starmap";

export const metadata = {
  title: "繁星图",
  description: "以星图方式呈现刑法概念的上下位层级与跨法系对应关系。",
};

export default function GraphPage() {
  const { nodes, links } = starGraph(getIndex());
  return (
    <div className="pt-2">
      <ExploreSubNav />
      <header className="mb-5">
        <h1 className="font-serif text-2xl font-bold sm:text-[28px]">繁星图</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-2">
          每颗星是一个概念，连线指向它影响到的下游问题。鼠标移上去看上下游流向，点任意一颗星查看详情。
        </p>
      </header>
      <StarMap nodes={nodes} links={links} />
    </div>
  );
}
