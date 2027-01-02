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
    spectra: ["sp-interpretation", "sp-legality-statute", "sp-rechtsgut-harm-limits", "sp-crime-system-architecture", "sp-time-space-jurisdiction", "sp-school", "sp-punishment"],
    dialogues: [
      "dlg-de-schulenstreit",
      "dlg-de-1952-bghst-free-will",
      "dlg-cn-formal-material",
      "dlg-us-mcboyle-airplane-lenity",
      "dlg-cn-airgun-statutory-crime-mistake",
      "dlg-roxin-jakobs-task",
      "dlg-formal-material-cn",
      "dlg-de-bverfge-92-1-sitzblockade",
      "dlg-retroactivity-cn",
      "dlg-tw-confiscation-retroactivity",
      "dlg-hart-devlin-husak",
      "dlg-us-lawrence-harm-moralism",
      "dlg-cn-system",
      "dlg-action-theory-debate",
      "dlg-crime-number-debate",
      "dlg-comparative-legislative-tech",
    ],
  },
  {
    id: "stage-2",
    num: "02",
    title: "构成要件与违法性",
    subtitle: "第二部分",
    goal: "学习因果关系与客观归责、不作为保证人义务、被害人同意、危险犯、结果加重犯、正当防卫与容许构成要件错误。",
    areas: ["tatbestand", "mens", "unrecht"],
    spectra: ["sp-imputation", "sp-causation-imputation-limits", "sp-omission", "sp-dolus-eventualis-risk", "sp-negligence-risk", "sp-aggravated-endangerment", "sp-victim-consent-autonomy", "sp-mistake", "sp-mistake-justifications", "sp-unrecht", "sp-self-defense"],
    dialogues: [
      "dlg-de-imputation",
      "dlg-imputation-critique",
      "dlg-lawful-alternative-risk",
      "dlg-de-radfahrer-risk-increase",
      "dlg-omission-garantenstellung",
      "dlg-de-lederspray-recall",
      "dlg-uk-miller-prior-conduct",
      "dlg-uk-blaue-eggshell-skull",
      "dlg-jp-osaka-nanko-causation",
      "dlg-uk-r-v-g-recklessness",
      "dlg-negligence-structure-debate",
      "dlg-aggravated-result-debate",
      "dlg-us-burrage-aggravated-causation",
      "dlg-subjective-unrecht-debate",
      "dlg-de-personal-unrecht",
      "dlg-de-monism",
      "dlg-jp-hirano-dando",
      "dlg-victim-self-endangerment",
      "dlg-de-sirius-suicide",
      "dlg-victim-dogmatics-justifications",
      "dlg-abstract-endangerment-limits",
      "dlg-de-abstract-danger-rebuttal-debate",
      "dlg-dolus-eventualis-boundary",
      "dlg-de-lederriemen-dolus",
      "dlg-aberratio-ictus-debate",
      "dlg-normative-elements-error",
      "dlg-justification-principle-debate",
      "dlg-necessity-nature-debate",
      "dlg-accidental-defense-cn-jp",
      "dlg-self-defense-limits",
      "dlg-putative-honest-vs-reasonable",
      "dlg-ai-liability",
      "dlg-l3-autonomous-driving",
      "dlg-causal-deviation",
      "dlg-putative-justification",
      "dlg-opc-legitimacy-debate",
      "dlg-de-bgh-brawl-opc-guilt",
      "dlg-cn-zhang-zhou",
    ],
  },
  {
    id: "stage-3",
    num: "03",
    title: "有责性与未完成形态",
    subtitle: "第三部分",
    goal: "理解责任主义、违法性认识可能性、期待可能性、原因自由行为，以及实行着手、未遂、不能犯与犯罪中止。",
    areas: ["schuld", "stages"],
    spectra: ["sp-culpability", "sp-necessity-expectability", "sp-mistake-law-alic", "sp-mens-rea-statutory-offenses", "sp-attempt", "sp-attempt-withdrawal-cl", "sp-cl"],
    dialogues: [
      "dlg-culpability-essence-debate",
      "dlg-mistake-of-law-debate",
      "dlg-de-bghst-2-194-mistake-law",
      "dlg-us-lambert-v-california",
      "dlg-alic-model-debate",
      "dlg-uk-kingston-involuntary-intox",
      "dlg-insanity-test-debate",
      "dlg-strict-liability-debate",
      "dlg-us-morissette-mens-rea",
      "dlg-uk-sweet-v-parsley",
      "dlg-expectability-limits",
      "dlg-excusing-necessity-life",
      "dlg-de-luftsicherheitsgesetz-dignity",
      "dlg-uk-dudley-stephens-lifeboat",
      "dlg-us-duress-necessity",
      "dlg-commencement-debate",
      "dlg-uk-geddes-attempt-boundary",
      "dlg-withdrawal-basis-debate",
      "dlg-impossible-attempt-debate",
      "dlg-impossible-attempt-cl-debate",
      "dlg-uk-shivpuri-impossible",
      "dlg-cl-results",
      "dlg-cl-robinson-fletcher",
    ],
  },
  {
    id: "stage-4",
    num: "04",
    title: "共同犯罪、罪数与刑罚",
    subtitle: "第四部分",
    goal: "理清正犯与共犯区分、间接正犯、中立帮助、共犯脱离、过失共犯，以及罪数竞合与量刑原则。",
    areas: ["participation", "sanctions"],
    spectra: ["sp-complicity", "sp-neutral-aiding-org", "sp-complicity-withdrawal-excess", "sp-concurrence-sentencing"],
    dialogues: [
      "dlg-complicity-punishment-basis",
      "dlg-duty-offense-competence",
      "dlg-org-domination-perpetration",
      "dlg-de-katzenkoenig-indirect",
      "dlg-de-tatherrschaft",
      "dlg-de-badewanne-perpetration",
      "dlg-de-staschynskij-perpetration",
      "dlg-uk-gnango-shootout",
      "dlg-neutral-aiding",
      "dlg-jp-winny-neutral-tech",
      "dlg-complicity-status-debate",
      "dlg-complicity-withdrawal-debate",
      "dlg-jp-complicity-withdrawal-cut",
      "dlg-negligent-complicity-excess-debate",
      "dlg-jp-negligent-coprincipal-limits",
      "dlg-successive-complicity-debate",
      "dlg-one-sided-complicity-debate",
      "dlg-one-sided-complicity-case",
      "dlg-us-state-v-tally-telegram",
      "dlg-concurrence-sentencing-debate",
      "dlg-punishment",
      "dlg-cn-xu-ting-sentencing-ceiling",
      "dlg-sentencing-dogmatics-debate",
      "dlg-de-sentencing-spielraum-point",
      "dlg-limitation-debate",
      "dlg-us-stogner-limitation-retroactivity",
    ],
  },
  {
    id: "stage-5",
    num: "05",
    title: "刑法分则各罪",
    subtitle: "第五部分",
    goal: "运用总论原理分析侵犯人身、财产、公共安全、经济秩序、社会管理秩序与贪污贿赂等重点罪名。",
    areas: ["special", "sp-person", "sp-property", "sp-public", "sp-economy", "sp-order", "sp-duty"],
    spectra: [
      "sp-property-interest",
      "sp-property-crimes",
      "sp-robbery-extortion-rights",
      "sp-personal-autonomy",
      "sp-cybercrime",
      "sp-bribery-duty",
      "sp-corporate-liability",
      "sp-speech-public-order-limits",
      "sp-economic-tax-compliance",
      "sp-sexual-life-autonomy",
      "sp-digital-property-payment",
    ],
    dialogues: [
      "dlg-property-rechtsgut-debate",
      "dlg-uk-turner-no2-own-car",
      "dlg-theft-act-secrecy-debate",
      "dlg-appropriation-intent-debate",
      "dlg-uk-ivey-genting-dishonesty",
      "dlg-property-loss-debate",
      "dlg-qr-code-swap",
      "dlg-card-fraud-misuse-debate",
      "dlg-cn-mobile-payment-theft",
      "dlg-fraud-disposal-awareness",
      "dlg-theft-completion-standard",
      "dlg-possession-dead-person",
      "dlg-sealed-container",
      "dlg-illegal-cause-fraud",
      "dlg-uk-r-v-smith-heroin-black-on-black",
      "dlg-mistaken-transfer",
      "dlg-extortion-robbery-boundary-debate",
      "dlg-rights-exercise-debate",
      "dlg-robbery-stages-debate",
      "dlg-robbery-extended-bounds",
      "dlg-theft-vs-robbery-extended-extra",
      "dlg-occupational-embezzlement-debate",
      "dlg-false-vat-purpose",
      "dlg-bribery-rechtsgut-cn",
      "dlg-bribery-benefit-debate",
      "dlg-us-snyder-gratuity-vs-bribe",
      "dlg-cn-option-bribery-timing",
      "dlg-misappropriation-debate",
      "dlg-kidnapping-vs-detention",
      "dlg-cn-kidnapping-single-vs-compound",
      "dlg-unlawful-detention-debate",
      "dlg-residential-trespass-debate",
      "dlg-false-accusation-debate",
      "dlg-abandonment-debate",
      "dlg-cn-abandonment-vs-homicide",
      "dlg-consented-injury-debate",
      "dlg-uk-r-v-brown-consented-injury",
      "dlg-forcible-indecency-debate",
      "dlg-jp-2017-indecency-grand-bench",
      "dlg-hit-and-run-death-debate",
      "dlg-tw-jyi-777-hit-run",
      "dlg-arson-debate",
      "dlg-jp-1950-arson-independent-burn",
      "dlg-aiding-cybercrime-boundary",
      "dlg-data-cybercrime-debate",
      "dlg-cn-crawler-data-boundary",
      "dlg-cn-cold-wallet-virtual-theft",
      "dlg-provocation-offense-debate",
      "dlg-perjury-debate",
      "dlg-drug-sale-debate",
      "dlg-cn-drug-sale-vs-agency",
      "dlg-drunk-driving-decrim",
      "dlg-suicide-participation-debate",
      "dlg-jp-kawasaki-extubation",
      "dlg-de-putz-treatment-withdrawal",
      "dlg-de-bverfg-217-assisted-suicide",
      "dlg-sexual-autonomy-modern",
      "dlg-cn-wang-weiming-marital-rape",
      "dlg-uk-r-v-r-marital-rape",
      "dlg-self-money-laundering",
      "dlg-self-harboring-debate",
      "dlg-corporate-liability-debate",
      "dlg-uk-tesco-nattrass-corp",
      "dlg-corporate-compliance-debate",
      "dlg-cn-compliance-firewall",
    ],
  },
];

