/**
 * 犯罪论阶层体系的百年流变与罗克辛（Roxin）目的理性犯罪论知识树。
 * 将全站 95 个总分论专题精确落位于现今通说阶层体系之中，并标明关键的跨阶层学说分歧。
 */

export type SystemEra = {
  id: string;
  order: string;
  name: string;
  original?: string;
  period: string;
  isMainstream?: boolean;
  philosophy: string;
  scholars: string[];
  summary: string;
  tiers: {
    tatbestand: string;
    unrecht: string;
    schuld: string;
  };
  breakthrough: string;
  limitation: string;
  /** 本阶段核心理论落位变化速览（例如故意、过失、被害人承诺、客观归责） */
  keyShifts: string[];
};

export type TreeConceptEntry = {
  conceptId: string;
  /** 一句话说清它为什么放在这一层 */
  placementNote: string;
  /** 若各学派对其所在阶层有分歧，在此标明他派归位 */
  disputeNote?: string;
  /** 检索别名，方便输入「被害人承诺」「合意」「行为支配」等直达 */
  keywords?: string[];
};

export type TreeBranch = {
  id: string;
  code: string;
  title: string;
  original?: string;
  summary: string;
  crossTierTip?: string;
  items: TreeConceptEntry[];
};

export type TreeTier = {
  id: string;
  numeral: string;
  title: string;
  original?: string;
  question: string;
  policyBasis: string;
  branches: TreeBranch[];
};

export const SYSTEM_EVOLUTION: SystemEra[] = [
  {
    id: "classical",
    order: "01",
    name: "古典犯罪论体系",
    original: "Klassisches Verbrechenssystem",
    period: "1906 年前后",
    philosophy: "自然主义与实证主义：严格区分「客观外部世界（不法）」与「主观内心世界（责任）」",
    scholars: ["liszt", "beling"],
    summary:
      "李斯特确立「违法是客观的、责任是主观的」大框架，贝林提出独立的「构成要件」概念，奠定了现代三阶层体系的基本骨架。",
    tiers: {
      tatbestand: "纯客观、描述性、价值中立的外部行为轮廓（因果行为论），不含任何规范评价与主观心理要素。",
      unrecht: "客观的形式违法性判断：符合构成要件且不存在法定违法阻却事由即属违法。",
      schuld: "心理责任论：故意与过失全部归入责任层，被视为行为人与结果之间的心理事实联系。",
    },
    breakthrough: "首次建立「构成要件 → 违法性 → 责任」三阶层递进过滤机制，将罪刑法定固化在第一阶层。",
    limitation: "无法解释盗窃罪的「非法占有目的」等主观不法要素、无法解释未遂犯的主观故意，也难以说明为何有故意却无期待可能性时可免责。",
    keyShifts: [
      "故意、过失全部位于第三阶层（责任）",
      "构成要件被视为价值无涉的纯客观框定",
      "不作为与过失的因果说明捉襟见肘",
    ],
  },
  {
    id: "neoclassical",
    order: "02",
    name: "新古典犯罪论体系",
    original: "Neoklassisches Verbrechenssystem",
    period: "1915–1931 年",
    philosophy: "西南德意志新康德主义：法学是价值科学，每个阶层都应由规范目的与价值评价塑造",
    scholars: ["frank", "mayer-me", "radbruch", "mezger"],
    summary:
      "在保留古典三阶层骨架的前提下全面引入价值判断：构成要件不再价值中立，违法性转向实质法益侵害，责任由心理事实升华为规范非难。",
    tiers: {
      tatbestand: "不再是纯客观描述，承认「规范的构成要件要素」（如「他人财物」「淫秽」）与「主观的违法要素」（如非法占有目的、倾向犯）。",
      unrecht: "走向实质违法性（社会危害性 / 法益侵害），承认超法规违法阻却事由（如超法规紧急避险、被害人承诺的法益衡量）。",
      schuld: "弗兰克创立规范责任论：责任的核心不再只是心理事实，而是「可非难性」与「期待可能性」，但故意与过失仍留在责任层。",
    },
    breakthrough: "将价值评价引入三阶层，发现了主观违法要素、规范要素、实质违法性与期待可能性。",
    limitation: "体系内部出现逻辑裂痕：既把非法占有目的放进构成要件（不法），又把故意留在责任层，难以解释为何未遂犯的故意决定行为是否违法。",
    keyShifts: [
      "主观的违法要素（非法占有目的等）首次进入第一阶层",
      "违法性转向实质法益衡量，容许超法规正当化事由",
      "责任层确立规范责任论与期待可能性",
    ],
  },
  {
    id: "finalism",
    order: "03",
    name: "目的行为论体系",
    original: "Finales Verbrechenssystem",
    period: "1939–1960 年代",
    philosophy: "本体论与物本逻辑结构：人类行为天生具有「目的操纵性」，立法与体系必须尊重行为的本体结构",
    scholars: ["welzel", "hirsch"],
    summary:
      "韦尔策尔发动彻底的体系革命，将故意与过失从责任层整体前移至构成要件层，使不法从单纯的「结果无价值」转向「人的不法（行为无价值）」。",
    tiers: {
      tatbestand: "区分为客观构成要件与主观构成要件；故意是目的行为的核心，与过失的注意义务违反一同前移至构成要件层。",
      unrecht: "人的不法论：不法不只是法益受损的结果，更是违反行为规范的故意或过失举动；正当化事由原则上要求主观正当化要素（如防卫意思）。",
      schuld: "纯粹规范责任论：剥离故意与过失后，责任层仅保留纯规范的可谴责性要素——责任能力、违法性认识可能性与期待可能性。",
    },
    breakthrough: "彻底理顺了未遂犯、事实认识错误与违法性认识（禁止错误）的体系定位，现代刑法教科书「主观构成要件」格局由此定型。",
    limitation: "过度依赖「目的性」这一前法律本体概念，对无意识过失与不作为犯的解释过于牵强，也容易因过度强调行为无价值而扩张处罚。",
    keyShifts: [
      "故意与过失整体从责任层前移至第一阶层（主观构成要件）",
      "违法性认识从故意中剥离，独立保留在第三阶层（责任）",
      "确立二元行为无价值与容许构成要件错误的体系争论",
    ],
  },
  {
    id: "roxin",
    order: "04",
    name: "罗克辛目的理性体系",
    original: "Teleologisch-rationales System (Claus Roxin)",
    period: "1970 年至今",
    isMainstream: true,
    philosophy: "刑事政策贯通刑法教义学：每一个阶层都对应一项独立的刑事政策功能，而非僵硬的本体教条",
    scholars: ["roxin", "schuenemann", "zhou-guangquan", "chen-xingliang"],
    summary:
      "当代德日与我国阶层论最具影响力的通说体系。罗克辛保留「构成要件（客观+主观）→ 违法性 → 答责性」的递进结构，以客观归责重塑第一阶层，以社会冲突解决整理第二阶层，以「罪责 + 预防必要性」重构第三阶层为「答责性」。",
    tiers: {
      tatbestand: "刑事政策功能：罪刑法定与法益保护。核心创新是以「客观归责理论」（制造不被允许的风险 → 实现该风险 → 构成要件效力范围）筛查客观归责，同时保留主观构成要件（故意与主观超过要素）。",
      unrecht: "刑事政策功能：社会冲突解决。在法益冲突场景下以正当防卫、紧急避险、被害人承诺、推定承诺等原理划定行为的法秩序容许边界。",
      schuld: "重构为「答责性（Verantwortlichkeit）」= 狭义罪责（责任能力、违法性认识可能性、原因自由行为）+ 刑罚的预防必要性（免责紧急避险、期待可能性、中止犯等排除预防必要性则无须答责）。",
    },
    breakthrough: "打通李斯特鸿沟，使客观归责、行为支配论、义务犯理论与答责性成为当今世界刑法教义学的共同语言，兼顾自由保障与实务精确度。",
    limitation: "刑事政策直接介入教义学判断时，若对「允许的风险」「预防必要性」界定过宽，可能引发明确性担忧（结果无价值派与形式解释论者常据此提出限缩意见）。",
    keyShifts: [
      "第一阶层引入「客观归责」统摄因果关系、被害人自陷风险与允许风险",
      "第二阶层系统化整理正当化原理，容许构成要件错误依法律效果限制罪责说处理",
      "第三阶层升级为「答责性 = 罪责 + 预防必要性」，统一解释期待可能性与免责事由",
    ],
  },
  {
    id: "jakobs",
    order: "05",
    name: "雅科布斯规范功能论",
    original: "Normativ-funktionales System (Günther Jakobs)",
    period: "1983 年至今",
    philosophy: "激进社会系统论：刑法保护的不是自然主义的法益，而是社会规范的效力与规范期待的稳定",
    scholars: ["jakobs"],
    summary:
      "将犯罪论彻底规范化与去自然主义化：以社会角色与「组织管辖 / 制度管辖」定义不法，以积极一般预防需要定义罪责，在客观归责与中立帮助、单位归责领域影响深远。",
    tiers: {
      tatbestand: "不区分自然因果与行为，核心是行为人是否逾越其社会角色所承担的风险管辖边界（信赖原则、溯及禁止、被害人自我答责）。",
      unrecht: "不法是对规范效力的公然否定；只要行为未逾越社会角色容许范围（如日常中立业务行为），即不存在规范意义上的不法。",
      schuld: "功能性罪责概念：责任不是形而上学的自由意志非难，而是出于维护社会规范信赖（积极一般预防）而向行为人归属冲突解决的必要负担。",
    },
    breakthrough: "深刻推进了客观归责中的「溯及禁止」「社会角色限定」「中立帮助行为」与「组织体责任」教义学。",
    limitation: "将法益与责任完全工具化为维护规范稳定的手段，可能削弱法益的立法批判机能，并衍生出备受争议的「敌人刑法」命题。",
    keyShifts: [
      "以「规范效力维护」替代传统法益保护作为刑法任务",
      "以「角色管辖与溯及禁止」彻底划定中立帮助与不作为保证人边界",
      "罪责完全由积极一般预防需求推导",
    ],
  },
  {
    id: "four-elements",
    order: "06",
    name: "传统四要件体系（对照）",
    original: "平面耦合式犯罪构成",
    period: "1950 年代引入我国，2000 年代后与阶层论并存竞争",
    philosophy: "平面要件齐备说：从客体、客观、主体、主观四个维度一次性综合判断是否构成犯罪",
    scholars: ["zhang-mingkai", "chen-xingliang", "zhou-guangquan"],
    summary:
      "我国传统通说将犯罪拆分为「犯罪客体、犯罪客观方面、犯罪主体、犯罪主观方面」四个平面要件，再在四要件之外单独排除正当防卫与紧急避险；近二十年来张明楷（两阶层：违法+责任）、陈兴良与周光权（三阶层）大力推动向阶层体系转型。",
    tiers: {
      tatbestand: "对应传统「犯罪客观方面 + 犯罪主体 + 犯罪主观方面 + 犯罪客体」：四要件一并审查，未区分「事实定型（构成要件）」与「实质违法」。",
      unrecht: "正当防卫、紧急避险、被害人承诺等放在四要件之外的「排除社会危害性行为」章节，缺乏与主客观要件联动的阶层位序。",
      schuld: "刑事责任年龄与精神能力被前置在「犯罪主体」中审查，导致无责任能力人（如未成年人、精神病人）实施侵害时难以在「客观违法」层面确立正当防卫与共犯从属基础。",
    },
    breakthrough: "结构直观、便于初学者快速核对罪名要素，曾长期服务于我国早期刑事司法实务。",
    limitation: "无位阶逻辑顺序，难以精确处理「无责任能力人的不法侵害能否正当防卫」「不知情者参与共犯」「假想防卫与偶然防卫」「被害人合意与承诺的区分」等复杂教义学难题。",
    keyShifts: [
      "张明楷主张「违法（客观+主观不法）→ 责任」两阶层体系（实质将第一、二阶层合并）",
      "陈兴良、周光权等主张「构成要件 → 违法性 → 有责性」三阶层体系",
      "阶层论已成我国法考与前沿学术界的主流分析工具",
    ],
  },
];

