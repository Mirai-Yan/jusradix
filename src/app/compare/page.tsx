import type { Metadata } from "next";
import CompareClient from "@/components/CompareClient";
import ExploreSubNav from "@/components/ExploreSubNav";
import PrintButton from "@/components/PrintButton";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import { COMPARE_MATRIX } from "@/lib/compare-matrix";

const COUNT = COMPARE_MATRIX.length;

export const metadata: Metadata = {
  title: "六法域对照",
  description: `横向对照中国大陆、德国、日本、台湾地区、英格兰与美国在 ${COUNT} 项核心刑法制度上的法条、判例与通说立场。`,
};

export default function ComparePage() {
  return (
    <div className="space-y-6">
      <ExploreSubNav />
      <SchoolsSubNav />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-serif text-3xl font-normal leading-tight text-ink sm:text-[34px]">
            六法域核心制度对照
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-2">
            把中国大陆、德国、日本、台湾地区、英格兰与美国在 {COUNT} 项刑法核心问题上的法条依据、代表判例与通说立场放在同一屏对照。
          </p>
        </div>
        <PrintButton />
      </header>
      <CompareClient />
    </div>
  );
}
