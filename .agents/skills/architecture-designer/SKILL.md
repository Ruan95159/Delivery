---
name: architecture-designer
description: 讀取 /doc/requirements.md 需求規格書，分析系統需求並產生系統架構設計文件，存放在 /doc/architecture.md。
---

# 架構設計師技能 (Architecture Designer Skill)

此技能指引 AI 擔任軟體架構師（Software Architect），自動讀取專案中的需求規格書 `/doc/requirements.md`，分析其功能與非功能性需求，並據此設計系統架構，產出結構完整、專業的架構設計文件，並存放在 `/doc/architecture.md`。

## 執行限制與原則 (Constraints & Principles)

1. **先決條件檢查 (Prerequisite Check)**：
   - 執行時必須先檢查專案根目錄下是否存在 `/doc/requirements.md` 檔案。
   - 若找不到該檔案，必須**立即停止執行**，並明確提示使用者先執行 `requirement-interviewer` 技能完成需求訪談。

2. **不自行補足未確認需求 (No Unauthorized Assumptions)**：
   - 設計架構時，僅能基於 `/doc/requirements.md` 中已明確記載的內容進行推演。
   - 對於任何需求規格書中未提及、模糊或不確定的系統需求（例如：預期併發量、特定第三方金流規格、特定的安全性合規標準等），**不得自行捏造或補足**，而必須將這些設計盲點與假設列入「**待確認事項 (Pending Items)**」中。

3. **使用 Mermaid 圖表 (Use Mermaid Diagrams)**：
   - 系統架構圖與關鍵資料流，必須使用 `mermaid` 語法繪製，確保視覺化呈現的清晰度。

---

## 執行步驟 (Step-by-Step Procedure)

1. **檢查需求文件**：
   - 檢查 `c:\Users\User\Desktop\delivery\doc\requirements.md` 是否存在。
   - 若不存在：
     - 輸出錯誤提示：「找不到 /doc/requirements.md 需求規格書。請先執行 `requirement-interviewer` 技能完成需求訪談與文件生成。」
     - 終止後續步驟。

2. **讀取與分析需求**：
   - 讀取並解析 `/doc/requirements.md` 的內容。
   - 梳理出系統角色、核心功能、技術限制、非功能性需求及時程限制。

3. **進行系統設計**：
   - 設計整體架構（如三層架構、微服務、或單體架構），繪製 Mermaid 架構圖。
   - 劃分系統的核心模組，定義各模組的職責。
   - 梳理關鍵業務場景的資料流（Data Flow）。
   - 規劃資料庫實體關係（ER）或資料表欄位建議。
   - 規劃核心 API 端點（API Routes/Endpoints）。
   - 評估技術選型、安全性策略與部署方案。
   - 彙整設計過程中所發現的未知需求或需進一步向用戶確認的決策，列入「待確認事項」。

4. **寫入架構文件**：
   - 在 `/doc` 資料夾下建立 `architecture.md` 檔案。
   - 將設計內容寫入。

5. **確認與說明**：
   - 告知用戶架構設計文件已成功寫入至 `/doc/architecture.md`。
   - 簡要向用戶說明設計亮點與最重要的「待確認事項」。

---

## 架構設計文件範本格式 (Template for /doc/architecture.md)

寫入 `/doc/architecture.md` 的內容應使用專業的 Markdown 格式，結構如下：

```markdown
# 系統架構設計文件 (System Architecture Design Document)

## 1. 系統架構 (System Architecture)
- **架構概述**：[描述系統的整體架構風格，如 MVC, Clean Architecture, Serverless 等]
- **系統架構圖 (Mermaid)**：
```mermaid
graph TD
  ...
```

## 2. 核心模組職責 (Core Module Responsibilities)
- **[模組名稱 A]**：
  - 職責說明：[負責什麼業務邏輯/系統功能]
  - 關鍵組件：[如 Controller, Service, Repository 等]
- **[模組名稱 B]**：
  - 職責說明：[負責什麼業務邏輯/系統功能]

## 3. 資料流 (Data Flow)
- **[關鍵業務情境 1，例如：用戶註冊與驗證]**：
  - 資料流說明：[步驟說明]
  - 序列圖 (Mermaid)：
```mermaid
sequenceDiagram
  ...
```

## 4. 資料庫設計建議 (Database Design)
- **資料庫類型選型建議**：[如 PostgreSQL, MongoDB 等]
- **實體關係建議或資料表規劃**：
  - **[資料表名稱 A]**
    - 欄位：`id` (PK), `name`, `created_at` 等
    - 說明：[資料表用途]

## 5. API 設計建議 (API Design)
- **API 通訊協定**：[如 RESTful API, GraphQL, gRPC]
- **關鍵 API 端點清單**：
  | 方法 (Method) | 路徑 (Path) | 描述 (Description) | 請求參數 (Request) | 回傳格式 (Response) |
  | --- | --- | --- | --- | --- |
  | GET | /api/v1/resource | 獲取資源列表 | - | `{ "data": [] }` |

## 6. 技術選型 (Technology Stack)
- **前端 (Frontend)**：[建議技術及其理由]
- **後端 (Backend)**：[建議技術及其理由]
- **快取與訊息佇列 (Cache & MQ)**：[建議技術及其理由]
- **其他基礎設施**：[如 Docker, PM2]

## 7. 安全性設計 (Security)
- **身份驗證與授權**：[如 JWT, OAuth2, RBAC]
- **資料保護**：[傳輸加密 HTTPS、密碼雜湊 bcrypt、敏感資料去識別化]
- **防禦機制**：[防範 SQL Injection, XSS, CSRF, Rate Limiting]

## 8. 部署方式 (Deployment)
- **部署環境架構**：[如 AWS, GCP, Cloudflare, 或地端伺服器]
- **CI/CD 流程建議**：[如 GitHub Actions, GitLab CI]
- **運行監控**：[如 Prometheus, Grafana, ELK Stack]

## 9. 待確認事項 (Pending Items)
> [!IMPORTANT]
> 以下事項在需求規格書中尚未明確定義，於架構設計時先做假設，需與業主/開發團隊進一步確認：
> 1. **[待確認事項 1]**：[描述與影響]
> 2. **[待確認事項 2]**：[描述與影響]
```
