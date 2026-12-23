import CaseClient from "@/components/CaseClient";
import { PageHeader } from "@/components/ui";
import { loadDemoCases } from "@/lib/ai/analyze";
import { makeBundle } from "@/lib/bundle";
import { getIndex } from "@/lib/content";

export const metadata = {
  title: "案例分析",
  description: "用自己的话写下案情，AI 帮你理清争点，各家学说的结论和理由全部取自知识库。",
};

export default function CasePage() {
  const all = loadDemoCases();
  const demos = all.filter((d) => !d.sample).map(({ id, title, text }) => ({ id, title, text }));
  const sample = all.find((d) => d.sample);
  return (
    <>
      <PageHeader title="案情剖析">
        <p className="max-w-2xl text-sm text-ink-2">
          AI 帮你理清事实与争点，各家学说的结论和推演全部取自知识库。
        </p>
      </PageHeader>
      <CaseClient bundle={makeBundle(getIndex())} demos={demos} sample={sample && { id: sample.id, title: sample.title, text: sample.text }} />
    </>
  );
}
