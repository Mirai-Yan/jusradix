import { Suspense } from "react";
import AskClient from "@/components/AskClient";
import AskModeSwitch from "@/components/AskModeSwitch";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "追问" };

export default function AskPage() {
  return (
    <>
      <AskModeSwitch />
      <PageHeader title="提出一个问题，向上追到根据论">
        <p className="max-w-2xl text-sm text-ink-2">
          输入一个争点或疑问，展开先决根系并对照各家学说；库里找不到时直接交给 AI 溯源解答。
        </p>
      </PageHeader>
      <Suspense fallback={<p className="text-ink-3">加载中…</p>}>
        <AskClient />
      </Suspense>
    </>
  );
}