export const ROXIN_TREE: TreeTier[] = [
  {
    id: "tier-0-foundations",
    numeral: "0",
    title: "前置根基：刑法基本原则、方法论与行为论",
    original: "Grundlagen, Gesetzlichkeitsprinzip & Handlungslehre",
    question: "国家凭什么动用刑罚？解释刑法条文的红线在哪？什么举动才够格进入犯罪论审查？",
    policyBasis: "确立罪刑法定、法益保护与体系思维，为三阶层审查提供总阀门与解释边界。",
    branches: [
      {
        id: "b-0-1-principles",
        code: "0.1",
        title: "罪刑法定、刑法解释与效力范围",
        original: "Nulla poena sine lege & Auslegung",
        summary: "在进入具体犯罪要件审查之前，先划定成文法边界、禁止不利类推、确定解释方法与时空管辖。",
        items: [
          {
            conceptId: "legality",
            placementNote: "整个阶层体系的宪法级总前提，直接塑造第一阶层「构成要件明确性」的自由保障机能。",
            keywords: ["罪刑法定", "明确性", "禁止类推"],
          },
          {
            conceptId: "statutory-interpretation",
            placementNote: "规定第一阶层构成要件解释的边界：扩大解释与禁止类推的分界、形式解释与实质解释之争。",
            keywords: ["扩大解释", "类推", "目的解释", "文义解释"],
          },
          {
            conceptId: "temporal-spatial-scope",
            placementNote: "审查行为发生时刑法是否有效（从旧兼从轻、司法解释溯及力）以及我国刑法有无空间管辖权。",
            keywords: ["溯及力", "管辖", "司法解释时间效力"],
          },
        ],
      },
      {
        id: "b-0-2-policy",
        code: "0.2",
        title: "法益理论、伤害原则与学派根基",
        original: "Rechtsgut & Strafrechtsschulen",
        summary: "回答刑法的正当任务究竟是保护法益、防止伤害还是维护规范，以及客观主义与主观主义的立场分歧。",
        items: [
          {
            conceptId: "rechtsgut",
            placementNote: "罗克辛体系的灵魂：法益保护原则同时指引第一阶层的构成要件目的解释与立法批判边界。",
            keywords: ["法益", "实质违法", "立法批判"],
          },
          {
            conceptId: "harm-principle",
            placementNote: "英美刑法与大陆法益理论的跨法系对应坐标，界定国家刑罚干预公民自由的限度。",
            keywords: ["伤害原则", "家长主义", "密尔"],
          },
          {
            conceptId: "criminal-law-schools",
            placementNote: "古典学派（客观主义/报应）与近代学派（主观主义/预防）的历史总对决，贯穿全书各阶层。",
            keywords: ["古典学派", "近代学派", "客观主义", "主观主义"],
          },
          {
            conceptId: "cl-subjectivism",
            placementNote: "英美刑法内部围绕行为人主观心态与客观结果（道德运气）的对应争论。",
            keywords: ["英美主观主义", "道德运气"],
          },
        ],
      },
      {
        id: "b-0-3-system-action",
        code: "0.3",
        title: "犯罪论体系与行为论（进入第一阶层的门槛）",
        original: "Verbrechenssystem & Handlungsbegriff",
        summary: "先确立阶层审查顺序，再借「行为」概念将反射动作、梦游、绝对强制等非人意志支配的物理现象提前剔除。",
        items: [
          {
            conceptId: "crime-system",
            placementNote: "总览三阶层、两阶层与平面四要件的结构差异，以及消极构成要件要素理论对阶层划分的冲击。",
            keywords: ["三阶层", "两阶层", "四要件", "消极构成要件"],
          },
          {
            conceptId: "action-theory",
            placementNote: "位于第一阶层之前的「门槛要素」：罗克辛主张人格行为论（人格表现），排除无意识自动症与绝对暴力强制。",
            keywords: ["因果行为论", "目的行为论", "社会行为论", "人格行为论", "自动症"],
          },
        ],
      },
    ],
  },
  {
    id: "tier-1-tatbestand",
    numeral: "Ⅰ",
    title: "第一阶层：构成要件该当性",
    original: "Tatbestandsmäßigkeit",
    question: "行为在客观与主观上，是否符合刑法分则条文所描摹的犯罪类型，并且结果能否客观归责于该行为？",
    policyBasis: "贯彻罪刑法定原则与法益保护：先把符合法定行为模型的举动筛出来，包括客观构成要件（核心为客观归责）与主观构成要件（故意与主观超过要素）。",
    branches: [
      {
        id: "b-1-1-obj-imputation",
        code: "1.1",
        title: "客观构成要件：因果关系、客观归责与合意排除",
        original: "Objektiver Tatbestand & Objektive Zurechnung",
        summary: "罗克辛体系的核心标志：即便存在条件因果关系，若未制造不被允许的风险、风险未在结果中实现，或落入「被害人自我答责 / 合意」范围，仍直接排除构成要件该当性。",
        crossTierTip: "关键定位：被害人「合意（Einverständnis）」与「自陷风险」在第一阶层直接阻却构成要件；「被害人承诺（Einwilligung）」通说在第二阶层阻却违法，而罗克辛本人倾向将有效承诺也归入本层。",
        items: [
          {
            conceptId: "causation",
            placementNote: "第一阶层客观构成要件的核心支柱：先查事实条件因果，再以罗克辛「客观归责三步法」筛除异常介入与合法替代行为。",
            keywords: ["条件说", "相当因果关系", "客观归责", "介入因素", "疫学因果"],
          },
          {
            conceptId: "victim-consent-risk",
            placementNote: "涵盖「合意（排除构成要件）」与「被害人自陷风险（排除客观归责）」两大命题，直接决定行为是否跨过第一阶层。",
            disputeNote: "二元论将「合意」归第一阶层、「承诺」归第二阶层；罗克辛等一元论主张有效的被害人承诺原则上统一在第一阶层排除构成要件。",
            keywords: ["被害人承诺", "被害人同意", "合意", "自陷风险", "法益关系错误", "同意的效力"],
          },
          {
            conceptId: "endangerment-offenses",
            placementNote: "决定第一阶层客观构成要件究竟要求「实害结果」「具体危险」还是「抽象危险」，以及抽象危险能否反证出罪。",
            keywords: ["具体危险犯", "抽象危险犯", "累积犯"],
          },
          {
            conceptId: "aggravated-result",
            placementNote: "在基本犯构成要件之外检验「基本行为与加重结果之间的直接危险关联」（客观归责的特殊化）及对加重结果的过失要求。",
            keywords: ["结果加重犯", "直接性关联"],
          },
          {
            conceptId: "ai-autonomous-liability",
            placementNote: "前沿场景下的客观归责与允许风险检验：自动驾驶接管、算法黑箱可预见性与人机风险分配。",
            keywords: ["自动驾驶", "人工智能", "算法黑箱", "允许风险"],
          },
          {
            conceptId: "suicide-participation",
            placementNote: "分论人身罪中的「被害人自我答责 / 客观归责」标杆：自愿自杀属于被害人自我支配，但欺骗自杀则构成间接正犯。",
            disputeNote: "同时横跨第五板块「正犯与共犯（共犯从属性与间接正犯）」。",
            keywords: ["参与自杀", "教唆自杀", "自我答责"],
          },
          {
            conceptId: "residential-trespass",
            placementNote: "「合意排除构成要件」的经典分论检验场景：获居住者同意即不成立「非法侵入」，重点争点在于欺骗取得的同意是否有效。",
            keywords: ["非法侵入住宅", "合意", "欺骗同意"],
          },
          {
            conceptId: "arson",
            placementNote: "分论具体危险犯的经典模型：独立燃烧说（既遂）与焚烧自己独有财物是否制造公共危险。",
            keywords: ["放火罪", "独立燃烧说"],
          },
          {
            conceptId: "drunk-driving",
            placementNote: "分论抽象危险犯的经典模型：深夜空旷地挪车等无实质公共危险时能否反证排除构成要件。",
            keywords: ["危险驾驶", "醉驾", "抽象危险犯"],
          },
          {
            conceptId: "false-vat-invoice",
            placementNote: "分论行为犯 vs 目的犯 / 具体危险犯之争：无骗税目的「对开」「环开」专票是否因缺乏法益侵害危险而不符合构成要件。",
            keywords: ["虚开增值税专用发票", "对开环开", "目的犯"],
          },
        ],
      },
      {
        id: "b-1-2-subj-tatbestand",
        code: "1.2",
        title: "主观构成要件：故意、事实认识错误与主观超过要素",
        original: "Subjektiver Tatbestand (Vorsatz & Tatbestandsirrtum)",
        summary: "自目的行为论以来，故意与特定目的/倾向已整体前移至第一阶层；对客观构成要件事实发生认识错误时，直接阻却本层的构成要件故意。",
        crossTierTip: "历史演进提示：在古典与新古典体系中，故意原本位于第三阶层（责任）；罗克辛采通说将「构成要件故意」放在第一阶层，同时在第三阶层审查「故意罪责」（如容许构成要件错误）。",
        items: [
          {
            conceptId: "intent",
            placementNote: "主观构成要件的核心：认识要素与意志要素的权重，以及未必故意（间接故意）与有认识过失的分界。",
            disputeNote: "古典/新古典体系将故意放在第三阶层责任；现代通说（目的论与罗克辛）将其置于第一阶层主观构成要件。",
            keywords: ["故意", "未必故意", "间接故意", "有认识过失", "鲁莽"],
          },
          {
            conceptId: "mistake-of-fact",
            placementNote: "构成要件故意的反面：对客观构成要件事实的误认（对象错误、打击错误）直接在本层决定能否归责为故意既遂。",
            keywords: ["事实认识错误", "对象错误", "打击错误", "具体符合说", "法定符合说"],
          },
          {
            conceptId: "causal-deviation-dolus",
            placementNote: "主观构成要件与客观归责的交叉点：现实因果流程偏离预想（如韦伯概括故意、事前故意与事后故意）是否阻却故意。",
            keywords: ["因果流程偏离", "概括故意", "韦伯案", "事前故意"],
          },
          {
            conceptId: "subjective-unrecht",
            placementNote: "研究故意之外的「主观的违法要素」（非法占有目的、倾向犯、表现犯）在第一阶层主观不法中的地位与范围。",
            disputeNote: "彻底结果无价值论曾尽量限缩主观违法要素，但当代通说均承认目的犯等主观不法要素。",
            keywords: ["主观违法要素", "目的犯", "倾向犯", "超过内心倾向"],
          },
          {
            conceptId: "appropriation-intent",
            placementNote: "财产罪中最典型的主观超过要素：位于第一阶层主观构成要件，划清盗窃罪与不可罚使用盗窃、毁坏财物罪。",
            keywords: ["非法占有目的", "排除意思", "利用意思", "使用盗窃"],
          },
          {
            conceptId: "forcible-indecency",
            placementNote: "主观违法要素的经典分论检验：强制猥亵罪是否要求行为人主观上具有性刺激、性满足的内心倾向。",
            keywords: ["强制猥亵", "倾向犯"],
          },
          {
            conceptId: "false-accusation",
            placementNote: "分论主观构成要件的故意程度争议：诬告陷害罪是否要求确定故意，还是容许未必故意。",
            keywords: ["诬告陷害", "确定故意"],
          },
        ],
      },
      {
        id: "b-1-3-negligence-omission",
        code: "1.3",
        title: "过失犯与不作为犯的构成要件特殊构造",
        original: "Fahrlässigkeits- & Unterlassungsdelikte",
        summary: "除一般故意作为犯外，过失犯（违反客观注意义务并实现风险）与不作为犯（保证人作为义务与等价性）也在第一阶层展开独立构成要件模型。",
        items: [
          {
            conceptId: "negligence-structure",
            placementNote: "罗克辛将过失犯的不法完全纳入第一阶层客观归责（制造并实现不被允许的风险），再在第三阶层审查个人预见能力。",
            disputeNote: "旧过失论将过失全放第三阶层责任；新过失论与客观归责论将客观注意义务违反前移至第一阶层。",
            keywords: ["过失犯", "旧过失论", "新过失论", "注意义务", "信赖原则"],
          },
          {
            conceptId: "omission",
            placementNote: "第一阶层不真正不作为犯的核心审查：保证人地位（作为义务来源）、结果避免可能性与作为等价性。",
            keywords: ["不作为犯", "保证人地位", "作为义务", "先行行为", "见危不救"],
          },
          {
            conceptId: "hit-and-run",
            placementNote: "分论「先行行为产生救助保证人义务」与结果加重犯交织的最高频实务难题。",
            keywords: ["交通肇事逃逸", "因逃逸致人死亡", "先行行为"],
          },
          {
            conceptId: "abandonment",
            placementNote: "分论真正不作为犯（遗弃罪）与不真正不作为故意杀人罪的构成要件界分。",
            keywords: ["遗弃罪", "不作为杀人"],
          },
        ],
      },
    ],
  },
  {
    id: "tier-2-unrecht",
    numeral: "Ⅱ",
    title: "第二阶层：违法性（正当化事由）",
    original: "Rechtswidrigkeit (Rechtfertigungsgründe)",
    question: "符合构成要件的行为，是否因正当防卫、紧急避险、被害人承诺等正当化事由而被法秩序例外容许？",
    policyBasis: "贯彻社会冲突解决原则：符合构成要件原则上推定违法，但在具体法益冲突中可因正当化事由（违法阻却事由）排除不法。",
    branches: [
      {
        id: "b-2-1-unrecht-theory",
        code: "2.1",
        title: "违法性的本质与正当化一般原理",
        original: "Wesen der Rechtswidrigkeit & Rechtfertigungsprinzipien",
        summary: "确立不法的评价重心（结果无价值 vs 行为无价值）、刑民违法一元论与相对论，以及违法阻却背后的共通原理。",
        items: [
          {
            conceptId: "wrongfulness-essence",
            placementNote: "第二阶层的哲学心脏：不法重心在法益侵害（结果无价值）还是规范违反（行为无价值），以及法秩序统一性。",
            keywords: ["结果无价值", "行为无价值", "违法一元论", "违法相对论"],
          },
          {
            conceptId: "justification-principle",
            placementNote: "统摄所有违法阻却事由的一般原理：优越利益原则、利益欠缺原则（被害人承诺依据）与社会相当性。",
            keywords: ["违法阻却原理", "法益衡量", "利益欠缺", "社会相当性"],
          },
          {
            conceptId: "illegal-cause-delivery",
            placementNote: "检验「违法一元论 vs 违法相对论」的经典分论场景：民法不保护返还请求权的不法原因给付物，刑法上侵占是否违法。",
            keywords: ["不法原因给付", "法秩序统一性"],
          },
          {
            conceptId: "perjury",
            placementNote: "检验客观主义与主观主义不法观的经典分论场景：伪证罪之「虚假」采客观真实说还是主观记忆说。",
            keywords: ["伪证罪", "客观真实", "主观记忆"],
          },
        ],
      },
      {
        id: "b-2-2-justifications",
        code: "2.2",
        title: "具体正当化事由（正当防卫 · 紧急避险 · 被害人承诺）",
        original: "Notwehr, Notstand & Einwilligung",
        summary: "实务中最核心的一组出罪工具：防卫权、避险权、被害人承诺与正当权利行使都在本层阻却违法。",
        crossTierTip: "被害人承诺精准定位：传统二元论将「破坏意思自由罪（如侵入住宅、盗窃）」的同意作为「合意」归第一阶层，将「伤害身体、毁坏财物」的同意作为「被害人承诺」归本层（第二阶层）；罗克辛本人则主张二者统一在第一阶层排除构成要件。",
        items: [
          {
            conceptId: "self-defense",
            placementNote: "第二阶层最核心的法定正当化事由：兼具个人保全与法确证双重原理，因此不要求严格法益均衡。",
            keywords: ["正当防卫", "防卫过当", "法确证", "特殊防卫"],
          },
          {
            conceptId: "necessity",
            placementNote: "第二阶层正当化紧急避险（保护优越法益）；若法益同等（如生命对生命）则无法在本层正当化，需转入第三阶层检验免责紧急避险。",
            disputeNote: "「正当化紧急避险」位于第二阶层违法性；「免责紧急避险」位于第三阶层答责性（责任）。",
            keywords: ["紧急避险", "正当化紧急避险", "生命衡量"],
          },
          {
            conceptId: "consented-injury",
            placementNote: "「被害人承诺」阻却违法性的核心标杆：承诺伤害身体在何种限度内（轻伤/重伤、医疗美容/搏击）有效阻却违法。",
            disputeNote: "传统通说归第二阶层违法阻却；罗克辛等一元论学者将其前移至第一阶层构成要件阻却。",
            keywords: ["被害人承诺", "同意的伤害", "承诺限度", "良俗限制"],
          },
          {
            conceptId: "rights-exercise",
            placementNote: "以合法债权与自力救济抗辩财产罪的经典争议：正当权利行使在何种范围内阻却敲诈勒索或抢劫的违法性。",
            keywords: ["权利行使", "自力救济", "合法索债"],
          },
          {
            conceptId: "marital-rape",
            placementNote: "检验婚姻关系能否作为阻却违法事由或排除构成要件该当性的特殊分论争点。",
            keywords: ["婚内强奸", "婚姻承诺"],
          },
        ],
      },
      {
        id: "b-2-3-just-boundary",
        code: "2.3",
        title: "主观正当化要素与容许边界错误（偶然防卫 · 假想防卫）",
        original: "Subjektive Rechtfertigungselemente & Erlaubnistatbestandsirrtum",
        summary: "当客观防卫情状与主观防卫认识错位时——「有客观情状无主观认识（偶然防卫）」与「无客观情状误以为有（假想防卫）」——集中考验二、三阶层的接口。",
        crossTierTip: "跨阶层接口：偶然防卫检验第二阶层是否需要防卫意思；假想防卫（容许构成要件错误）虽起于第二阶层前提事实误认，但通说（法律效果限制罪责说）是在第三阶层排除「故意罪责」而不排除不法。",
        items: [
          {
            conceptId: "accidental-defense",
            placementNote: "检验第二阶层违法阻却是否要求「主观正当化要素（防卫意思）」的核心案例（结果无价值无罪说 vs 行为无价值未遂/既遂说）。",
            keywords: ["偶然防卫", "防卫意思", "主观正当化要素"],
          },
          {
            conceptId: "unknowingly-justified-actor",
            placementNote: "英美刑法中与「偶然防卫」完全对称的经典命题（Dadson 案规则 vs 客观正当化说）。",
            keywords: ["不知情的正当化行为人", "Dadson"],
          },
          {
            conceptId: "putative-defense",
            placementNote: "误以为存在不法侵害而实施反击（假想防卫）：不成立第二阶层正当防卫，转入故意排除与过失审查。",
            keywords: ["假想防卫", "防卫前提错误"],
          },
          {
            conceptId: "putative-justification-system",
            placementNote: "阶层论最著名的定位之争：假想防卫究竟阻却第一阶层故意（消极构成要件说）、阻却第三阶层故意罪责（法律效果限制罪责说），还是仅作禁止错误（严格罪责说）。",
            disputeNote: "横跨第一、二、三阶层：消极构成要件说归第一阶层；罗克辛等通说采限制罪责说，在第三阶层排除故意罪责，同时保留客观不法以允许共犯从属与正当防卫。",
            keywords: ["容许构成要件错误", "限制罪责说", "严格罪责说", "假想防卫定位"],
          },
        ],
      },
    ],
  },
  {
    id: "tier-3-verantwortlichkeit",
    numeral: "Ⅲ",
    title: "第三阶层：答责性（狭义罪责 + 预防必要性）",
    original: "Verantwortlichkeit (Schuld + Präventive Notwendigkeit)",
    question: "行为人就其违法行为是否具有个人可谴责性（狭义罪责），并且从刑事政策上看是否具有科处刑罚的预防必要性？",
    policyBasis: "罗克辛体系的独创重构：罪责是刑罚的上限（无罪责则无刑罚），但即便存在罪责，若因缺乏期待可能性等事由而无需预防，仍排除答责性。",
    branches: [
      {
        id: "b-3-1-schuld-capacity",
        code: "3.1",
        title: "狭义罪责的本质、责任能力与原因自由行为",
        original: "Schuldbegriff, Schuldfähigkeit & Actio libera in causa",
        summary: "审查行为人实施不法行为时是否具备辨认与控制能力，以及自陷无责任能力状态时如何维护责任主义。",
        items: [
          {
            conceptId: "culpability-essence",
            placementNote: "第三阶层的总论基础：从心理责任论、规范责任论发展到罗克辛「罪责 + 预防必要性 = 答责性」体系。",
            keywords: ["责任本质", "道义责任", "社会责任", "规范责任论", "答责性"],
          },
          {
            conceptId: "insanity",
            placementNote: "第三阶层首要阻却要素：精神障碍导致的无责任能力或限制责任能力（生物学与心理学混合标准）。",
            keywords: ["责任能力", "精神障碍", "辨认控制能力"],
          },
          {
            conceptId: "alic",
            placementNote: "责任能力与「行为与责任同时存在原则」的冲突焦点：故意或过失自陷醉酒后实施不法行为如何归责。",
            keywords: ["原因自由行为", "醉酒犯罪", "同时存在原则"],
          },
          {
            conceptId: "strict-liability",
            placementNote: "责任主义的底线防线：检验英美法「严格责任」与大陆法「无罪责即无刑罚」原则的张力。",
            keywords: ["严格责任", "责任主义"],
          },
        ],
      },
      {
        id: "b-3-2-mistake-law",
        code: "3.2",
        title: "违法性认识与禁止错误",
        original: "Unrechtsbewusstsein & Verbotsirrtum",
        summary: "自目的行为论与罗克辛体系定型以来，违法性认识（可能性）已与构成要件故意彻底分离，独立位于第三阶层审查。",
        items: [
          {
            conceptId: "mistake-of-law",
            placementNote: "第三阶层核心罪责要素：欠缺不可避免的违法性认识可能性时阻却罪责；可避免时减轻责任（责任说通说）。",
            disputeNote: "故意说曾将违法性认识放进故意之中；现代通说（责任说）将其固定在第三阶层。",
            keywords: ["违法性认识", "禁止错误", "法律认识错误", "责任说", "故意说"],
          },
        ],
      },
      {
        id: "b-3-3-excuse-prevention",
        code: "3.3",
        title: "免责事由与预防必要性排除（期待可能性 · 免责避险）",
        original: "Entschuldigungsgründe & Zumutbarkeit",
        summary: "罗克辛「答责性」最见功力之处：行为人虽仍有一定违法性认识与选择空间，但在极端压力下缺乏惩罚的预防必要性，依法免除答责。",
        items: [
          {
            conceptId: "expectability",
            placementNote: "第三阶层阻却答责的核心调节阀：在极端困境下不能期待行为人实施合法行为时，排除可非难性与预防必要性。",
            keywords: ["期待可能性", "超法规责任阻却", "家暴反杀"],
          },
          {
            conceptId: "excusing-necessity",
            placementNote: "德国刑法第 35 条典范：牺牲无辜生命以保全自己或亲属生命（如洞穴奇案、卡涅阿德斯木板），第二阶层仍属违法，但在第三阶层排除答责性。",
            keywords: ["免责紧急避险", "生命衡量", "电车难题", "击落客机"],
          },
          {
            conceptId: "self-harboring",
            placementNote: "期待可能性在分则妨害司法罪中的典型落位：本犯隐匿毁灭自己罪证之所以通常不另罚，正因第三阶层缺乏期待可能性。",
            keywords: ["本犯", "自毁证据", "窝藏包庇", "教唆伪证"],
          },
        ],
      },
    ],
  },
  {
    id: "tier-4-punishability",
    numeral: "Ⅳ",
    title: "第四层（不法与答责之外）：客观处罚条件与阻却刑罚事由",
    original: "Sonstige Strafbarkeitsvoraussetzungen",
    question: "在不法与答责均已成立之后，刑法是否还设置了独立于行为人主客观罪责之外的可罚性门槛或个人免罚事由？",
    policyBasis: "罗克辛在三阶层之外单列「其他可罚性前提」，严格区分影响不法/答责的实体要件与纯属刑事政策、程序经济考量的可罚性闸门。",
    branches: [
      {
        id: "b-4-1-opc",
        code: "4.1",
        title: "客观处罚条件与一身专属阻却刑罚事由",
        original: "Objektive Bedingungen der Strafbarkeit & Strafausschließungsgründe",
        summary: "区分「构成要件数额/情节」与真正「客观处罚条件」，并解释亲属间盗窃免罚等一身专属阻却刑罚事由为何不惠及共犯。",
        items: [
          {
            conceptId: "objective-punishment-conditions",
            placementNote: "位于不法与答责之外的补充筛选层：客观处罚条件无需行为人故意过失认识，但须严防架空责任主义。",
            keywords: ["客观处罚条件", "阻却刑罚事由", "数额较大", "一身专属"],
          },
        ],
      },
    ],
  },
  {
    id: "tier-5-forms",
    numeral: "Ⅴ",
    title: "犯罪的修正形态与特殊主体（横贯各阶层）",
    original: "Erscheinungsformen der Straftat (Versuch, Täterschaft & Teilnahme)",
    question: "行为尚未既遂（未遂/中止）、多人参与（正犯/共犯）或以企业单位名义实施时，如何修正适用三阶层？",
    policyBasis: "三阶层以「单独、故意、既遂、自然人作为犯」为原型；未遂、中止、共犯与单位犯罪是在原型之上构建的归责扩展与缩减规则。",
    branches: [
      {
        id: "b-5-1-stages",
        code: "5.1",
        title: "犯罪停止形态：着手、未遂、不能犯与中止",
        original: "Versuch, Untauglicher Versuch & Rücktritt",
        summary: "未遂的审查路径倒置为「先查主观犯意 → 再查客观着手与危险」；中止犯在罗克辛体系中因自愿回归法秩序而归入「个人解除刑罚事由 / 缺乏预防必要性」。",
        items: [
          {
            conceptId: "commencement",
            placementNote: "划定预备与未遂的第一阶层客观起点：罗克辛主张「直接接续行为与法益紧迫危险」综合基准。",
            keywords: ["实行着手", "构成要件提前实现", "实质步骤"],
          },
          {
            conceptId: "impossible-attempt",
            placementNote: "未遂犯的客观不法边界：向空床开枪等不能犯究竟因缺乏客观危险而无罪（客观危险说），还是因敌对法意思可罚（印象说）。",
            keywords: ["不能犯", "未遂处罚根据", "印象说", "具体危险说", "空床开枪"],
          },
          {
            conceptId: "impossible-attempt-cl",
            placementNote: "英美刑法中「事实不能未遂」与「纯粹法律不能」的对应界分（Shivpuri 案与 1981 年刑事未遂法）。",
            keywords: ["不能未遂", "事实不能", "法律不能"],
          },
          {
            conceptId: "withdrawal",
            placementNote: "罗克辛「刑罚目的说」的经典体现：行为人自动放弃或防果即丧失特别预防与一般预防必要性，作为个人解除刑罚事由减免处罚。",
            disputeNote: "位于不法与答责之后（或广义答责性内）的「个人解除刑罚事由」，不溯及否定已成立的未遂不法，故不惠及其他未中止的共犯。",
            keywords: ["中止犯", "自动性", "刑罚目的说", "黄金桥"],
          },
          {
            conceptId: "theft-completion",
            placementNote: "既遂与未遂界分的分论经典：盗窃罪采控制说、失控说还是失控加控制说。",
            keywords: ["盗窃既遂", "控制说", "失控说"],
          },
          {
            conceptId: "robbery-stages",
            placementNote: "结合犯的既未遂与加重形态难题：普通抢劫既遂标准与八种加重抢劫有无未遂。",
            keywords: ["抢劫既遂", "加重抢劫未遂"],
          },
          {
            conceptId: "drug-sale",
            placementNote: "分论抽象危险与既未遂提前化的代表：为贩卖而购入毒品究属既遂、未遂还是预备。",
            keywords: ["贩卖毒品", "代购毒品"],
          },
        ],
      },
      {
        id: "b-5-2-participation",
        code: "5.2",
        title: "正犯与共犯（罗克辛行为支配论与义务犯体系）",
        original: "Täterschaft und Teilnahme (Tatherrschaft & Pflichtdelikte)",
        summary: "罗克辛最具国际声望的教义学建树：以「行为支配（直接支配、意思支配、功能支配）」区分一般支配犯的正犯与共犯，另设「义务犯」规则统摄身份犯与不作为犯。",
        items: [
          {
            conceptId: "perpetration",
            placementNote: "参与论的核心枢纽：区分制 vs 单一正犯制，以及罗克辛创立的「行为支配论」如何界定共同正犯与共谋共同正犯。",
            keywords: ["正犯", "共犯", "行为支配论", "单一正犯", "共同正犯", "共谋共同正犯"],
          },
          {
            conceptId: "complicity-basis",
            placementNote: "回答教唆犯与帮助犯的处罚根据（因果共犯论/惹起说）及共犯对正犯的「限制从属性」（正犯只需具备第一、二阶层不法，无需第三阶层有责）。",
            keywords: ["因果共犯论", "限制从属性", "惹起说", "陷害教唆"],
          },
          {
            conceptId: "indirect-perpetration-org",
            placementNote: "罗克辛著名独创理论「组织支配（Organisationsherrschaft）」：幕后首脑利用可替代性层级组织机器，即便直接实行人有责，幕后人仍成立间接正犯。",
            keywords: ["间接正犯", "组织支配", "正犯后的正犯", "柏林墙射杀案"],
          },
          {
            conceptId: "neutral-aiding",
            placementNote: "客观归责与帮助犯不法的交汇点：售卖日用品、出租房屋、互联网通用技术服务在何种边界下构成可罚帮助。",
            keywords: ["中立帮助行为", "日常业务行为", "平台责任"],
          },
          {
            conceptId: "complicity-withdrawal",
            placementNote: "多人犯罪中脱离者如何切断物理与心理因果性，从而不再对其他共犯人后续既遂结果负责。",
            keywords: ["共犯脱离", "因果关系切断"],
          },
          {
            conceptId: "successive-complicity",
            placementNote: "实行中途加入的后行为人是否须对加入前已发生的暴力或结果负责（承继的共同正犯与帮助犯）。",
            keywords: ["承继共犯", "中途加入"],
          },
          {
            conceptId: "complicity-status",
            placementNote: "无身份者与有身份者共同犯罪时的定罪与量刑规则，直接对接罗克辛「义务犯」中「唯义务人可成正犯」命题。",
            keywords: ["共犯与身份", "真正身份犯", "义务犯"],
          },
          {
            conceptId: "one-sided-complicity",
            placementNote: "仅有单方意思联络时（片面帮助、片面共同正犯），按因果共犯论与行为支配论分别如何归责。",
            keywords: ["片面共犯", "片面帮助"],
          },
          {
            conceptId: "negligent-complicity-excess",
            placementNote: "参与论的边缘难题：过失能否成立共同正犯，以及共犯实行过限与教唆偏离如何归责。",
            keywords: ["过失共同正犯", "实行过限", "共犯过剩"],
          },
          {
            conceptId: "aiding-cybercrime",
            placementNote: "「共犯正犯化」与中立技术帮助的我国实务第一高发场域：帮信罪的明知认定与罪名定位。",
            keywords: ["帮信罪", "帮助信息网络犯罪活动罪", "共犯正犯化"],
          },
        ],
      },
      {
        id: "b-5-3-corporate",
        code: "5.3",
        title: "单位（法人）犯罪与企业刑事合规",
        original: "Unternehmensstrafrecht & Compliance",
        summary: "当犯罪主体从自然人扩展至法人组织时，如何重构组织体的不法归责与合规出罪/从宽定位。",
        items: [
          {
            conceptId: "corporate-liability",
            placementNote: "法人能否成为犯罪主体，以及代位责任、同一性原则与组织体责任三种归责模式的分野。",
            keywords: ["单位犯罪", "法人犯罪", "组织体责任"],
          },
          {
            conceptId: "corporate-compliance",
            placementNote: "有效的事前刑事合规计划究竟在第一阶层排除单位注意义务违反、在第三阶层阻却单位组织过错，还是仅作量刑情节。",
            keywords: ["企业合规", "刑事合规", "员工个人行为"],
          },
        ],
      },
    ],
  },
  {
    id: "tier-6-sanctions-special",
    numeral: "Ⅵ",
    title: "罪数竞合、刑罚量刑与分则法益具象",
    original: "Konkurrenzen, Rechtsfolgen & Besonderer Teil",
    question: "犯罪成立之后，数个构成要件竞合时如何定罪？刑罚如何依责量定？总论阶层如何在分则具体罪群中落地？",
    policyBasis: "从犯罪成立论迈向法律后果论与分则适用论，确保定罪不重复评价、量刑不逾越责任上限，并让分则各罪始终回到保护法益与阶层检验。",
    branches: [
      {
        id: "b-6-1-concurrence-punishment",
        code: "6.1",
        title: "罪数论、竞合论与刑罚量刑教义学",
        original: "Konkurrenzlehre & Strafzumessung",
        summary: "处理一行为或数行为触犯多个罪名时的竞合取舍，以及刑罚根据、责任刑幅、自首立功累犯与追诉时效。",
        items: [
          {
            conceptId: "crime-number",
            placementNote: "确立一罪与数罪的区分标准、交叉法条竞合与牵连犯界限，衔接定罪与量刑。",
            keywords: ["罪数论", "牵连犯", "法条交叉"],
          },
          {
            conceptId: "concurrence-sentencing",
            placementNote: "法条竞合（特别/吸收/补充）与想象竞合（从一重处断）的精确分界、不可罚事前事后行为与禁止重复评价。",
            keywords: ["法条竞合", "想象竞合", "不可罚事后行为", "禁止重复评价"],
          },
          {
            conceptId: "punishment-justification",
            placementNote: "刑罚论总纲：罗克辛「预防综合理论」主张责任划定刑罚上限、积极一般预防与特别预防在上限内决定刑量。",
            keywords: ["报应刑", "一般预防", "特别预防", "幅的理论", "责任刑"],
          },
          {
            conceptId: "sentencing-dogmatics",
            placementNote: "自首、立功、累犯与数罪并罚限制加重原则背后的预防与责任教义学机理。",
            keywords: ["自首", "立功", "累犯", "数罪并罚"],
          },
          {
            conceptId: "limitation",
            placementNote: "刑罚权消灭的时间界限：追诉时效的预防衰减根据与不受时效限制条款的溯及边界。",
            keywords: ["追诉时效"],
          },
          {
            conceptId: "money-laundering",
            placementNote: "「自洗钱」入罪后对传统「不可罚的事后行为」与竞合论规则的直接重塑。",
            keywords: ["洗钱罪", "自洗钱", "事后行为"],
          },
        ],
      },
      {
        id: "b-6-2-special-property",
        code: "6.2",
        title: "分则财产犯罪教义学群（法益 · 占有 · 处分）",
        original: "Vermögensdelikte",
        summary: "财产犯罪是总论法益论与构成要件解释最密集的试验田，围绕「本权 vs 占有」「转移占有 vs 交付处分」「个别财产 vs 整体财产」层层展开。",
        items: [
          {
            conceptId: "property-rechtsgut",
            placementNote: "分则财产罪群的上位法益根据（本权说 vs 占有说，法律财产说 vs 经济财产说），统领后续全部财产罪争议。",
            keywords: ["财产罪法益", "本权说", "占有说"],
          },
          {
            conceptId: "possession",
            placementNote: "界定盗窃罪与侵占罪第一阶层客观构成要件的核心分界：封缄物占有、死者占有与规范化占有。",
            keywords: ["刑法上的占有", "封缄物", "死者占有"],
          },
          {
            conceptId: "theft-act",
            placementNote: "盗窃罪第一阶层实行行为定型：秘密窃取说 vs 平和公开盗窃说，划清盗窃与抢夺边界。",
            keywords: ["秘密窃取", "公开盗窃", "平和取财"],
          },
          {
            conceptId: "embezzlement-object",
            placementNote: "侵占罪第一阶层犯罪对象边界：遗忘物与遗失物的区分及银行错转款项的归属定性。",
            keywords: ["遗忘物", "遗失物", "银行错转"],
          },
          {
            conceptId: "fraud-disposal",
            placementNote: "诈骗罪第一阶层不成文构成要件要素：受骗人的处分行为、处分意识与三角诈骗处分权限。",
            keywords: ["诈骗处分行为", "处分意识", "三角诈骗"],
          },
          {
            conceptId: "property-loss",
            placementNote: "诈骗罪结果要件的法益检验：整体财产减损说 vs 个别财产丧失说与黑吃黑诈骗定性。",
            keywords: ["财产损失", "整体财产", "个别财产", "黑吃黑"],
          },
          {
            conceptId: "machine-fraud-qr",
            placementNote: "数字时代「机器能否被骗」的构成要件检验：调换商家收款二维码与秘密划转手机支付定性。",
            keywords: ["机器诈骗", "二维码调包", "手机支付"],
          },
          {
            conceptId: "card-fraud-misuse",
            placementNote: "信用卡诈骗罪「冒用」与盗窃罪在 ATM 机及绑定第三方支付场景下的法条解释界限。",
            keywords: ["信用卡冒用", "ATM"],
          },
          {
            conceptId: "extortion-robbery-boundary",
            placementNote: "暴力胁迫取财型犯罪的构成要件阶梯：抢劫罪、敲诈勒索罪与诈骗罪交织时的精确界分。",
            keywords: ["敲诈勒索", "抢劫界分", "恐吓与欺骗"],
          },
          {
            conceptId: "robbery-extended",
            placementNote: "我国刑法第 269 条事后转化抢劫的前提行为门槛与入户抢劫的主观目的限定。",
            keywords: ["事后抢劫", "转化抢劫", "入户抢劫"],
          },
          {
            conceptId: "occupational-embezzlement",
            placementNote: "民营企业员工「利用职务便利」的占有控制判定，划清职务侵占罪与盗窃罪边界。",
            keywords: ["职务侵占", "职务便利"],
          },
        ],
      },
      {
        id: "b-6-3-special-other",
        code: "6.3",
        title: "分则人身、秩序与职务犯罪法益专题",
        original: "Personen-, Ordnungs- & Amtsdelikte",
        summary: "将总论保护法益、罪刑法定明确性与身份犯构成要件直接落实到绑架、拘禁、网络数据、口袋罪与受贿渎职领域。",
        items: [
          {
            conceptId: "kidnapping",
            placementNote: "绑架罪第一阶层实行行为构造（单一行为 vs 复合行为）与自由/财产双重法益定位。",
            keywords: ["绑架罪", "勒索目的"],
          },
          {
            conceptId: "unlawful-detention",
            placementNote: "非法拘禁罪保护法益（现实自由 vs 可能自由）及拘禁期间被害人逃跑自杀的结果加重归责。",
            keywords: ["非法拘禁", "现实自由", "可能自由"],
          },
          {
            conceptId: "provocation-offense",
            placementNote: "检验罪刑法定明确性原则的典型分论场域：寻衅滋事罪「流氓动机」限定与网络言论边界。",
            keywords: ["寻衅滋事", "流氓动机", "口袋罪"],
          },
          {
            conceptId: "data-cybercrime-rechtsgut",
            placementNote: "数字刑法的新型保护法益定位：电子数据安全、虚拟财产财物属性与网络爬虫授权边界。",
            keywords: ["数据犯罪", "虚拟财产", "爬虫"],
          },
          {
            conceptId: "bribery-rechtsgut",
            placementNote: "受贿罪保护法益之争（不可收买性说 vs 职务公正性说 vs 信赖保护说），决定期权受贿与事后受贿入罪边界。",
            keywords: ["受贿罪法益", "不可收买性", "期权受贿"],
          },
          {
            conceptId: "bribery-benefit",
            placementNote: "受贿罪「为他人谋取利益」的构成要件定位（客观要素 vs 主观要素）与感情投资、事后受贿处理。",
            keywords: ["为他人谋取利益", "事后受贿", "感情投资"],
          },
          {
            conceptId: "misappropriation",
            placementNote: "挪用公款罪「挪而未用」与「公款公用/私用」的实行行为界定，以暂时使用意思区别于贪污罪。",
            keywords: ["挪用公款", "挪而未用", "公款私用"],
          },
        ],
      },
    ],
  },
];

