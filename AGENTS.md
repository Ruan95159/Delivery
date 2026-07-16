# 專案開發與協作規範 (AI & Developer Guidelines)

此文件為本專案中所有開發者與 AI 代理（Agents）共同遵循的開發、編碼與協作規範。

---

## 1. 技術棧與環境 (Tech Stack & Environment)
- **後端 (Backend)**：FastAPI (Python 3.10+)
- **前端 (Frontend)**：React (Vite / TypeScript / Vanilla CSS)
- **資料庫 (Database)**：
  - 本地開發：SQLite
  - 正式部署：Render PostgreSQL
- **部署平台 (Hosting)**：Render.com (單一 Web 服務，由 FastAPI 託管 React 靜態資源)

---

## 2. 安全防護與機密資訊 (Security & Secrets)
> [!CAUTION]
> 嚴禁將任何敏感資訊提交至 Git 倉庫！
- **禁用硬編碼 (No Hardcoding)**：禁止在程式碼中寫死 API 金鑰、密碼、Token、資料庫連線字串或其他敏感憑證。
- **環境變數管理**：所有敏感與環境設定必須從環境變數中讀取。
- **本地設定配置**：
  - 專案根目錄下必須建立 `.env.example` 檔案，說明所有需要的環境變數名稱與用途，但**不可**填寫真實的敏感數值。
  - 真實數值僅能填寫在本地 `.env` 檔案中。
  - `.env` 檔案**必須**被加入至 `.gitignore` 中，確保不會被意外提交。

---

## 3. 編碼規範與風格 (Coding Standards)
- **後端 (FastAPI)**：
  - 遵循 PEP 8 規範。
  - 使用 Pydantic 進行嚴格的請求與回應資料驗證。
  - APIs 遵循 RESTful 設計原則，所有回傳的 JSON 欄位使用小寫蛇形命名法（snake_case）。
- **前端 (React)**：
  - 使用 TypeScript 確保型別安全。
  - 樣式設計採用純 Vanilla CSS，不額外使用 Tailwind 或其他重量級 UI 框架。
  - 網頁設計必須以行動版優先 (Mobile-First)，具備優良的 RWD 響應式佈局。
- **資料庫 (SQLAlchemy)**：
  - 統一使用 SQLAlchemy ORM 進行資料庫操作，避免手寫 Raw SQL，以防範 SQL 注入攻擊。
  - 使用 Alembic 進行資料庫 Migration (遷移) 管理。

---

## 4. Git 提交規範 (Git Commit Rules)
- 提交訊息必須清晰明確，格式建議採用：
  - `feat: [功能名稱] 說明`
  - `fix: [修復問題] 說明`
  - `docs: [修改文件] 說明`
  - `refactor: [重構代碼] 說明`
