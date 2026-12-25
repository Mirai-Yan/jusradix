import type { Area } from "./schema";

export type RoadmapStageDef = {
  id: string;
  num: string;
  title: string;
  subtitle: string;
  goal: string;
  areas: Area[];
  spectra: string[];
  dialogues: string[];
};

export const ROADMAP_STAGES: RoadmapStageDef[] = [
  {
    id: "stage-1",
    num: "01",
    title: "刑法基础与解释方法",
    subtitle: "第一部分",
    goal: "掌握罪刑法定、法益概念、刑罚目的、刑法解释方法与犯罪论体系的基本框架。",
    areas: ["foundations", "system"],
    spectra: ["sp-interpretation", "sp-school", "sp-punishment"],
    dialogues: ["dlg-roxin-jakobs-task", "dlg-formal-material-cn", "dlg-retroactivity-cn", "dlg-hart-devlin-husak", "dlg-cn-system"],
  },
  {
    id: "stage-2",
    num: "02",
    title: "构成要件与违法性",
    subtitle: "第二部分",
    goal: "学习因果关系与客观归责、不作为保证人义务、被害人同意、危险犯、结果加重犯、正当防卫与容许构成要件错误。",
    areas: ["tatbestand", "mens", "unrecht"],
    spectra: ["sp-imputation", "sp-unrecht"],
    dialogues: ["dlg-imputation-critique", "dlg-ai-liability", "dlg-causal-deviation", "dlg-putative-justification", "dlg-cn-zhang-zhou"],
  },
  {
    id: "stage-3",
    num: "03",
    title: "有责性与未完成形态",
    subtitle: "第三部分",
    goal: "理解责任主义、违法性认识可能性、期待可能性、原因自由行为，以及实行着手、未遂、不能犯与犯罪中止。",
    areas: ["schuld", "stages"],
    spectra: ["sp-cl"],
    dialogues: ["dlg-cl-results", "dlg-cl-robinson-fletcher"],
  },
  {
    id: "stage-4",
    num: "04",
    title: "共同犯罪、罪数与刑罚",
    subtitle: "第四部分",
    goal: "理清正犯与共犯区分、间接正犯、中立帮助、共犯脱离、过失共犯，以及罪数竞合与量刑原则。",
    areas: ["participation", "sanctions"],
    spectra: ["sp-complicity"],
    dialogues: ["dlg-de-tatherrschaft", "dlg-neutral-aiding"],
  },
  {
    id: "stage-5",
    num: "05",
    title: "刑法分则各罪",
    subtitle: "第五部分",
    goal: "运用总论原理分析侵犯人身、财产、公共安全、经济秩序、社会管理秩序与贪污贿赂等重点罪名。",
    areas: ["special", "sp-person", "sp-property", "sp-public", "sp-economy", "sp-order", "sp-duty"],
    spectra: ["sp-property-interest"],
    dialogues: ["dlg-qr-code-swap"],
  },
];
