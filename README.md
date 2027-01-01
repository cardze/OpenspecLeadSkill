# OpenSpec lead skill

給 VS Code Copilot harness 用的 skill 與 agent 檔案，用來實作 [OpenSpec](https://github.com/Fission-AI/OpenSpec) change。

把 `.github/agents` 和 `.github/skills/lead` 複製到目標專案的 `.github` 底下，專案要先跑過 `openspec init` 並有一個寫好 tasks.md 的 change。接著在聊天輸入 `/lead <change 名稱>`。

| 檔案 | 內容 |
|---|---|
| `.github/skills/lead/SKILL.md` | 分類、切片、派工與失敗處理 |
| `.github/skills/lead/templates/` | 每次派工時填入的內容，以及切片紀錄的格式 |
| `.github/agents/` | generator、code-reviewer、evaluator 的固定角色規則 |
