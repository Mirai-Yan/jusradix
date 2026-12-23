# 法脉 刑法学

顺着具体争议，一路追到各家学说的根本分歧。按学说史组织的刑法学习工具，覆盖英格兰与威尔士、美国、德国、日本、台湾地区、中国大陆六个法域。

## 当前收录规模

由 `npm run validate` 自动统计：

| 维度 | 数量 | 说明 |
|---|---|---|
| 法域 | 6 | 德国、日本、台湾地区、中国大陆、英格兰与威尔士、美国 |
| 专题概念 | 74 | 涵盖刑法基础论、犯罪论体系、构成要件、主观要件、违法性、责任、未完成形态、共犯论、刑罚论及分论高频专题 |
| 争议问题 | 147 | 配有 203 条有类型先决关系、16 种根据论学说与 195 条学说立场 |
| 罪名卡片 | 448 | 按刑法分则章节索引，支持按罪名与条文号检索 |
| 学者与文献 | 78 位学者 / 211 部文献 | 含 220 个演化事件、12 组学者对话、4 条学术光谱与 114 条教科书论述 |
| 基础词条 | 126 | 正文虚线下划线即点即看释义 |

## 主要功能

| 功能 | 位置 | 说明 |
|---|---|---|
| 全局检索 | 顶栏 `⌘K` / `Ctrl+K` | 一次检索全部问题、专题、罪名与学者 |
| 提问与先决树 | `/`、`/ask/`、`/question/[id]/` | 展开先决问题根系图，支持「全貌」与「逐步推导」双视图切换 |
| 案例剖析 | `/case/` | 先与 AI 确认口语案情，再定位争点并对照知识库学说结论；支持复制 Markdown 与打印 |
| 繁星图 | `/graph/` | 2D / 3D 刑法概念图谱，支持素纸、松烟、砚墨三套学术主题与悬停流光连线 |
| 根据论透镜与光谱 | `/lens/`、`/spectrum/` | 固定一种根据论看一贯结论，或沿时间轴观察学者立场漂移 |
| 罪名卡片 | `/crimes/`、`/crime/[id]/` | 按分则章节与条文号速查保护法益、要件与主要争点 |
| 练习与自测 | `/practice/` | 不经大模型，由知识库自动出题并本地/云端记录进度 |
| AI 助教 | 全站右下角「问 AI」与划词提问 | 结合当前页知识库内容随问随答 |
| 个人资料库（本机版） | `/library/` | 上传 PDF / DOCX / TXT / MD，全文检索、摘录卡片并只依据本人资料提问 |
| 审核台 | `/review/`、`npm run review:list` | 支持筛选、搜索与分页核对内容状态 |

## 本地运行

推荐使用 Node.js 22（见 `.nvmrc`）：

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run validate   # 校验 content/ 下的全部 YAML（引用、奇点、先决无环）
npm test           # 单元测试（图算法、检索、Bundle 切片、主题对比度、AI 防幻觉）
npm run lint       # ESLint 检查
npm run build      # 先校验再构建
npm start          # 运行生产服务（http://localhost:4000）
```

### 部署到 Netlify（线上演示版）

1. 将仓库推送到 GitHub。`.gitignore` 已排除 `.env.local`、`content/_private/`、`.cache/`、`data/`，私有文件不会上传，构建前会由 `scripts/check-deploy.mjs` 自动复核。
2. 在 Netlify 选择 Import from Git，`netlify.toml` 已配置好 Node 22、`FM_ONLINE_DEMO=1` 与构建命令。
3. 在 Netlify 后台 Environment variables 中配置 `DEEPSEEK_API_KEY`，公开部署建议同时设置 `ACCESS_CODE`。

`FM_ONLINE_DEMO=1` 模式下：账号同步与个人资料库关闭，练习进度、主题与收藏保存在浏览器本地；纠错入口自动指向预填好条目编号的 GitHub Issue；AI 缓存自动回退至无服务器临时目录。

## 内容组织与审核

全部公共内容位于 `content/` 下的 YAML 文件中，字段定义见 `src/lib/schema.ts`。所有 AI 起草的条目初始为 `status: draft`，核对原始文献并补齐 `sources` 后方可标为 `verified`。详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 开源许可

- 源代码遵循 [MIT License](LICENSE)。
- `content/` 下的结构化知识库内容遵循 [CC BY-NC-SA 4.0](CONTENT_LICENSE)。
