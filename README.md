# OpenSpec lead skill

用來實作 [OpenSpec](https://github.com/Fission-AI/OpenSpec) change 的 skill 與 agent 檔案，VS Code 的 Copilot harness 和 Claude Code 共用同一份規則。

## 使用

目標專案要先跑過 `openspec init`，並有一個寫好 tasks.md 的 change。在這個 repo 的根目錄執行：

```bash
T="/替換成/目標專案的絕對路徑"; mkdir -p "$T/.github" "$T/.claude" && cp -R .github/agents .github/skills "$T/.github/" && cp -R .claude/agents .claude/skills "$T/.claude/"
```

接著在聊天輸入 `/openspec-lead <change 名稱>`，兩個平台都一樣。

在 VS Code 上使用，請看 [VS Code 安裝與使用說明](docs/vscode.md)。VS Code 的部分還沒有實測過。

## 檔案

| 檔案 | 內容 |
|---|---|
| `.github/skills/openspec-lead/SKILL.md` | 分類、切片、派工與失敗處理 |
| `.github/skills/openspec-lead/templates/` | 每次派工時填入的內容，以及切片紀錄的格式 |
| `.github/skills/openspec-lead/references/` | 特定情況才讀的細節：失敗處理、驗證手冊的寫法、tasks.md 的調整建議 |
| `.github/agents/` | generator、code-reviewer、evaluator 的固定角色規則 |
| `.claude/` | 給 Claude Code 讀的符號連結，指向上面的檔案 |
| `docs/skill-authoring.md` | skill 撰寫規範，改 skill 前先讀 |
| `scripts/check-skills.mjs` | 檢查 skill 是否符合規範 |

只改 `.github` 底下的檔案，`.claude` 會跟著變。改完執行 `node scripts/check-skills.mjs`。agent 的 `tools` 用 Claude Code 的工具名稱，GitHub 文件把這些名稱列為 Copilot 也接受的別名。

evaluator 的瀏覽器工具兩個平台名稱不同，所以兩種都列：`mcp__Claude_Browser__*` 是 Claude 桌面版的內建瀏覽器，`browser/*` 開頭的是 VS Code 的內建瀏覽器。各平台會略過不認得的名稱。要用其他瀏覽器工具（例如 Chrome 擴充功能或 Playwright MCP）時，自己加進 `tools`。
