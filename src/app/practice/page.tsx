import PracticeClient from "@/components/PracticeClient";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "检验" };

export default function PracticePage() {
  return (
    <>
      <PageHeader title="检验是不是真的学会了">
        <p className="max-w-2xl text-sm text-ink-2">
          用学说推演与记忆曲线揪出知识盲区；每个专题页内也能随时随堂自测。
        </p>
      </PageHeader>
      <PracticeClient />
    </>
  );
}
