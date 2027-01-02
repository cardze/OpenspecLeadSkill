# skill 撰寫規範

新增或修改 `.github/skills/` 底下的 skill 時照這份做。主要目標是 VS Code 的 Copilot harness，同一份檔案也給 Claude Code 用。官方規定依 2027-01-02 查到的文件。

## 硬性規則

標「自動」的由檢查 script 判斷，其餘要自己看。

| 規則 | 來源 | 檢查 |
|---|---|---|
| `SKILL.md` 不超過 100 行，包含 frontmatter | 本 repo（官方建議是 500 行以內）[[標準]][spec] | 自動 |
| skill 資料夾裡的其他 `.md` 超過 100 行時，最前面要有「## 目錄」 | 本 repo，Claude 的官方建議相同 [[Claude 建議]][best] | 自動 |
| `name` 只用小寫英文、數字和連字號，最多 64 字，和資料夾同名。寫錯時 VS Code 不會載入，也可能沒有提示 | [[標準]][spec] [[VS Code]][vscode] | 自動 |
| `description` 有內容，最多 1024 字 | [[標準]][spec] [[VS Code]][vscode] | 自動 |
| `description` 寫清楚做什麼，以及什麼時候用 | [[標準]][spec] [[VS Code]][vscode] | 自己看 |
| skill 資料夾裡的每個檔案都由 `SKILL.md` 直接連結，用 `[說明](./相對路徑)`。沒有人連到的孤兒檔，或只有其他參照檔連到的檔案，都算違規 | 本 repo，依[[標準]][spec]「參照只離一層」的建議 | 自動 |
| 連結不能指向不存在的檔案，大小寫也要相同 | 本 repo | 自動 |

不要為了行數把不相關的規則擠成一行。放不下時，先刪模型本來就知道的內容，再把細節移到參照檔。

## 內容放在哪裡

| 位置 | 放什麼 |
|---|---|
| `SKILL.md` | 流程、每次都必須遵守的規則、停止條件，以及何時要讀哪一份參照檔 |
| `references/` | 只有特定情況才用到的細節 |
| `templates/` | 每次派工要填的欄位 |
| `.github/agents/` | 各個 subagent 的固定角色規則 |

- **重要規則不能只寫在參照檔或範本裡。** 試跑時，較小的模型沒有照做只寫在派工範本裡的「逐字貼上」。
- 移走細節時，`SKILL.md` 要留下兩件事：什麼情況下要讀那份檔案，以及漏讀也不能違反的底線。
- 同一個數字或上限只寫在一個地方，其他檔案指過去。

## 寫法

- 只寫模型不知道的事。不明顯的規則附上原因。
- 搬移或精簡時不順便改規則。要改規則就分開提交，才看得出試跑結果的差別來自哪裡。
- 改規則後，從同一個起點重跑真實任務，和前一版比較。

## 只在 Claude 有用的做法

共用的 skill 不要依賴這些做法，VS Code 的 skill 參考文件沒有列出它們：

- 在 `SKILL.md` 用 `${CLAUDE_SKILL_DIR}` 之類的變數，或用 `` !`指令` `` 插入指令輸出。[[Claude Code]][claude]
- 對話壓縮後，Claude Code 只保留每個 skill 的前 5,000 個 token，所以重要規則盡量往前放。這樣寫對 Copilot 無害，但沒有查到它有相同行為。[[Claude Code]][claude]

`argument-hint` 在 VS Code 和 Claude Code 都能用，但不在共通標準裡，其他工具可能不接受。

## 檢查

每次改完 skill、提交之前，在 repo 根目錄執行。需要 Node.js 20 以上，不用安裝套件，macOS、Linux 和 Windows 的指令相同：

```bash
node scripts/check-skills.mjs
```

它會檢查 `.github/skills/` 和 `.claude/skills/` 兩版。違反時列出檔案與原因，並以代碼 1 結束。改了檢查 script 本身，再執行：

```bash
node --test scripts/check-skills.test.mjs
```

推上 GitHub 時，[GitHub Actions](../.github/workflows/check-skills.yml) 會在 Linux 和 Windows 各跑一次這兩個指令。

[spec]: https://agentskills.io/specification
[vscode]: https://code.visualstudio.com/docs/agents/reference/agent-skills-reference
[best]: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
[claude]: https://code.claude.com/docs/en/skills
