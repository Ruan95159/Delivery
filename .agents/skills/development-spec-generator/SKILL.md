---
name: development-spec-generator
description: 讀取需求、架構與資料模型文件，建立 AGENTS.md、CLAUDE.md、/doc/project-memory.md 與 /doc/todo.md，制定專案開發規範與任務清單。
---

# 開發規範與任務初始化技能 (Development Spec Generator Skill)

此技能指引 AI 擔任主導開發者 / 專案經理（Lead Developer / Project Manager），自動讀取專案中的前置文件（需求規格書 `/doc/requirements.md`、架構設計文件 `/doc/architecture.md`、資料模型設計文件 `/doc/data-model.md`），並依據指定的技術棧與資安規範，生成專案的開發規範文件、協作規則、專案記憶，以及優先級任務清單。

## 技術棧與部署設定 (Tech Stack & Deployment)

- **後端 (Backend)**：FastAPI (Python)
- **前端 (Frontend)**：React (JavaScript/TypeScript)
- **本地資料庫 (Local DB)**：SQLite
- **正式資料庫 (Production DB)**：Render PostgreSQL
- **正式部署平台 (Hosting Platform)**：Render.com

---

## 執行限制與原則 (Constraints & Principles)

1. **先決條件檢查 (Prerequisite Check)**：
   - 執行時必須先檢查專案根目錄下是否同時存在 `/doc/requirements.md`、`/doc/architecture.md`、及 `/doc/data-model.md` 檔案。
   - 若有任何一個檔案不存在，必須**立即停止執行**，並明確輸出「缺少哪些前置文件」的提示。

2. **嚴格的資安規範 (Strict Security Rules)**：
   - 規範中必須強制禁止將任何金鑰（API Key）、密碼、Token、資料庫連線字串等機密資訊硬編碼（Hardcode）在程式中或提交至 Git 倉庫。
   - 必須規範使用環境變數與 `.env.example` 來說明所需設定，並指明將 `.env` 加入 `.gitignore` 檔案。

3. **專案記憶更新機制 (Project Memory Rules)**：
   - `/doc/project-memory.md` 是用來記錄專案中長期有效決策的單一真實來源。
   - 必須包含明確的**更新規則**：僅在確認新決策、修改既有決策或發現重要限制時更新，且每次更新必須詳細記錄**日期、原因與影響範圍**。

4. **待辦任務優先級 (Todo List Prioritization)**：
   - `/doc/todo.md` 必須依據優先級（如 High/Medium/Low）進行排序。
   - 每個項目必須包含：功能名稱、描述、狀態（`Todo` / `In Progress` / `Done`）、相依關係（Dependencies）、及驗收條件（Acceptance Criteria）。
   - **絕對不得將未確認的需求或列在「待確認事項」中的項目列為可直接開發項目（Status 應標記為 Blocked 或 Pending Confirm）**。

5. **語言限制**：
   - 所有產生的規範、專案記憶、與待辦事項文件，皆必須使用**繁體中文**撰寫。

---

## 執行步驟 (Step-by-Step Procedure)

1. **檢查前置文件**：
   - 檢查 `c:\Users\User\Desktop\delivery\doc\requirements.md`、`doc\architecture.md`、`doc\data-model.md` 是否皆存在。
   - 若有缺漏，輸出錯誤提示（例：「找不到架構設計文件 /doc/architecture.md。請先執行前置技能。」）並終止。

2. **建立專案規範 (AGENTS.md & CLAUDE.md)**：
   - 於專案根目錄建立 `AGENTS.md`：
     - 定義 AI Agents 與人類開發者的協作規範。
     - 載明技術棧（FastAPI + React + SQLite/PostgreSQL on Render.com）。
     - 明確要求機密資訊安全（.env, .env.example, .gitignore）。
     - 設定程式風格、測試要求與 Git 提交規範。
   - 於專案根目錄建立 `CLAUDE.md`：
     - 指向或同步 `AGENTS.md` 的規範，確保相容於 Claude 代理。

3. **建立專案記憶 (project-memory.md)**：
   - 於 `/doc` 資料夾下建立 `project-memory.md`，寫入已確定的技術選型、業務邏輯與重要限制。
   - 寫入變更日誌模板與更新規則。

4. **建立任務清單 (todo.md)**：
   - 於 `/doc` 資料夾下建立 `todo.md`。
   - 讀取 `/doc/architecture.md` 中的模組與功能，將其轉化為待開發任務，設定相依性，排定優先級並排序。
   - 將「待確認事項」的項目標記為 `Blocked` / `Pending`。

5. **完成交付**：
   - 告知用戶所有開發規範與任務文件已生成，並附上文件路徑與重點說明。

---

## 文件範本格式 (Templates)

### AGENTS.md 範本格式

```markdown
# 專案開發與協作規範 (AI & Developer Guidelines)

此文件為本專案中所有開發者與 AI 代理（Agents）共同遵循的開發、編碼與協作規範。

## 1. 技術棧與環境
- **後端**：FastAPI (Python 3.10+)
- **前端**：React (Vite / TypeScript / Vanilla CSS)
- **資料庫**：
  - 本地開發：SQLite
  - 正式部署：Render PostgreSQL
- **部署平台**：Render.com

## 2. 安全防護與機密資訊 (Security & Secrets)
> [!CAUTION]
> 嚴禁將任何敏感資訊提交至 Git 倉庫！
- **禁用硬編碼**：禁止在代碼中寫死 API 金鑰、密碼、Token 或資料庫連線字串。
- **環境變數管理**：所有敏感設定必須從環境變數讀取。
- **本地設定**：
  - 專案根目錄下必須建立 `.env.example` 檔案，說明所有需要的環境變數，但不包含真實數值。
  - 真實數值寫在本地 `.env` 中，且 `.env` **必須**加入 `.gitignore`。
```

### project-memory.md 範本格式

```markdown
# 專案記憶與決策紀錄 (Project Memory)

## 1. 更新規則與變更日誌 (Change Log & Rules)
> [!IMPORTANT]
> **更新規則**：此文件僅在「確認新決策」、「修改既有決策」或「發現重要限制」時更新。每次更新必須在下方記錄日期、原因與影響範圍。

### 變更歷史
| 日期 | 變更原因 | 影響範圍 | 變更人 |
| --- | --- | --- | --- |
| 2026-07-16 | 初始化專案記憶 | 全域規格定義 | AI Agent |

## 2. 確定之技術選型與架構決策
- **後端 FastAPI**：基於高效能與自動生成 OpenAPI 文件選用。
- **本地 SQLite & 線上 PostgreSQL**：簡化本地測試，正式環境使用 Render 管理型資料庫。

## 3. 已確認的業務規則
- [業務規則 1]
- [業務規則 2]

## 4. 系統限制與邊界
- [系統限制 1]
```

### todo.md 範本格式

```markdown
# 專案待辦任務清單 (Project Todo List)

## 1. 任務清單 (按優先級排序)

- [ ] **[TODO-001] [優先級: High] 初始化後端 FastAPI 專案**
  - **描述**：建立後端基本目錄結構，設定 `.env` 讀取與 SQLite 連線。
  - **相依關係**：無
  - **驗收條件**：
    - `main.py` 可啟動並提供 `/health` 節點。
    - 成功讀取本地 `.env` 的設定。
  - **狀態**：`Todo`

- [ ] **[TODO-002] [優先級: High] [狀態: Blocked] 核心業務功能**
  - **描述**：[描述內容]
  - **相依關係**：[TODO-001]
  - **驗收條件**：[驗收條件]
  - **狀態**：`Blocked` (等待「待確認事項」釐清)
```
