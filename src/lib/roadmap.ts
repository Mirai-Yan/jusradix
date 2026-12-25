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
    title: "筑基与方法论",
    subtitle: "第一境",
    goal: "立稳罪刑法定、法益批判与刑罚正当化的根基，掌握形式解释、实质解释与犯罪论阶层体系。",
    areas: ["foundations", "system"],
    spectra: ["sp-interpretation", "sp-school", "sp-punishment"],
    dialogues: ["dlg-roxin-jakobs-task", "dlg-formal-material-cn", "dlg-retroactivity-cn", "dlg-hart-devlin-husak", "dlg-cn-system"],
  },
  {
    id: "stage-2",
    num: "02",
    title: "构成与不法精研",
    subtitle: "第二境",
    goal: "打通客观归责、不作为保证人、被害人同意与自陷风险、危险犯、结果加重犯及容许构成要件错误。",
    areas: ["tatbestand", "mens", "unrecht"],
    spectra: ["sp-imputation", "sp-unrecht"],
    dialogues: ["dlg-imputation-critique", "dlg-ai-liability", "dlg-causal-deviation", "dlg-putative-justification", "dlg-cn-zhang-zhou"],
  },
  {
    id: "stage-3",
    num: "03",
    title: "责任与未完成形态",
    subtitle: "第三境",
    goal: "深入规范责任与功能答责、期待可能性、免责紧急避险与原因自由行为，厘清着手、未遂、不能犯与中止。",
    areas: ["schuld", "stages"],
    spectra: ["sp-cl"],
    dialogues: ["dlg-cl-results", "dlg-cl-robinson-fletcher"],
  },
  {
    id: "stage-4",
    num: "04",
    title: "共犯、竞合与量刑",
    subtitle: "第四境",
    goal: "攻克正犯支配与组织支配、中立帮助界限、共犯脱离、过失共犯与过限，贯通竞合论与禁止重复评价。",
    areas: ["participation", "sanctions"],
    spectra: ["sp-complicity"],
    dialogues: ["dlg-de-tatherrschaft", "dlg-neutral-aiding"],
  },
  {
    id: "stage-5",
    num: "05",
    title: "分论深水与跨法域融通",
    subtitle: "第五境",
    goal: "以总论教义学解剖人身、财产、数据网络、经济金融与职务犯罪核心争点，打通总分论与六大法域。",
    areas: ["special", "sp-person", "sp-property", "sp-public", "sp-economy", "sp-order", "sp-duty"],
    spectra: ["sp-property-interest"],
    dialogues: ["dlg-qr-code-swap"],
  },
];
