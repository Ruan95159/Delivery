---
name: testing-spec-generator
description: 讀取需求、架構、資料模型與待辦清單，產生完整的測試計畫與規格文件，並存放在 /doc/test-plan.md。
---

# 測試規格與計畫生成技能 (Testing Spec Generator Skill)

此技能指引 AI 擔任軟體測試工程師 / 測試經理（QA Engineer / Test Manager），自動讀取專案中的前置文件（需求規格書 `/doc/requirements.md`、架構設計文件 `/doc/architecture.md`、資料模型設計文件 `/doc/data-model.md`、以及待辦任務清單 `/doc/todo.md`），分析測試範圍與策略，產出完整且專業的測試計畫與規格文件，並存放在 `/doc/test-plan.md`。

---

## 執行限制與原則 (Constraints & Principles)

1. **先決條件檢查 (Prerequisite Check)**：
   - 執行時必須先檢查專案根目錄下是否同時存在 `/doc/requirements.md`、`/doc/architecture.md`、`/doc/data-model.md` 及 `/doc/todo.md` 檔案。
   - 若有任何一項檔案缺失，必須**立即停止執行**，並明確告知使用者缺少哪些檔案。

2. **追溯性與優先級排序 (Traceability & Prioritization)**：
   - 主要測試案例必須以 **Markdown 表格**呈現。
   - 所有測試案例必須能夠追溯到需求規格書中的需求項目，或是待辦任務清單（`todo.md`）中的 Task ID。
   - 測試案例必須依據需求的優先級（如 High/Medium/Low）進行排序。

3. **不自行假設業務邏輯 (No Assumptions)**：
   - 測試設計必須完全依據前置文件的明確說明，對於未確認的需求、模糊的業務邏輯或例外處理流程，**不得自行假想或發明預期結果**。任何不確定或不完整之處均必須列入「**待確認事項 (Pending Items)**」。

4. **環境與資料安全規格**：
   - 測試計畫中必須明確區分並規範「本機開發/測試環境（SQLite）」與「正式/測試部署環境（Render.com / Render PostgreSQL）」的測試資料規則與隔離方式。

5. **語言限制**：
   - 產出的測試規格文件與所有測試描述必須使用**繁體中文**撰寫。

---

## 執行步驟 (Step-by-Step Procedure)

1. **檢查前置文件**：
   - 檢查 `c:\Users\User\Desktop\delivery\doc\requirements.md`、`doc\architecture.md`、`doc\data-model.md`、`doc\todo.md` 是否全部存在。
   - 若有缺漏，輸出錯誤提示（例：「找不到待辦任務清單 /doc/todo.md。請先執行前置技能。」）並終止。

2. **讀取前置文件**：
   - 讀取並梳理專案功能範圍、核心 API、資料表模型與目前已排定的開發任務。

3. **撰寫測試計畫 (Test Plan & Spec)**：
   - 設計整體測試計畫與規格，涵蓋測試目標、範圍、各類別測試策略、以及不同環境的測試資料規範。
   - 撰寫 FastAPI 後端、React 前端、資料庫與安全性的測試重點。
   - 依據需求或 Task ID 生成測試案例表格。
   - 整理測試執行過程中可能遇到的盲點，寫入「待確認事項」。
   - 制定缺陷（Bug）回報格式與測試完成/結束標準（Exit Criteria）。

4. **寫入測試文件**：
   - 在 `/doc` 資料夾下建立 `test-plan.md` 檔案，寫入內容。

5. **確認與交付**：
   - 告知用戶測試規格書已成功寫入，並簡述測試策略大綱。

---

## 測試計畫文件範本格式 (Template for /doc/test-plan.md)

寫入 `/doc/test-plan.md` 的內容應使用專業的 Markdown 格式，結構如下：

