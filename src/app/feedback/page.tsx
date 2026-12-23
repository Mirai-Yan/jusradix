import FeedbackClient from "@/components/FeedbackClient";
import { PageHeader } from "@/components/ui";
import { ONLINE_DEMO } from "@/lib/deploy";

export const metadata = {
  title: "建议与纠错",
  description: "报告刑法知识库中的内容错误、补充原始文献出处，或提出功能改进建议。",
};

const REPO_ISSUES = "https://github.com/Mirai-Yan/jusradix/issues/new";

export default function FeedbackPage() {
  return (
    <>
      <PageHeader title="建议与纠错">
        <p className="max-w-2xl text-sm text-ink-2">
          发现立场归属不准确、年份或出处有误，或者对功能有想法，欢迎随时告诉我们。
        </p>
      </PageHeader>
      {ONLINE_DEMO ? (
        <div className="max-w-2xl space-y-6 text-sm">
          <p className="leading-relaxed text-ink-2">
            当前运行在 Netlify 线上演示环境，不保存站内数据库。你可以直接通过 GitHub 提交勘误或建议，我们会在核对原始文献后同步更新知识库。
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={`${REPO_ISSUES}?${new URLSearchParams({
                title: "[内容纠错] ",
                body: "条目或页面链接：\n\n发现的问题：\n\n建议修改及原始文献出处：\n",
              })}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              提交内容纠错
            </a>
            <a
              href={`${REPO_ISSUES}?${new URLSearchParams({
                title: "[功能建议] ",
                body: "使用场景：\n\n希望改进的地方：\n",
              })}`}
              target="_blank"
              rel="noreferrer"
              className="btn"
            >
              提交功能建议
            </a>
            <a
              href="https://github.com/Mirai-Yan/jusradix"
              target="_blank"
              rel="noreferrer"
              className="btn"
            >
              直接去仓库提 PR
            </a>
          </div>
          <p className="text-xs leading-relaxed text-ink-3">
            如果你熟悉 Git 与 YAML，也可以对照原始文献直接修改 <code>content/</code> 下对应文件，将 <code>status</code> 改为 <code>verified</code> 并补全 <code>sources</code>，运行 <code>npm run validate</code> 通过后发起 Pull Request。
          </p>
        </div>
      ) : (
        <FeedbackClient />
      )}
    </>
  );
}
