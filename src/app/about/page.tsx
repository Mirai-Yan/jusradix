import Link from "next/link";
import TocLayout from "@/components/TocLayout";
import { PageHeader, SectionTitle } from "@/components/ui";
import { COMPARE_MATRIX } from "@/lib/compare-matrix";
import { getIndex } from "@/lib/content";
import { getClassicCases } from "@/lib/demo-cases";
import { allQuizItems } from "@/lib/quiz";

export const metadata = { title: "关于" };

export default function AboutPage() {
  const ix = getIndex();
  const { db } = ix;
  const classicCases = getClassicCases();
  const quizCount = allQuizItems(ix).length;
  const stats: [string, number][] = [
    ["法域", db.jurisdictions.length],
    ["总论专题", db.concepts.length],
    ["核心问题", db.questions.length],
    ["先决关系", db.prerequisites.length],
    ["学说立场", db.positions.length],
    ["代表学者立场", db.scholarPositions.length],
    ["刑法学者", db.scholars.length],
    ["著作与判例", db.works.length],
    ["演化事件", db.events.length],
    ["学者对话", db.dialogues.length],
    ["学术光谱", db.spectra.length],
    ["六法域对照", COMPARE_MATRIX.length],
    ["经典研习案", classicCases.length],
    ["分则罪名", db.crimes.length],
    ["法学术语", db.terms.length],
    ["练习题库", quizCount],
  ];

  const layers = [
    {
      name: "结构化知识库",
      desc: "把六个法域的刑法学说史与中国现行刑法分则 448 罪整理成结构化数据：专题、问题、学说、立场、学者师承、著作判例、演化事件、对话、光谱、法条与实务争议。",
    },
    {
      name: "先决推理引擎",
      desc: "在问题之间建立有类型的先决关系图，自动推导学习顺序、同根问题与下游影响；按「学说 × 问题」推演结论，判断一组答案与哪些学说相容。",
    },
    {
      name: "AI 定位层",
      desc: "理解用户输入的案情或问题，提取争点并精准映射到知识库中的既有问题与罪名；所有学说结论均直接取自结构化知识库。",
    },
  ];

  const guards = [
    "提示词附上库内问题索引，模型只能从中挑选既有问题编号；返回的编号逐一对照知识库校验，不存在的一律丢弃。",
    "学说的结论与推演链只从知识库读取，大模型不临场编造学说立场。",
    "输出结构中不设自由引注字段，禁止编造文献与判例编号；疑似虚构引注会被拦截提示。",
    "每次构建前运行全量结构与引用校验，确保法条、学者链接、教材页码锚点与先决图无断链、无成环。",
  ];

  const toc = [
    { id: "scale", label: "规模" },
    { id: "layers", label: "三层结构" },
    { id: "method", label: "体例与校勘" },
    { id: "guards", label: "防止幻觉的四道关" },
    { id: "start", label: "从哪里开始" },
    { id: "tech", label: "技术与声明" },
  ];

  return (
    <TocLayout items={toc}>
      <PageHeader eyebrow="关于本项目" title="法脉 刑法学">
        <p className="max-w-3xl text-ink-2">
          按学说史整理刑法知识：追到每个问题的学说起源，看它在六个法域如何演变、学者之间如何争论；把不同观点放到学术光谱上；选定一种学说，看它在不同问题上推出什么结论；遇到具体问题、分则罪名或案情，查清它的先决问题与各家立场。
        </p>
      </PageHeader>

      <section id="scale" className="mb-12">
        <SectionTitle sub="由内容文件实时自动统计">规模</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([label, n]) => (
            <div key={label} className="rounded-lg bg-surface-2 px-3 py-2.5">
              <div className="text-xs text-ink-3">{label}</div>
              <div className="mt-0.5 font-mono text-2xl font-semibold tabular-nums">{n}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-3">
          覆盖中国大陆、德国、日本、台湾地区、英格兰与威尔士、美国六个法域；现行刑法分则 448 个罪名均已录齐法条原文、保护法益、构成要件、配套法律与司法解释、争议焦点、各家学说、现行实务立场、此罪彼罪与先决关联；全部 {db.concepts.length} 个专题均接入罗克辛目的理性阶层知识树、{COMPARE_MATRIX.length} 项六法域制度对照、{classicCases.length} 件 0ms 经典研习案与 {db.dialogues.length} 场跨法域学者对话，全部 {db.questions.length} 个核心问题均实现「四学派推导 × 四大师具名对照」双千矩阵（{db.positions.length} 条学派推导、{db.scholarPositions.length} 条代表学者精细立场），并配套 {db.terms.length} 条随文弹显法学术语与 {quizCount} 道八题型练习题库。
        </p>
      </section>

      <section id="layers" className="mb-12">
        <SectionTitle sub="AI 负责理解与定位，结论来自知识库">三层结构</SectionTitle>
        <ol className="grid gap-3 md:grid-cols-3">
          {layers.map((l, i) => (
            <li key={l.name} className="card p-4">
              <div className="eyebrow">第 {i + 1} 层</div>
              <div className="mt-1 font-serif text-lg font-bold">{l.name}</div>
              <p className="mt-1 text-sm text-ink-2">{l.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="method" className="mb-12">
        <SectionTitle sub="内容整理与自动化校验流程">体例与校勘</SectionTitle>
        <ol className="flex flex-col gap-2 md:flex-row md:items-stretch">
          {["按统一教义学结构编目", "对照法典、司法解释与原著核验", "建立跨法域对照与先决关系", "构建前自动校验引用、页码与成环", "持续修订更新"].map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2">
              <div className="card flex-1 p-3 text-sm">
                <span className="mr-1 font-mono tabular-nums text-ink-3">{i + 1}</span>
                {s}
              </div>
              {i < 4 && (
                <span aria-hidden className="hidden text-ink-3 md:inline">
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section id="guards" className="mb-12">
        <SectionTitle sub="让大模型只做定位与拆解，不编造立场与出处">防止幻觉的四道关</SectionTitle>
        <ol className="space-y-2">
          {guards.map((g, i) => (
            <li key={i} className="card flex gap-3 p-3 text-sm">
              <span className="font-mono tabular-nums text-ink-3">{i + 1}</span>
              <span>{g}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="start" className="mb-12">
        <SectionTitle>从哪里开始</SectionTitle>
        <div className="flex flex-wrap gap-2 text-sm">
          {[
            ["/roadmap/", "循序学习"],
            ["/system/", "阶层知识树"],
            ["/explore/", "总论专题"],
            ["/crimes/", "分则罪名"],
            ["/schools/", "六法域对照"],
            ["/lens/", "学说推演"],
            ["/spectrum/", "学术光谱"],
            ["/scholars/", "学者谱系"],
            ["/case/", "案例分析"],
            ["/ask/", "追问溯源"],
            ["/practice/", "检验自测"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="chip hover:bg-surface-2">
              {label}
            </Link>
          ))}
        </div>
      </section>

      <section id="tech">
        <SectionTitle>技术与声明</SectionTitle>
        <p className="text-sm text-ink-2">
          采用 Next.js、TypeScript、Zod、Cytoscape.js 与 D3 构建，部署于 Cloudflare Workers 全球边缘节点。内容以 YAML 结构化管理，每次构建前自动执行全量数据校验。
        </p>
        <p className="mt-2 text-sm text-ink-3">
          学术光谱上的坐标定位仅供理解各派分歧参考；引用具体法条与文献请以正式出版物与官方公布文本为准；站内解析与问答仅供法学学习研习，不构成正式法律意见。
        </p>
      </section>
    </TocLayout>
  );
}