```markdown
# 專案測試計畫與規格書 (Test Plan & Specifications)

## 1. 測試目標與範圍 (Objectives & Scope)
- **測試目標**：[描述測試欲達成的品質目標]
- **測試範圍 (In-Scope)**：[根據 requirements.md 列出需被測試的模組]
- **非測試範圍 (Out-of-Scope)**：[列出不進行測試的項目，如第三方支付服務本身的沙盒系統、非功能性壓測等]

## 2. 測試策略 (Testing Strategy)
- **單元測試 (Unit Testing)**：[如 Python pytest 測試後端邏輯；Jest/React Testing Library 測試前端元件]
- **整合測試 (Integration Testing)**：[如驗證 FastAPI 與本地 SQLite 之間的資料寫入]
- **API 測試 (API Testing)**：[驗證端點 HTTP 狀態碼與資料結構]
- **前端元件測試 (Frontend Component Testing)**：[驗證 React 元件的互動與狀態]
- **端對端測試 (E2E Testing)**：[如 Playwright/Cypress 驗證關鍵使用者流程]
- **手動驗收測試 (UAT)**：[開發團隊與業主的最終手動驗證步驟]

## 3. 測試環境與資料規則 (Test Environments & Data Rules)
- **測試環境**：
  - 本地測試：使用 SQLite 記憶體模式或本地檔案，確保每次測試執行前重設。
  - 雲端/正式測試：於 Render.com 部署獨立測試實例，串接 Render PostgreSQL 測試專用 Schema。
- **測試資料規則**：
  - 測試資料必須與正式生產資料完全隔離。
  - 嚴禁在測試腳本或程式碼中寫死任何正式環境的帳號密碼或資料庫連線字串。

## 4. 後端、前端與資料庫測試重點
### 4.1 FastAPI 後端測試重點
- 成功情境（HTTP 200/201）之 Response Body 欄位與型別。
- 驗證失敗情境（HTTP 422 Unprocessable Entity）之錯誤訊息。
- 權限驗證情境（HTTP 401 Unauthorized / HTTP 403 Forbidden）。
- 資源不存在情境（HTTP 404 Not Found）與伺服器內部錯誤處理（HTTP 500）。

### 4.2 React 前端測試重點
- 關鍵頁面與 UI 元件的正確呈現。
- 使用者互動行為（點擊、輸入、切換頁面）。
- 表單輸入驗證（空白、格式錯誤、長度超限）之提示訊息。
- 異步載入狀態（Loading Spinner）與 API 錯誤處理（Error Boundary）。
- API 串接與資料狀態同步。

### 4.3 資料庫與安全性測試重點
- **資料庫**：實體欄位限制（如 Not Null, Unique, Max Length）、外鍵關聯完整性（FK Constraints）、資料庫遷移（Migrations）正確性與索引效能。
- **安全性**：檢查程式碼、Git 提交與前端畫面是否含有機密資訊。驗證登入授權（JWT Token 效期、CORS 設定）與輸入資料防禦（SQL Injection, XSS 檢查）。

## 5. 主要測試案例 (Test Cases)
> [!NOTE]
> 測試案例已依據需求/任務優先級排序，並可回溯至 Task ID 或需求項目。

| 案例編號 (ID) | 追溯標籤 (Trace) | 優先級 | 測試名稱 | 前置條件 | 測試步驟 | 輸入資料 | 預期結果 | 驗收標準 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TC-001 | TODO-001 | High | 後端健康檢查 | 服務已成功啟動 | 1. 發送 GET 請求至 `/health` | 無 | HTTP 200，且回傳 `{ "status": "ok" }` | 狀態碼與 JSON 正確 |
| TC-002 | TODO-002 | High | ... | ... | ... | ... | ... | ... |

## 6. 缺陷回報格式與完成標準
- **缺陷回報欄位**：缺陷 ID、名稱、優先級、重現步驟、預期結果、實際結果、測試環境、相關日誌/截圖。
- **測試完成標準 (Exit Criteria)**：
  - 100% 執行所有計畫內之測試案例。
  - High 優先級之測試案例通過率達 100%。
  - 無未解決之 Block 級或 Critical 級缺陷。

## 7. 待確認事項 (Pending Items)
> [!IMPORTANT]
> 1. **[待確認事項 1]**：[描述與業務測試影響]
```
