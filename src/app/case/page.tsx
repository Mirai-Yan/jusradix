import AskModeSwitch from "@/components/AskModeSwitch";
import CaseClient from "@/components/CaseClient";
import { PageHeader } from "@/components/ui";
import { loadDemoCases } from "@/lib/ai/analyze";
import { validateCaseResult } from "@/lib/ai/schemas";
import { getIndex } from "@/lib/content";

export const metadata = {
  title: "案情剖析",
  description: "用自己的话写下案情，AI 帮你理清争点，各家学说的结论和理由全部取自知识库。",
};

export default function CasePage() {
  const ix = getIndex();
  const all = loadDemoCases();
  const demos = all
    .filter((d) => !d.sample)
    .map(({ id, title, text, result }) => ({
      id,
      title,
      text,
      result: result ? validateCaseResult(ix, result) : undefined,
    }));
  const sample = all.find((d) => d.sample);
  return (
    <>
      <AskModeSwitch />
      <PageHeader title="写下案情，理清争点与各家立场">
        <p className="max-w-2xl text-sm text-ink-2">
          用大白话描述经过，系统拆解关键争点并调取知识库中的学说推演逐一对照；内置经典研习案可直接点击秒开。
        </p>
      </PageHeader>
      <CaseClient demos={demos} sample={sample && { id: sample.id, title: sample.title, text: sample.text }} />
    </>
  );
}