export type ConceptPlacement = {
  tierId: string;
  tierNumeral: string;
  tierTitle: string;
  branchId: string;
  branchCode: string;
  branchTitle: string;
  placementNote: string;
  disputeNote?: string;
};

let cachedMap: Map<string, ConceptPlacement> | null = null;

/** 按 conceptId 快速查询该专题在罗克辛目的理性阶层体系中的精确落位 */
export function findConceptPlacement(conceptId: string): ConceptPlacement | undefined {
  if (!cachedMap) {
    cachedMap = new Map();
    for (const tier of ROXIN_TREE) {
      for (const branch of tier.branches) {
        for (const item of branch.items) {
          if (!cachedMap.has(item.conceptId)) {
            cachedMap.set(item.conceptId, {
              tierId: tier.id,
              tierNumeral: tier.numeral,
              tierTitle: tier.title,
              branchId: branch.id,
              branchCode: branch.code,
              branchTitle: branch.title,
              placementNote: item.placementNote,
              disputeNote: item.disputeNote,
            });
          }
        }
      }
    }
  }
  return cachedMap.get(conceptId);
}

/** 获取知识树收录的全部去重 conceptId 列表（用于构建期不变量测试） */
export function allTreeConceptIds(): string[] {
  const ids = new Set<string>();
  for (const tier of ROXIN_TREE) {
    for (const branch of tier.branches) {
      for (const item of branch.items) ids.add(item.conceptId);
    }
  }
  return [...ids];
}
