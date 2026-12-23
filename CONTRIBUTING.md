# 参与共建

欢迎法学研究者、法学生与开发者一起完善「法脉 刑法学」。目前最需要社区协助的是**核对 AI 起草的学术条目并补全原始文献出处**。

## 方式一：提交勘误（无需懂代码）

在网页任意条目旁点击「纠错」，或前往 [GitHub Issues](https://github.com/Mirai-Yan/jusradix/issues/new)，写明：

1. 条目编号或页面链接
2. 存在争议或错误的地方
3. 原始文献出处（作者、书名或期刊名、出版年份、页码）

## 方式二：核对并修改 YAML（提交 PR）

推荐在本地使用 Node.js 22（见 `.nvmrc`）：

```bash
npm install
npm run review:list           # 查看全部待核实条目
npm run review:list -- works  # 只看某一类实体
```

### 核对规范

1. 找到对应 YAML 文件（`content/` 目录下）。
2. 核对原始文献后，将 `status` 改为 `verified`，并在 `sources` 中补充出处：
   ```yaml
   status: verified
   sources:
     - work: welzel-strafrecht-11
       pages: "84-86"
   ```
   标为 `verified` 但缺少 `sources` 的条目会被校验器拦截。
3. 若发现学界存在重大争议或暂无法核实，将 `status` 改为 `disputed` 并在 `editorNote` 中说明原因。
4. 优先核对的三类高风险内容：**师承关系**、**学者的学说归属**、**先决树各分支的结论**。

### 提交前检查

每次提 PR 前请确保以下命令全部通过（GitHub Actions 也会自动运行）：

```bash
npm run validate
npm test
npm run lint
FM_ONLINE_DEMO=1 npm run build
```
