import type { Metadata } from "next";
import CompareClient from "@/components/CompareClient";
import ExploreSubNav from "@/components/ExploreSubNav";

export const metadata: Metadata = {
  title: "六法域同题对照 — 法脉 刑法学",
  description: "一屏横向对照中国大陆、德国、日本、台湾地区、英格兰与美国在 18 项核心刑法教义学制度上的现行法条、判例基准与通说立场。",
};

export default function ComparePage() {
  return (
    <div className="space-y-8">
      <ExploreSubNav />
      <header className="max-w-3xl">
        <div className="text-xs text-ink-3">比较刑法同屏视野</div>
        <h1 className="mt-2 font-serif text-3xl font-bold leading-tight text-ink sm:text-[34px]">
          六法域同题横向对照矩阵
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
          精选 18 项最能体现法系分水岭的刑法教义学制度，横向并排中国大陆、德国、日本、台湾地区、英格兰与美国的法条依据、里程碑判例与通说立场。
        </p>
      </header>
      <CompareClient />
    </div>
  );
}
