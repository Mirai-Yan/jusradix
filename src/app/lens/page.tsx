import { Suspense } from "react";
import ExploreSubNav from "@/components/ExploreSubNav";
import LensClient from "@/components/LensClient";
import SchoolsSubNav from "@/components/SchoolsSubNav";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "按学说推演" };

export default function LensPage() {
  return (
    <>
      <ExploreSubNav />
      <SchoolsSubNav />
      <PageHeader title="选定一种学说，看它在不同问题上如何推演">
        <p className="text-ink-2">
          同一种违法观或学说前提，会在偶然防卫、不能犯、过失犯、共犯等问题上推出一连串结论。这里把这些结论和推演步骤摆在一起，并标出阵营内部的分歧和持不同见解的学者。
        </p>
      </PageHeader>
      <Suspense fallback={<p className="text-ink-3">加载中…</p>}>
        <LensClient />
      </Suspense>
    </>
  );
}
