export type JurId = "cn" | "de" | "jp" | "tw" | "uk-ew" | "us";

export type CompareCategory =
  | "基础与体系"
  | "客观不法与归责"
  | "正当化与责任"
  | "未遂共犯与竞合"
  | "分论与前沿";

export type CompareCell = {
  statute: string;
  stance: string;
  detail: string;
};

export type CompareRow = {
  id: string;
  title: string;
  category: CompareCategory;
  questionId: string;
  conceptId: string;
  coreDivergence: string;
  cells: Record<JurId, CompareCell>;
};

export const COMPARE_JUR_ORDER: { id: JurId; name: string; short: string }[] = [
  { id: "cn", name: "中国大陆", short: "中" },
  { id: "de", name: "德国", short: "德" },
  { id: "jp", name: "日本", short: "日" },
  { id: "tw", name: "台湾地区", short: "台" },
  { id: "uk-ew", name: "英格兰与威尔士", short: "英" },
  { id: "us", name: "美国", short: "美" },
];

export const COMPARE_CATEGORIES: CompareCategory[] = [
  "基础与体系",
  "客观不法与归责",
  "正当化与责任",
  "未遂共犯与竞合",
  "分论与前沿",
];

export const COMPARE_MATRIX: CompareRow[] = [
  {
    id: "cmp-crime-system",
    title: "犯罪论体系结构",
    category: "基础与体系",
    questionId: "q-system-structure",
    conceptId: "crime-system",
    coreDivergence: "平面四要件、大陆法阶层体系（三阶层 / 二阶层）与英美犯罪本体加抗辩的双层结构之争。",
    cells: {
      cn: { statute: "刑法第13条及实务传统", stance: "四要件与阶层并存转型", detail: "传统司法长期沿用四要件，当代法考与主流学界已全面转向三阶层或二阶层。" },
      de: { statute: "教义学通说", stance: "三阶层体系", detail: "构成要件该当性、违法性、有责性严格递进，先客观不法后主观可非难性。" },
      jp: { statute: "教义学通说", stance: "三阶层（部分二阶层）", detail: "主流采三阶层，但结果无价值阵营倾向强化构成要件的违法类型机能。" },
      tw: { statute: "教义学通说", stance: "三阶层为主（黄荣坚二阶层）", detail: "深度继受德国三阶层，同时存在极具影响力的二阶层（不法与罪责）路线。" },
      "uk-ew": { statute: "普通法判例体系", stance: "本体要件＋抗辩事由", detail: "以 Actus Reus（行为要件）与 Mens Rea（犯意要件）为核心，另设正当化与免责抗辩。" },
      us: { statute: "MPC §1.13 / §2.02", stance: "要素分析＋抗辩双层", detail: "模范刑法典精细拆解客观要素与四级犯意，并区分 Justification 与 Excuse 抗辩。" },
    },
  },
  {
    id: "cmp-task-rechtsgut",
    title: "刑法任务：法益保护 vs 规范效力 / 伤害原则",
    category: "基础与体系",
    questionId: "q-task",
    conceptId: "rechtsgut",
    coreDivergence: "刑法究竟保护先于立法的具体法益与防伤害底线，还是旨在稳固社会规范期待。",
    cells: {
      cn: { statute: "刑法第2条", stance: "法益保护论通说", detail: "主流学界以法益侵害说限缩入罪，同时兴起功能主义与规范维护视角反思风险刑法。" },
      de: { statute: "基本法比例原则", stance: "法益批判 vs 规范效力", detail: "罗克辛与许乃曼力主法益批判立法，雅科布斯与帕夫利克则主张保护规范效力。" },
      jp: { statute: "教义学通说", stance: "法益保护主义压倒优势", detail: "战后日本学界普遍以具体个人法益还原论警惕伦理化与抽象秩序化倾向。" },
      tw: { statute: "宪法比例原则", stance: "宪法化法益审查", detail: "高度重视将法益原则与大法官违宪审查相结合，检验过度入罪条文。" },
      "uk-ew": { statute: "Wolfenden 报告 / 哈特", stance: "伤害原则为主轴", detail: "自哈特—德夫林之辩以来，普遍排斥单纯以多数人道德厌恶动用刑罚。" },
      us: { statute: "范伯格 / 胡萨克", stance: "伤害原则与反过度犯罪化", detail: "以伤害原则＋冒犯原则划界，当代大力批判联邦监管罪名泛滥的过度犯罪化。" },
    },
  },
  {
    id: "cmp-causation",
    title: "因果关系与结果归责标准",
    category: "客观不法与归责",
    questionId: "q-causation-test",
    conceptId: "causation",
    coreDivergence: "从自然条件公式向相当因果关系、危险现实化与德国客观归责体系的演进。",
    cells: {
      cn: { statute: "司法实践与学界转型", stance: "相当因果向客观归责过渡", detail: "实务多用介入因素异常性检验，学界迅速普及德国客观归责与日本危险现实化说。" },
      de: { statute: "判例与教义学通说", stance: "客观归责理论通说", detail: "制造法不允许风险＋实现风险＋规范保护范围三阶过滤，高度重视被害人自我答责。" },
      jp: { statute: "最高裁判例（大阪南港案等）", stance: "危险现实化说", detail: "近三十年逐步超越旧相当因果关系说，聚焦结果是否为行为固有危险的现实化。" },
      tw: { statute: "最高法院近年判例", stance: "全面继受客观归责", detail: "林钰雄等学者推动下，实务与考试均广泛直接援用客观归责与自我答责框架。" },
      "uk-ew": { statute: "R v Pagett / R v Kennedy", stance: "事实因果＋法律因果", detail: "区分 But-for 事实因果与实质运行原因，被害人自由自愿注射毒品（Kennedy 案）切断归责。" },
      us: { statute: "MPC §2.03", stance: "实际原因＋近因（Proximate）", detail: "以「不致过于遥远或偶然」为近因过滤基准，注重介入行为是否独立不可预见。" },
    },
  },
  {
    id: "cmp-self-endangerment",
    title: "被害人自陷风险与参与自杀",
    category: "客观不法与归责",
    questionId: "q-self-endangerment",
    conceptId: "victim-consent-risk",
    coreDivergence: "被害人自主支配最后致死环节时，提供工具或毒品的参与人是否受自我答责保护。",
    cells: {
      cn: { statute: "刑法第232条及实务案例", stance: "区分支配与一般救助", detail: "单纯教唆帮助完全自主成年人自杀学界主流主张无罪，实务在极端情形仍审慎考量。" },
      de: { statute: "BGHSt 32, 262（海洛因案）", stance: "严格自我答责排除归责", detail: "被害人自主注射他人所供海洛因致死属参与自我危险化，提供者不成立过失致死。" },
      jp: { statute: "日本刑法第202条", stance: "单设自杀参与罪", detail: "立法明文处罚教唆帮助自杀（轻于普通杀人），避免在无罪与重罪杀人之间两难。" },
      tw: { statute: "台湾刑法第275条", stance: "单设加工自杀罪＋自我答责", detail: "故意加工自杀另设轻罪；过失场景（提供危险物品自用）则广泛适用自我答责排除归责。" },
      "uk-ew": { statute: "Suicide Act 1961 / Kennedy", stance: "单设协助自杀罪＋自主断链", detail: "协助自杀由特别法处罚；过失致死案（Kennedy）严格承认被害人自愿注射切断因果。" },
      us: { statute: "各州制定法 / MPC §210.5", stance: "单设协助自杀罪", detail: "多数州将促成或协助自杀单独立罪，不轻易直接定性为一级谋杀。" },
    },
  },
  {
    id: "cmp-aggravated-result",
    title: "结果加重犯与重罪谋杀规则",
    category: "客观不法与归责",
    questionId: "q-aggravated-basis",
    conceptId: "aggravated-result",
    coreDivergence: "如何清除客观结果责任残余：大陆法「直接性＋至少过失」vs 英美重罪谋杀规则反思。",
    cells: {
      cn: { statute: "刑法第234条第2款等", stance: "要求直接关联＋至少过失", detail: "学界通说坚持对加重结果至少须有过失（部分罪名如抢劫致死包含故意），排斥纯意外。" },
      de: { statute: "StGB §18", stance: "法定至少过失＋直接性要件", detail: "刑法总则明文规定对加重结果至少须有过失，判例更确立基本行为固有危险直接实现要件。" },
      jp: { statute: "判例与主流学说分歧", stance: "学界通说须有过失", detail: "早期判例仅要求因果关系，当代学界通说严格要求预见可能性与固有高度危险关联。" },
      tw: { statute: "台湾刑法第17条", stance: "总则明文「能预见」要件", detail: "法典明文以行为人「能预见」为结果加重犯底线，并继受德国直接危险性关联规则。" },
      "uk-ew": { statute: "Homicide Act 1957 s.1", stance: "废除推定谋杀、保留非法行为过失杀人", detail: "1957 年废除重罪谋杀规则，但仍保留「客观危险非法行为致死」（Constructive Manslaughter）。" },
      us: { statute: "各州 Felony Murder 规则", stance: "保留限缩版重罪谋杀", detail: "多数州保留「内在危险重罪致死即论谋杀」规则，学界（如胡萨克、德雷斯勒）持续猛烈批判。" },
    },
  },
  {
    id: "cmp-omission",
    title: "不作为保证人义务与见危不救",
    category: "客观不法与归责",
    questionId: "q-cl-omission",
    conceptId: "omission",
    coreDivergence: "保证人地位的形式来源 vs 实质功能二分，以及刑法是否设立一般「见危不救罪」。",
    cells: {
      cn: { statute: "刑法总则无明文规定", stance: "实质作为义务＋无一般救助罪", detail: "学界普遍超越形式四来源转向排他支配与实质功能说；目前不处罚陌生人单纯见危不救。" },
      de: { statute: "StGB §13 & §323c", stance: "保护与监督二分＋见危不救罪", detail: "总则明文规定不真正不作为等价性，同时第323c条设立轻刑的一般不救助罪。" },
      jp: { statute: "刑法无总则条文", stance: "排他支配说＋无一般救助罪", detail: "堀内捷三与山口厚等力主排他支配与事实承担基准，不设一般陌生人见危不救罪。" },
      tw: { statute: "台湾刑法第15条", stance: "总则明文保证人条款", detail: "第15条明定法律义务与危险前行为，学界深度吸收德国保护义务与安全义务二分法。" },
      "uk-ew": { statute: "R v Miller / R v Stone", stance: "严格限缩特定义务、无一般救助罪", detail: "坚持自由主义传统，仅在法定关系、自愿承接、合同与先行创险（Miller 案）时担责。" },
      us: { statute: "MPC §2.01(3)", stance: "原则不罚见危不救", detail: "绝大多数州严守无一般救助义务传统，仅极少数州设微罪「好撒玛利亚人」报告义务。" },
    },
  },
  {
    id: "cmp-self-defense",
    title: "正当防卫限度与防卫挑拨 / 反杀",
    category: "正当化与责任",
    questionId: "q-defense-proportionality",
    conceptId: "self-defense",
    coreDivergence: "「法无需向不法让步」的强防卫权，与法益均衡及社会伦理退避限制之间的拉锯。",
    cells: {
      cn: { statute: "刑法第20条（昆山案2018）", stance: "激活无限防卫＋告别唯结果论", detail: "昆山反杀案与 2020 指导意见大幅纠偏，强调立足防卫人行为时立场判断明显超过必要限度。" },
      de: { statute: "StGB §32", stance: "个人保全＋法确证二元论", detail: "原则不要求法益严格均衡，但对精神病人、轻微侵害与挑拨侵害施加社会伦理退避限制。" },
      jp: { statute: "日本刑法第36条", stance: "重视「不得已」与相当性", detail: "判例对武器对等与防卫手段相当性审查较严，且重视紧急行为中的积极加害意思限制。" },
      tw: { statute: "台湾刑法第23条", stance: "必要性为主＋权利滥用限缩", detail: "继受德国体系，原则不要求严格法益均衡，但在极端悬殊侵害时以权利滥用限缩。" },
      "uk-ew": { statute: "Criminal Law Act 1967 s.3", stance: "必要＋合理武力（无绝对退避义务）", detail: "家宅防卫者获更大宽容（除非极度不成比例），防卫必要性允许结合行为人诚实认知判断。" },
      us: { statute: "MPC §3.04 / Stand Your Ground", stance: "不退让法与城堡原则分化", detail: "多州通过「坚守阵地法」取消公共场所退避义务，致命防卫则须面临死亡或重伤的合理信念。" },
    },
  },
  {
    id: "cmp-putative-defense",
    title: "假想防卫（容许构成要件错误）",
    category: "正当化与责任",
    questionId: "q-erlaubnistatbestandsirrtum-theory",
    conceptId: "putative-justification-system",
    coreDivergence: "排除故意按过失处理背后的体系路径：法效果限制责任说、消极构成要件要素论、诚实信念 vs 合理信念。",
    cells: {
      cn: { statute: "司法通说与教义学", stance: "排除故意、有过失论过失", detail: "结论几乎一致排斥故意犯罪，学理上在二阶层事实错误说与法效果限制责任说间并存。" },
      de: { statute: "BGHSt 3, 105 / 通说", stance: "法效果限制责任说", detail: "保留构成要件故意以维持对恶意共犯的处罚，在责任阶层排除故意责任并准用过失法效果。" },
      jp: { statute: "最高裁判例", stance: "阻却故意说（消极要素或类推）", detail: "实务与学界通说稳定认定误想防卫阻却故意，仅在存在过失时成立过失犯。" },
      tw: { statute: "学界通说", stance: "法效果限制责任说 vs 负构成要素", detail: "林钰雄等力主法效果限制责任说，黄荣坚则以二阶层消极构成要件要素论直接排除故意。" },
      "uk-ew": { statute: "R v Williams (Gladstone) / CJIA 2008", stance: "诚实信念即可（即使不合理）", detail: "只要行为人诚实相信遭受攻击，哪怕这种错误并不合理，仍按其相信的事实评价防卫（醉酒误认除外）。" },
      us: { statute: "People v. Goetz (1986) / MPC", stance: "须具客观合理信念（多数州）", detail: "多数州要求自卫误认必须客观合理方能完全免罪；不合理诚实误认仅成立不完全自卫降格为过失杀人。" },
    },
  },
  {
    id: "cmp-necessity-life",
    title: "紧急避险性质与牺牲无辜生命",
    category: "正当化与责任",
    questionId: "q-trolley-airplane-shootdown",
    conceptId: "excusing-necessity",
    coreDivergence: "一元论与二分论（阻却违法 vs 阻却责任），以及为拯救多数人能否击落客机或牺牲无辜者。",
    cells: {
      cn: { statute: "刑法第21条", stance: "统一规定、学界呼吁引入二分说", detail: "法典未区分阻却违法与免责避险；学界通说禁止为保命牺牲他人生命，极端绝境倾向免责论。" },
      de: { statute: "StGB §34 / §35 / BVerfGE 115, 118", stance: "严格二分＋绝对禁止量化生命", detail: "明确区分正当化避险（§34）与免责避险（§35）；2006 宪法法院宣告授权击落客机违宪。" },
      jp: { statute: "日本刑法第37条", stance: "法益等价亦可避险（学界二分争议）", detail: "条文允许「未超过所避害程度」的等价避险，学界围绕阻却违法说与二分说长期争鸣。" },
      tw: { statute: "台湾刑法第24条", stance: "法典一元、学理继受德国二分", detail: "条文形式单一，但学界与实务普遍区分为阻却违法与阻却罪责避险，严禁生命功利算术。" },
      "uk-ew": { statute: "R v Dudley & Stephens (1884)", stance: "紧急避险绝不辩护谋杀", detail: "海难吃人案确立铁律：紧急避险不能作为故意杀人的抗辩（仅在连体婴分离等极罕见医疗案例外）。" },
      us: { statute: "MPC §3.02", stance: "功利较轻恶害选择（各州多排斥杀人）", detail: "模范刑法典理论上允许数量衡量（救多杀少），但多数州实务仍严禁以紧急避险正当化故意杀人。" },
    },
  },
  {
    id: "cmp-mistake-of-law",
    title: "违法性认识错误（禁止错误）",
    category: "正当化与责任",
    questionId: "q-mistake-of-law",
    conceptId: "mistake-of-law",
    coreDivergence: "「不知法不免责」古典格言向现代责任说（不可避免即阻却责任）的演进。",
    cells: {
      cn: { statute: "司法实践趋向实质化", stance: "从不知法不免责转向责任说", detail: "传统司法较严苛，近年在仿真枪、采伐等行政犯案件中逐步采纳违法性认识可能性免责。" },
      de: { statute: "StGB §17", stance: "法典确立责任说", detail: "明确规定禁止错误不可避免时阻却责任，可避免时仍成立故意犯但可减轻刑罚。" },
      jp: { statute: "日本刑法第38条第3项", stance: "判例严苛、学界通说责任说", detail: "法条规定不知法不阻却故意，但学界通说以具备违法性认识可能性作为独立责任要素。" },
      tw: { statute: "台湾刑法第16条", stance: "法典明文责任说", detail: "2005 年修法全面采纳德国责任说：有正当理由而无法避免者免除刑事责任。" },
      "uk-ew": { statute: "普通法传统", stance: "原则不知法不免责（极窄例外）", detail: "原则严守 Ignorantia juris non excusat，仅在官方误导或影响特定法定「不诚实」犯意时例外。" },
      us: { statute: "Lambert v. California / MPC §2.04", stance: "原则不免责＋官方信赖例外", detail: "纯消极不知行政登记义务（Lambert 案）或合理信赖官方权威解释时可获宪法正当程序免责。" },
    },
  },
  {
    id: "cmp-impossible-attempt",
    title: "不能犯与未遂犯危险判断",
    category: "未遂共犯与竞合",
    questionId: "q-danger-standard",
    conceptId: "impossible-attempt",
    coreDivergence: "纯客观事后危险、具体危险说、印象理论与英美主观处罚不能未遂之间的核心分歧。",
    cells: {
      cn: { statute: "刑法第23条", stance: "客观危险说渐成学界主流", detail: "实务曾受主观未遂论影响较广处罚不能犯，当代学界力主区分客观具体危险与迷信/绝对不能犯。" },
      de: { statute: "StGB §22 / §23 Abs. 3", stance: "印象理论＋重大无知减免", detail: "原则处罚不能未遂（基于法敌对意思动摇国民法信赖印象），仅对重大无知不能未遂免除或减轻。" },
      jp: { statute: "判例与学界通说", stance: "具体危险说 vs 修正客观危险说", detail: "判例重视一般人事前观察的危险感，学界则在具体危险说与山口厚客观危险说间激烈论战。" },
      tw: { statute: "台湾刑法第26条", stance: "2005 修法改采「无危险不罚」", detail: "明确规定行为不能发生犯罪结果又无危险者不罚，通说采重大无知或客观具体危险限定。" },
      "uk-ew": { statute: "Criminal Attempts Act 1981 s.1(2)", stance: "事实不能未遂全面可罚", detail: "1981 年制定法彻底推翻 Haughton v Smith，除法律不能外，只要按行为人相信的事实属犯罪即罚。" },
      us: { statute: "MPC §5.01(1)(a)", stance: "全面处罚事实不能未遂", detail: "模范刑法典采强烈主观主义，按行为人所相信的情况评价，事实不能一律不能免除未遂责任。" },
    },
  },
  {
    id: "cmp-perpetrator-org",
    title: "正犯与共犯区分及组织支配",
    category: "未遂共犯与竞合",
    questionId: "q-org-domination",
    conceptId: "indirect-perpetration-org",
    coreDivergence: "形式实行定型、德国犯罪支配与组织支配、日本共谋共同正犯与英美主从合一制。",
    cells: {
      cn: { statute: "刑法第26–29条", stance: "作用为主分工为辅的双轨制", detail: "法典以主犯从犯量刑为主线，学界深度展开形式客观说、犯罪支配论与组织支配论之争。" },
      de: { statute: "StGB §25 / BGHSt 40, 218", stance: "犯罪支配＋组织支配间接正犯", detail: "柏林墙射手案正式确立罗克辛「正犯背后的正犯」，利用可替代层级组织机器直接论间接正犯。" },
      jp: { statute: "日本刑法第60条及判例", stance: "共谋共同正犯（重要作用说）", detail: "不照搬德国组织支配，而以判例深厚的「共谋共同正犯」将幕后主导策划者纳入共同正犯。" },
      tw: { statute: "台湾刑法第28–30条", stance: "犯罪支配论通说", detail: "2005 修法删除共谋共同正犯旧释后，学界与实务全面转向德国功能性犯罪支配与组织支配。" },
      "uk-ew": { statute: "Accessories and Abettors Act 1861 / Jogee", stance: "主从同罚＋Jogee 收紧意图", detail: "实行人与帮助教唆人适用同一罪名刑幅；2016 年 Jogee 案废除过宽预见连坐，重申须具协助意图。" },
      us: { statute: "MPC §2.06 / Pinkerton 规则", stance: "共谋连带（联邦）与 MPC 限缩分化", detail: "联邦沿用严厉的 Pinkerton 共谋连带归责，MPC 则废除之而要求对共犯结果具备促进目的。" },
    },
  },
  {
    id: "cmp-neutral-aiding",
    title: "中立帮助行为与技术中立边界",
    category: "未遂共犯与竞合",
    questionId: "q-neutral-aiding-criterion",
    conceptId: "neutral-aiding",
    coreDivergence: "日常商业或通用网络技术服务客观促进他人犯罪时，如何划定社会分工自由的免责防线。",
    cells: {
      cn: { statute: "刑法第287条之二（帮信罪）", stance: "客观异常＋明知风控限缩", detail: "在帮信罪扩张背景下，学界大力引入中立帮助与合规注意义务划定通用云服务与黑产定制界限。" },
      de: { statute: "BGHSt 46, 107", stance: "罗克辛二分折中说（判例采纳）", detail: "确知对方犯罪意图时原则可罚；仅未必预见时受信赖原则保护，唯对方呈明显犯罪倾向才入罪。" },
      jp: { statute: "最高裁判例（Winny 案等）", stance: "法益衡量与客观风险实质升高", detail: "Winny 软件案确立重要先例：通用中立软件开发者须明知且专门助长侵权方构成帮助犯。" },
      tw: { statute: "学界通说", stance: "继受德国主客观折中与社会角色论", detail: "多援引罗克辛案型二分与客观归责允许风险，限制日常商业交易动辄被追究帮助犯。" },
      "uk-ew": { statute: "National Coal Board / Jogee", stance: "须具真实知情与促进意图", detail: "单纯日常供货哪怕有所怀疑亦不构成帮助；须确知核心犯罪事实且有意协助鼓励。" },
      us: { statute: "US v. Falcone / Direct Sales", stance: "须具「利害关联与促成目的」", detail: "普通商品销售者仅知买方违法通常不构成共犯，唯以异常溢价或专门定制介入交易才入罪。" },
    },
  },
  {
    id: "cmp-negligent-complicity",
    title: "过失共同正犯的承认与否",
    category: "未遂共犯与竞合",
    questionId: "q-negligent-co-perpetration",
    conceptId: "negligent-complicity-excess",
    coreDivergence: "多人集体疏忽酿成事故且无法查清个人因果时，能否用「过失共同正犯」破解证明僵局。",
    cells: {
      cn: { statute: "刑法第25条第2款", stance: "法典明文否认、学界有条件反思", detail: "法条明言二人以上共同过失犯罪不以共同犯罪论处；部分学者探讨在共同注意义务下例外承认。" },
      de: { statute: "StGB §25 Abs. 2", stance: "通说坚决否认", detail: "犯罪支配要求共同犯罪决意，过失缺乏目的支配，必须各自独立检验因果与过失（按同时犯处理）。" },
      jp: { statute: "最高裁 1953 判例", stance: "判例与行为共同说有条件肯定", detail: "日本判例在共同承担并违反同一注意义务的场合肯定过失共同正犯，成为比较法最鲜明特色。" },
      tw: { statute: "台湾刑法第28条", stance: "通说否认（限故意共同实行）", detail: "与德国立场一致，强调共同正犯以共同故意联络为前提，过失仅成立同时犯分别归责。" },
      "uk-ew": { statute: "普通法判例", stance: "原则各自独立检验过失与因果", detail: "极少在过失犯罪中使用共犯框架，而是分别审查每一参与者是否违反注意义务并实质促成结果。" },
      us: { statute: "MPC §2.06(4)", stance: "结果过失允许协助危险行为归责", detail: "当行为人故意协助他人实施某种危险行为（如飙车），对由此引发的过失死亡结果可承担共犯过失责。" },
    },
  },
  {
    id: "cmp-property-rechtsgut",
    title: "盗窃罪保护法益与机器取财",
    category: "分论与前沿",
    questionId: "q-machine-can-be-deceived",
    conceptId: "machine-fraud-qr",
    coreDivergence: "所有权本权 vs 事实占有秩序，以及面对无意识机器（ATM、支付系统）如何划分盗窃与电脑诈骗。",
    cells: {
      cn: { statute: "刑法第264 / 266 / 196条", stance: "机器不能被骗（盗窃 vs 信用卡诈骗）", detail: "通说坚持机器不能被骗归入盗窃罪，但立法将冒用信用卡取款纳入信用卡诈骗，二维码调包争议激烈。" },
      de: { statute: "StGB §242 & §263a", stance: "所有权＋专设电脑诈骗罪", detail: "传统盗窃重在打破占有侵害所有权，同时专门增设第263a条「电脑诈骗罪」填补机器不能被骗漏洞。" },
      jp: { statute: "日本刑法第235条 & 第246条之二", stance: "占有说强势＋专设电子计算机使用诈骗罪", detail: "占有说与平稳占有说居主流，并单设电子计算机使用诈骗罪精准规制操纵支付系统牟利。" },
      tw: { statute: "台湾刑法第320条 & 第339条之三", stance: "所有权与持有＋不正方法由付款设备取财罪", detail: "立法专门增设针对自动付款设备与电脑系统的特别诈骗罪，彻底免去强套普通诈骗的争议。" },
      "uk-ew": { statute: "Theft Act 1968 / Fraud Act 2006", stance: "广义不诚实占有侵占＋宽泛欺诈罪", detail: "英国盗窃法涵摄占有与控制（Turner 案窃回己车亦论盗窃），2006 欺诈法明文允许机器作为虚伪陈述对象。" },
      us: { statute: "MPC §223 / CFAA", stance: "统一盗窃罪（Consolidated Theft）", detail: "模范刑法典将盗窃、侵占与欺诈整合为统一盗窃体系，显著消解传统财产罪间的技术性界线困境。" },
    },
  },
  {
    id: "cmp-abstract-danger",
    title: "抽象危险犯反证出罪与风险刑法",
    category: "分论与前沿",
    questionId: "q-abstract-danger-rebuttal",
    conceptId: "endangerment-offenses",
    coreDivergence: "当个案能确证绝对不存在任何法益危险时，司法能否允许反证排除抽象危险犯成立。",
    cells: {
      cn: { statute: "刑法第133条之一（醉驾等）", stance: "实质限缩与但书出罪并用", detail: "学界通说与 2023 醉驾新规共同推进实质限缩，在封闭空地挪车等无公共危险场景广泛不作为犯罪处理。" },
      de: { statute: "StGB §306a / §316", stance: "有限反证与适性犯二分", detail: "原则维持立法推定权威，但在绝对排除任何危险的极端空屋放火等案中探讨目的论限缩。" },
      jp: { statute: "学界主流", stance: "准抽象危险犯与实质反证说兴起", detail: "山口厚、井田良等均高度重视在构成要件层面审查客观危险能力，抵制无危险处罚。" },
      tw: { statute: "台湾刑法第185条之三", stance: "大法官与学界严审抽象危险合宪性", detail: "广泛运用宪法比例原则与适性犯解释框架，防止抽象危险犯掏空法益保护底线。" },
      "uk-ew": { statute: "监管制定法（如 Road Traffic Act）", stance: "制定法严格适用为主", detail: "议会主权下对酒驾等法定标准严格执法，较少以司法实质反证直接架空明文标准。" },
      us: { statute: "DUI Per Se 法案", stance: "法定数值推定（Per Se）不可反驳", detail: "血液酒精浓度达法定阈值即自动构成 Per Se 醉驾，但学界持续以过度犯罪化批判非必要预防性立法。" },
    },
  },
  {
    id: "cmp-corporate-compliance",
    title: "单位犯罪归责模式与刑事合规出罪",
    category: "分论与前沿",
    questionId: "q-compliance-dogmatic-place",
    conceptId: "corporate-compliance",
    coreDivergence: "代位责任、同一视原理还是组织体责任，以及事前有效合规计划能否成为实体出罪防火墙。",
    cells: {
      cn: { statute: "刑法第30–31条及涉案企业合规改革", stance: "程序合规不起诉为主、学界推实体出罪", detail: "2020 年起大规模推进合规不起诉试点，学界正推动将事前有效合规确立为组织过错排除事由。" },
      de: { statute: "OWiG §30 / §130", stance: "秩序违反高额罚金（无形式单位刑责）", detail: "坚守个人责任传统未设单位刑法，但借由秩序违反法处罚企业违反合规监督义务并科处巨额罚款。" },
      jp: { statute: "两罚规定及最高裁判例", stance: "过失推定说（证明已尽选任监督免责）", detail: "判例以推定法人存在选任监督过失解释两罚规定，企业证明已建立严密合规管理体系可获实体免责。" },
      tw: { statute: "特别刑法两罚规定", stance: "实务偏重行政罚＋特别法两罚", detail: "普通刑法原则仅罚自然人，在环保、食安与金融特别法中采两罚制并逐步引入合规抗辩考量。" },
      "uk-ew": { statute: "Bribery Act 2010 s.7 / ECCTA 2023", stance: "「充分合规程序」法定绝对抗辩", detail: "英国反贿赂法首创「未能防止贿赂罪」，同时明文规定企业证明具备充分合规程序即享法定完全出罪抗辩。" },
      us: { statute: "USSG §8B2.1 / DOJ 合规指南", stance: "宽泛代位归责＋合规大幅减刑/暂缓起诉", detail: "实体上奉行严厉的雇主代位责任，但在检方起诉裁量（DPA/NPA）与联邦量刑指南中给予有效合规巨大减免。" },
    },
  },
  {
    id: "cmp-double-evaluation",
    title: "禁止重复评价与量刑基准结构",
    category: "未遂共犯与竞合",
    questionId: "q-double-evaluation-prohibition",
    conceptId: "concurrence-sentencing",
    coreDivergence: "责任刑是「幅度」还是「点」，以及构成要件既已评价过的事实如何在量刑中彻底剥离。",
    cells: {
      cn: { statute: "最高法量刑指导意见", stance: "基准刑＋百分比调节（禁止重复评价）", detail: "通过量刑规范化步骤确定起点刑、基准刑与情节调节，明文禁止将入罪事实二次从重。" },
      de: { statute: "StGB §46 Abs. 3", stance: "法典明文禁止重复评价＋幅的理论", detail: "刑法总则第46条第3款硬性规定法定构成要件特征不得在量刑时重复考量，量刑采责任刑幅的理论。" },
      jp: { statute: "裁判员量刑数据库实践", stance: "幅的理论与类型化量刑行情", detail: "以责任刑幅度为框架结合同类案件量刑分布，严格剥离定罪必备要素的重复加重。" },
      tw: { statute: "台湾刑法第57条", stance: "继受德国幅的理论与禁止重复评价", detail: "实务与学界反复援引禁止重复评价原则撤销将「构成要件手段」再次作为从重理由的原审量刑。" },
      "uk-ew": { statute: "Sentencing Council Guidelines", stance: "罪责与损害分级量刑矩阵", detail: "通过精细的官方量刑指南划分「高度/中度/低度罪责与损害」起点，明确列出不得重复计入的定罪要素。" },
      us: { statute: "Federal Sentencing Guidelines", stance: "网格积分制＋Booker 案转为建议性", detail: "以基础分值加减具体增强情节精准量化刑期，2005 年 Booker 案后转为法官须考量的建议性基准。" },
    },
  },
];
