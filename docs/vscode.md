# VS Code（Copilot harness）安裝與使用 openspec-lead

## 目錄

- [適用範圍與驗證狀態](#適用範圍與驗證狀態)：哪些內容還沒實測
- [1. 前置條件](#1-前置條件)：版本、帳號、專案狀態
- [2. 安裝](#2-安裝)：取得來源與版本檢查、複製、提交，以及 Windows 和 Claude Code 的做法
- [3. 確認 VS Code 已載入](#3-確認-vs-code-已載入)：需要使用者操作的檢查與 subagent 小檢查
- [4. 啟動](#4-啟動)：指令、權限、執行中的限制
- [5. 執行過程與產出](#5-執行過程與產出)：步驟順序、產出檔案、停止條件
- [6. agent 檔格式與 subagent 允許清單](#6-agent-檔格式與-subagent-允許清單)：和 Claude Code 的差異
- [7. 工具對照與調整](#7-工具對照與調整)：名稱對應、不存在的名稱、瀏覽器、縮減 evaluator 工具的原則
- [8. 疑難排解](#8-疑難排解)：依症狀查
- [9. Local harness 的差異](#9-local-harness-的差異)：已棄用，只列差異
- [10. 未實測清單](#10-未實測清單)：第一次在 VS Code 跑時要確認的項目

## 適用範圍與驗證狀態

- 主要讀者是協助安裝或執行的 AI agent。標「使用者操作」的步驟在 VS Code 介面裡，請使用者做，再依回報的結果判斷。
- 目標是 VS Code 的 Copilot harness。整套流程**只在 Claude Code 跑過，沒有在 VS Code 實測**。
- VS Code 的行為依 2027-01-01 查到的官方文件，出處附在各項後面。來自 GitHub issue 的會註明。不要把這裡的內容當成已驗證的結果回報。

## 1. 前置條件

- VS Code 用最新版，最低建議 1.147。用 `code --version` 查；沒有 `code` 指令時，請使用者從 VS Code 的「關於」查看。較舊的版本有 subagent 拿不到工具和引導訊息延遲的問題，見第 8 節。
- 已登入可以使用 Copilot 的 GitHub 帳號。Copilot harness 內建在 VS Code，不用另外裝 Copilot CLI。[[設定]][setup] [[harness]][harness]
- Copilot 目前不能用時（例如訂閱過期），仍然可以完成第 2 節的檔案安裝。第 3 節需要 Copilot 的檢查一律標「無法確認」，不要回報為通過，也不要進行第 4 節。
- `openspec --version` 可以執行。試跑環境裝的是 1.2.0，2.x 未實測。[[OpenSpec]][openspec]
- 目標專案是 git repo，跑過 `openspec init`，並有一個寫好 `tasks.md` 的 change。用 `openspec list --json` 確認。

## 2. 安裝

要複製的檔案，在來源和目標專案裡的相對路徑相同：

- `.github/skills/openspec-lead/`：整個資料夾，包含 `references/` 與 `templates/`
- `.github/agents/generator.agent.md`
- `.github/agents/code-reviewer.agent.md`
- `.github/agents/evaluator.agent.md`

下面的指令用 `S` 代表來源 repo、`T` 代表目標專案。每次開新的 shell 都要重新設定。

### macOS 與 Linux

1. 設定路徑。**兩個值都要換成實際的絕對路徑**，保留引號，路徑才可以有空格：

   ```bash
   S="/替換成/OpenspecLeadSkill"
   T="/替換成/目標專案"
   ```

2. 取得來源。已有本機副本就略過 clone，直接做下一步的版本檢查：

   ```bash
   git clone https://github.com/cardze/OpenspecLeadSkill.git "$S"
   ```

3. 確認來源是新版。輸出「舊版」就停下來告訴使用者，不要安裝：

   ```bash
   test -f "$S/docs/vscode.md" && test -f "$S/.github/skills/openspec-lead/SKILL.md" && echo 新版 || echo 舊版
   ```

   舊版的 skill 資料夾叫 `lead`，不適用這份說明。本機副本是舊版時，請使用者更新到 GitHub 的 `main`，或重新 clone 到另一個資料夾。

4. 檢查目標專案有沒有同名檔案。有任何輸出就先問使用者，下一步會覆蓋它們：

   ```bash
   ls -d "$T/.github/skills/openspec-lead" "$T"/.github/agents/{generator,code-reviewer,evaluator}.agent.md 2>/dev/null
   ```

5. 複製：

   ```bash
   mkdir -p "$T/.github/agents" "$T/.github/skills"
   cp -R "$S/.github/skills/openspec-lead" "$T/.github/skills/"
   cp "$S"/.github/agents/{generator,code-reviewer,evaluator}.agent.md "$T/.github/agents/"
   ```

6. 檢查內容和來源相同。沒有輸出才算通過：

   ```bash
   diff -r "$S/.github/skills/openspec-lead" "$T/.github/skills/openspec-lead"
   for a in generator code-reviewer evaluator; do diff "$S/.github/agents/$a.agent.md" "$T/.github/agents/$a.agent.md"; done
   ```

7. 提交，只包含這次安裝的檔案。lead 開工前會檢查 `git status`，有未提交的改動就會停下來問使用者：

   ```bash
   cd "$T"
   F=(.github/skills/openspec-lead .github/agents/{generator,code-reviewer,evaluator}.agent.md)
   git add -- "${F[@]}" && git commit -m "Add openspec-lead skill and agents" -- "${F[@]}"
   ```

### Windows

步驟和檢查項目相同，複製改用 PowerShell（**未實測**）：

```powershell
$S = "C:\替換成\OpenspecLeadSkill"
$T = "C:\替換成\目標專案"
Test-Path "$S\docs\vscode.md"   # True 才是新版
New-Item -ItemType Directory -Force "$T\.github\agents", "$T\.github\skills"
Copy-Item -Recurse -Force "$S\.github\skills\openspec-lead" "$T\.github\skills\"
"generator", "code-reviewer", "evaluator" | ForEach-Object { Copy-Item -Force "$S\.github\agents\$_.agent.md" "$T\.github\agents\" }
```

### 也要在 Claude Code 使用

上面的步驟只安裝 VS Code 用的檔案。Claude Code 從 `.claude/` 讀取，還要加上指向 `.github/` 的符號連結。先完成上面的安裝，再檢查有沒有同名檔案（macOS、Linux）。有任何輸出就先問使用者，不要往下做：

```bash
ls -d "$T/.claude/skills/openspec-lead" "$T"/.claude/agents/{generator,code-reviewer,evaluator}.md 2>/dev/null
```

```bash
cd "$T" && mkdir -p .claude/agents .claude/skills
ln -s ../../.github/skills/openspec-lead .claude/skills/openspec-lead
for a in generator code-reviewer evaluator; do ln -s "../../.github/agents/$a.agent.md" ".claude/agents/$a.md"; done
F=(.claude/skills/openspec-lead .claude/agents/{generator,code-reviewer,evaluator}.md)
git add -- "${F[@]}" && git commit -m "Link openspec-lead for Claude Code" -- "${F[@]}"
```

### 安裝的限制

- 不要改 skill 的資料夾名稱，它必須和 `SKILL.md` 的 `name` 相同。[[Skills]][skills]
- Copilot CLI 的 `.github/agents/` 和 `.claude/agents/` 都會讀，同一個 agent 以 `.github/agents/` 為準 [[CLI]][cli]；VS Code 是否相同未實測。

## 3. 確認 VS Code 已載入

第一次安裝、VS Code 更新，或改過 agent 檔之後都要做。

1. 使用者操作：打開專案根目錄並信任工作區，開新對話，**Session Target** 選 **Copilot**，agent 選 **Agent**。[[harness]][harness]
2. 使用者操作：從命令面板執行 **Chat: Open Customizations**，確認：
   - **Skills** 有 `openspec-lead`
   - **Agents** 有 `generator`、`code-reviewer`、`evaluator`，沒有檔案錯誤
   - **Tools** 有瀏覽器工具，而且已勾選（change 沒有網頁功能時可略過）
3. 使用者操作：在聊天輸入 `/`，確認選單有 `/openspec-lead`。
4. 在 Copilot 對話送出：

   ```text
   請用 evaluator subagent 做工具檢查，不要改任何檔案：打開 https://example.com，讀出標題，點頁面上的連結，回報每一步實際用到的工具名稱和結果。
   ```

   通過條件：聊天裡有 `evaluator` 的 subagent 紀錄，而且開頁、點擊、讀字都成功。
5. 在 Copilot 對話送出：

   ```text
   請用 generator subagent 做工具檢查：建立 tmp-tool-check.txt，讀回內容，再刪掉它。回報實際用到的工具名稱和結果。
   ```

   通過條件：有 `generator` 的 subagent 紀錄，而且 `git status` 沒有留下改動。

三個 agent 不在 agent 下拉選單是正常的：`user-invocable: false` 只是不讓人直接選，不影響主 agent 呼叫。[[Subagents]][subagents]

## 4. 啟動

1. 確認 `git status` 是乾淨的。
2. 使用者操作：開新對話，選 Copilot harness 和 Agent，不要從 Plan 模式開始。
3. 使用者操作：選權限。預設的 **Manual permissions** 可能在執行中等待核准。**Allow all** 會跳過一般確認，包括有破壞性的動作，要由使用者自己決定。[[權限]][approvals]
4. 送出 `/openspec-lead <change 名稱>`。只有一個進行中的 change 時可以省略名稱。

執行中的限制：

- **不要插話。** 執行中送出的訊息預設是引導（steer），會讓目前的回應停下。一定要送時用 **Add to Queue**，或先設定 `"chat.requestQueuing.defaultAction": "queue"`。[[聊天]][chat]
- **不要關掉這個 VS Code 視窗，也不要結束 VS Code。** session 本身可以在視窗關掉後繼續，但瀏覽器工具由視窗提供，視窗要保持連線。[[Agent Host]][agenthost]

## 5. 執行過程與產出

1. 準備：讀 change 文件；目前在預設分支時建立 `change/<名稱>` 分支；沒有 `openspec/verify-manual.md` 就建立。
2. 規劃：把 task 分成 A 基礎建設、B 純邏輯、C 使用者可見行為，再依「做完後真人能不能實際操作並驗證一個完整結果」組成切片，寫入 change 資料夾的 `slices.md`。tasks.md 的寫法讓人太晚才有東西可以操作時，lead 會先提出改法並**等使用者回覆一次**，同意才改。接著 `code-reviewer` 檢查一次分類，然後直接開工，不再等回覆。
3. 每個切片依序執行，一次只跑一個 subagent：`generator` 實作 → lead 跑編譯、型別檢查、migration，含 B 或 C 時加單元測試 → `code-reviewer` 靜態審查 → lead 把這一片的步驟寫進「真人驗收步驟」→ 含 C 時由 `evaluator` 實際操作驗證 → 提交一個本機 commit，不 push，也不等真人驗收。
4. 結束：列出各切片結果、未經完整驗證的 task 與原因，以及 `openspec/verify-manual.md` 的「真人驗收步驟」。

- 停止條件：同樣的錯誤連續兩次，或同一個切片呼叫 subagent 滿 8 次。停下時保留現場。完整規則在 `SKILL.md` 第 4 節，同樣錯誤的判斷方法在 `references/failure-handling.md`。
- 查進度：讀 `slices.md`。
- 查 lead 給 subagent 的內容：使用者在聊天點 **Open Subagent**，那是唯讀畫面。[[Subagents]][subagents]
- 接續中斷的工作：重新送出同一個指令，lead 會從第一個未完成的切片開始。有未提交的改動時會先問使用者。

## 6. agent 檔格式與 subagent 允許清單

| | Copilot harness | Claude Code |
|---|---|---|
| 位置 | `.github/agents/` | `.claude/agents/` |
| 檔名 | `.agent.md` 或 `.md` | `.md` |
| `tools` 格式 | 字串或陣列 | 逗號分隔的字串；本 repo 用陣列，試跑時可以讀取 |
| 工具名稱 | `read`、`search`、`edit`、`execute`、`web`、`todo`、`agent` | `Read`、`Grep`、`Edit`、`Bash` 等 |
| 呼叫 subagent | `task` | `Agent` |

出處：[[agent 檔參考]][agentref]。本 repo 兩邊共用一份檔案，`.claude/agents/` 是指向 `.github/agents/` 的符號連結。

**Copilot harness 不用填 subagent 允許清單。** `agents` 欄位只有 Local harness 支援，官方文件說不要搬到 Copilot 的 agent 檔。[[Subagents]][subagents]

openspec-lead 是 skill，由目前對話的 Agent 執行。依官方文件，一般的 Agent 可以用名稱呼叫自訂 subagent，所以不用額外設定（未實測）。前提：

- 不要從限制了 `tools`、又沒有 `agent` 的自訂 agent 啟動。
- 三個 agent 檔不能設 `disable-model-invocation: true`。

## 7. 工具對照與調整

### 名稱對照

別名不分大小寫。[[GitHub agent 設定]][ghagents]

| 檔案裡的名稱 | Copilot 對應 | 使用者 | 備註 |
|---|---|---|---|
| `Read` | `read` | 三個都有 | |
| `Grep`、`Glob` | `search` | generator、code-reviewer | |
| `Edit`、`Write` | `edit` | generator | |
| `Bash` | `execute` | 三個都有 | Windows 上是 PowerShell |
| `WebSearch`、`WebFetch` | `web` | generator | CLI 工具清單只有 `web_fetch`，能否搜尋網路未確認 [[CLI]][cli] |
| `TodoWrite` | `todo` | generator | |
| `browser/*` 開頭的 10 個 | 同名的內建瀏覽器工具 | evaluator | 和官方清單一致，前綴要保留 [[瀏覽器]][browser] |
| `mcp__Claude_Browser__*` | 無 | evaluator | Claude 桌面版專用 |

不存在的名稱：GitHub 文件寫明會被忽略，不會報錯。VS Code 編輯器可能顯示提示，文件說那不代表執行時失敗。因此名稱打錯也可能沒有任何錯誤，只是少了工具，一定要用第 3 節的小檢查確認。

### 查看與修改

1. 使用者操作：在 Copilot 對話打開 **Chat: Open Customizations** 的 **Tools** 分頁，查看並開關可用的工具。開關會影響使用同一個 harness 的其他對話。[[工具]][tools]
2. 修改 `.github/agents/*.agent.md` 的 `tools`。名稱以 VS Code 編輯器在 Copilot harness 下的自動完成為準。
3. 提交、開新對話，重做第 3 節的小檢查。

### evaluator 的瀏覽器

使用 VS Code 內建的瀏覽器工具，不需要 MCP server。[[瀏覽器]][browser] 沒有工具時，evaluator 會把網頁條件標為「無法驗證」並回報 BLOCKED。依序處理：

1. 確認設定 `workbench.browser.enableChatTools` 是開的，而且 **Tools** 分頁有勾選。
2. 組織政策可以停用這組工具，公司帳號請使用者問管理員。
3. 改用 Playwright 之類的 MCP server，並把 `<server 名稱>/*` 加進 evaluator 的 `tools`。有人回報自訂 subagent 找得到 MCP 工具卻不能呼叫（[vscode#353562][i353562]，查詢時未結案），加完要重做小檢查。
4. 仍然不行時，請使用者照「真人驗收步驟」操作，並記錄為未經 evaluator 驗證。不要用讀程式碼代替。

內建瀏覽器開的頁面沒有使用者的登入狀態。要登入的功能，在驗證手冊寫明測試帳號怎麼取得。

### 縮減 evaluator 工具的原則

Claude Code 試跑時從 70 個縮到 24 個。**這個數字和清單不適用於 Copilot**，要依下列原則從 **Tools** 分頁重新挑：

1. 從工作反推：只需要啟動程式、跑測試、讀手冊、操作畫面、交回報告。
2. 移除和驗證無關的整組工具，例如專案訊息、發布頁面、模擬器、遠端工作、畫圖。試跑時這類有 41 個，第一輪全沒用到。
3. 移除違反角色界線的工具：改檔案、再叫 subagent。Copilot 上是 `edit`、`agent`。
4. 移除會再載入更多東西的工具。Claude Code 上是 `Skill`、`ToolSearch`、`SearchPlugins`；Copilot 上類似的是 `skill`、`tool_search`。如果移除 `tool_search` 後少了需要的工具，就加回來。
5. 瀏覽器工具整組保留，包括這次沒用到的，不同功能會用到不同操作。
6. 縮完做第 3 節的小檢查，能開頁、點擊、讀字才算完成。

限制：有終端機就仍然能改檔案。evaluator 的「不改檔案」要靠提示詞，以及 lead 在呼叫前後比對 git 狀態。`code-reviewer` 也有終端機，只靠提示詞限制。

## 8. 疑難排解

| 症狀 | 處理 |
|---|---|
| 沒有 `/openspec-lead` | 確認路徑是 `.github/skills/openspec-lead/SKILL.md`、打開的是專案根目錄，再開新對話 |
| lead 找不到 agent | 確認是 Copilot harness，並檢查 **Agents** 分頁的檔案錯誤 |
| lead 自己寫程式 | 停止執行，要求它用 `generator` subagent，再從聊天確認真的有呼叫 |
| 叫成內建的 `code-review` | 指明要用 `code-reviewer`，兩者名稱相近 [[CLI]][cli] |
| generator 沒有改檔工具 | 更新 VS Code，不要從 Plan 模式開始，重做第 3 節。相關回報：[vscode#335438][i335438]（查詢時未結案）、[vscode#343716][i343716]（已隨 1.147 修正） |
| 插話後卡住 | 移除等待中的訊息、停止執行，再送出同一個啟動指令接續 |
| subagent 沒照 `AGENTS.md` 做 | 自訂 subagent 預設不會收到專案指示 [[CLI]][cli]；請 lead 把該檔列進「先讀這些檔案」 |
| 要看詳細紀錄 | 先開啟 `chat.agentHost.agentDebugLog.enabled` 再重現，從聊天的「...」選單選 **Show Agent Debug Logs**。紀錄可能含程式碼與路徑，分享前先檢查 [[除錯]][debug] |

插話卡住的背景：這套流程曾在執行中引導插話後，於第二次呼叫 subagent 時卡住。GitHub 有相近但不完全相同的回報（[vscode#344529][i344529]，查詢時未結案）。1.146 和 1.147 合併了兩個相關修正，是否解決這個情況未實測。

## 9. Local harness 的差異

Local 已棄用，官方說會在 2027 年 2 月移除，不建議使用。[[harness]][harness]

- 呼叫 subagent 用 `runSubagent`，使用者要在 **Configure Tools** 打開 **Run Subagent**。
- `agents` 允許清單寫在**發起呼叫的 agent 檔**，省略就是允許全部。openspec-lead 是 skill，用內建 Agent 啟動時不用填。只有自己寫 coordinator agent 時才需要：

  ```yaml
  tools: ['agent', 'read', 'search', 'edit', 'execute']
  agents: ['generator', 'code-reviewer', 'evaluator']
  ```

## 10. 未實測清單

- [ ] `/openspec-lead` 能啟動，並讀到 `references/` 與 `templates/`
- [ ] Agent 能用 `task` 呼叫三個 agent
- [ ] 不認得的工具名稱被忽略，其餘工具正常
- [ ] generator 能改檔，evaluator 能在 subagent 裡操作瀏覽器
- [ ] 完整跑完一個 change，停止條件有作用
- [ ] 排隊的訊息不會造成卡住
- [ ] 搭配 OpenSpec 2.x

[setup]: https://code.visualstudio.com/docs/setup/copilot
[harness]: https://code.visualstudio.com/docs/agents/run/agent-harnesses
[subagents]: https://code.visualstudio.com/docs/agents/run/subagents
[approvals]: https://code.visualstudio.com/docs/agents/run/approvals
[chat]: https://code.visualstudio.com/docs/chat/chat-overview
[agenthost]: https://code.visualstudio.com/docs/agents/concepts/agent-host
[agentref]: https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference
[tools]: https://code.visualstudio.com/docs/agents/run/tools
[browser]: https://code.visualstudio.com/docs/agents/run/browser-tools
[debug]: https://code.visualstudio.com/docs/agents/agent-troubleshooting/chat-debug-view
[ghagents]: https://docs.github.com/en/copilot/reference/custom-agents-configuration
[cli]: https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference
[openspec]: https://github.com/Fission-AI/OpenSpec
[i335438]: https://github.com/microsoft/vscode/issues/335438
[i343716]: https://github.com/microsoft/vscode/issues/343716
[i344529]: https://github.com/microsoft/vscode/issues/344529
[i353562]: https://github.com/microsoft/vscode/issues/353562
[skills]: https://code.visualstudio.com/docs/agents/reference/agent-skills-reference