export type OrderedRoadmapEntry = {
  id: string;
  name: string;
  stageId: string;
  stageLabel: string;
  positionInStage: number;
  totalInStage: number;
};

/** 按五部分学习路线顺序排列全站专题，供 /roadmap 与 /concept/[id] 共享 */
export function buildRoadmapSequence(
  concepts: { id: string; name: string; area: Area; kind: string }[],
  questionCountOf: (conceptId: string) => number,
): OrderedRoadmapEntry[] {
  const out: OrderedRoadmapEntry[] = [];
  for (const def of ROADMAP_STAGES) {
    const areaSet = new Set(def.areas);
    const list = concepts
      .filter((c) => areaSet.has(c.area))
      .sort((a, b) => {
        const ai = def.areas.indexOf(a.area);
        const bi = def.areas.indexOf(b.area);
        if (ai !== bi) return ai - bi;
        if (a.kind !== b.kind) return a.kind === "foundation" ? -1 : 1;
        return questionCountOf(b.id) - questionCountOf(a.id);
      });
    list.forEach((c, idx) => {
      out.push({
        id: c.id,
        name: c.name,
        stageId: def.id,
        stageLabel: `${def.subtitle} ${def.title}`,
        positionInStage: idx + 1,
        totalInStage: list.length,
      });
    });
  }
  return out;
}
