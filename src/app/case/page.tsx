import AskModeSwitch from "@/components/AskModeSwitch";
import CaseClient from "@/components/CaseClient";
import { PageHeader } from "@/components/ui";
import { loadDemoCases } from "@/lib/ai/analyze";

export const metadata = {
  title: "案情剖析",
  description: "用自己的话写下案情，AI 帮你理清争点，各家学说的结论和理由全部取自知识库。",
};

export default function CasePage() {
  const all = loadDemoCases();
  const demos = all.filter((d) => !d.sample).map(({ id, title, text }) => ({ id, title, text }));
  const sample = all.find((d) => d.sample);
  return (
    <>
      <AskModeSwitch />
      <PageHeader title="写下案情，理清争点与各家立场">
        <p className="max-w-2xl text-sm text-ink-2">
          用大白话描述经过，系统拆解关键争点并调取知识库中的学说推演逐一对照。
        </p>
      </PageHeader>
      <CaseClient demos={demos} sample={sample && { id: sample.id, title: sample.title, text: sample.text }} />
    </>
  );
}
