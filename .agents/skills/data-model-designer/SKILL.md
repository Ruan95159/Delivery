---
name: data-model-designer
description: 讀取 /doc/requirements.md 與 /doc/architecture.md，依據需求與架構設計資料模型文件，並存放在 /doc/data-model.md。
---

# 資料模型設計師技能 (Data Model Designer Skill)

此技能指引 AI 擔任資料庫設計師（Database Designer / Data Architect），自動讀取專案中的需求規格書 `/doc/requirements.md` 與架構設計文件 `/doc/architecture.md`，分析其中的資料實體、業務規則與關係，產出結構完整、專業的關聯式資料庫模型文件，並存放在 `/doc/data-model.md`。

## 執行限制與原則 (Constraints & Principles)

1. **先決條件檢查 (Prerequisite Check)**：
   - 執行時必須先檢查專案根目錄下是否同時存在 `/doc/requirements.md` 與 `/doc/architecture.md` 檔案。
   - 若任一檔案不存在，必須**立即停止執行**，並明確提示使用者先完成前置文件（如需求訪談與架構設計）。

2. **不得自行假設業務規則 (No Unauthorized Assumptions)**：
   - 資料模型設計必須完全依據前置文件的明確說明。
   - 對於任何未明確定義的業務邏輯或約束限制（例如：一對多或多對多關係、欄位是否必填、預設值、刪除級聯 Cascade 規則等），**不得自行假設或補足**，任何推測與設計決策皆須標示為「**待確認事項 (Pending Items)**」。

3. **使用通用關聯式與 SQL 規格**：
   - 以通用關聯式資料庫（Relational Database）概念進行描述（如主鍵 PK、外鍵 FK、實體關係等）。
   - 欄位型別在提供通用概念時，應同時給出常見的 SQL 資料型別建議（例如：`VARCHAR(255)`、`INT`、`TIMESTAMP`）。

4. **使用 Mermaid ER 圖**：
   - 實體關係圖必須使用 `mermaid` 的 `erDiagram` 語法繪製，清晰表達實體與其關聯（如 `||--o{` 等基數關係標記）。

---

## 執行步驟 (Step-by-Step Procedure)

1. **檢查前置文件**：
   - 檢查 `c:\Users\User\Desktop\delivery\doc\requirements.md` 與 `c:\Users\User\Desktop\delivery\doc\architecture.md` 是否存在。
   - 若不存在：
     - 輸出錯誤提示：「找不到 /doc/requirements.md 或 /doc/architecture.md。請先執行前置技能生成該文件。」
     - 終止後續步驟。

2. **讀取與分析前置資料**：
   - 讀取需求規格與系統架構設計。
   - 識別所有需要儲存的關鍵業務實體與關係。

3. **設計資料模型**：
   - 定義核心實體及其欄位、型別、主外鍵。
   - 繪製 Mermaid ER 圖。
   - 制定資料驗證規則、索引建議與敏感資料處理機制。
   - 梳理資料生命週期（建立、保留、封存或虛擬刪除等規則）。
   - 整理設計過程中的假設與未知規則，寫入「待確認事項」。

4. **寫入資料模型文件**：
   - 在 `/doc` 資料夾下建立 `data-model.md` 檔案。
   - 將設計內容寫入。

5. **確認與交付**：
   - 告知用戶文件已成功寫入。
   - 簡要說明主要的資料設計邏輯與「待確認事項」。

---

## 資料模型文件範本格式 (Template for /doc/data-model.md)

寫入 `/doc/data-model.md` 的內容應使用專業的 Markdown 格式，結構如下：

```markdown
# 資料模型設計文件 (Data Model Design Document)

## 1. 實體關係圖 (Entity Relationship Diagram)
- **ERD (Mermaid)**：
```mermaid
erDiagram
  USER ||--o{ ORDER : places
  ...
```

## 2. 核心實體與欄位設計 (Core Entities & Schema)
### 2.1 實體 A：[實體名稱，如 User]
- **說明**：[實體用途]
- **欄位列表**：
  | 欄位名稱 (Field) | 資料型別 (Type) | SQL 建議型別 | 鍵值 (Key) | 必填 (Null) | 說明/約束 (Description) |
  | --- | --- | --- | --- | --- | --- |
  | id | UUID | UUID | PK | NOT NULL | 唯一識別碼 |
  | email | String | VARCHAR(255) | - | NOT NULL | 使用者信箱，需唯一鍵 |

### 2.2 實體 B：[實體名稱]
- **說明**：[實體用途]
- **欄位列表**：...

## 3. 資料驗證規則 (Data Validation Rules)
- **[實體/欄位名稱]**：
  - 驗證規則：[例如：email 格式驗證、數值範圍、必填邏輯等]
  - 錯誤處理：[驗證失敗時的建議反應]

## 4. 索引建議 (Index Suggestions)
- **[實體/資料表名稱]**：
  - **[索引名稱]**：`IDX_field_name`
  - 欄位組合：`[field_name_1, field_name_2]`
  - 索引類型：[B-Tree, Unique, Composite]
  - 建立理由：[如：加速高頻查詢、唯一性約束]

## 5. 資料生命週期 (Data Lifecycle)
- **虛擬刪除與物理刪除**：[例如：使用 `deleted_at` 進行軟刪除，或直接進行 DELETE]
- **資料保留政策**：[歷史紀錄或日誌的保留期限與定期清理機制]

## 6. 敏感資料處理 (Sensitive Data Handling)
- **加密欄位**：[如：密碼必須以 bcrypt/argon2 雜湊儲存，信用卡資訊需經 PCI 合規加密]
- **去識別化/去敏感化**：[如：身分證字號、電話號碼在查詢或日誌輸出時需遮蔽]

## 7. 待確認事項 (Pending Items)
> [!IMPORTANT]
> 以下為目前未經明確業務規則定義，僅為預先設計的假設，需進一步確認：
> 1. **[待確認事項 1]**：[描述與業務影響]
> 2. **[待確認事項 2]**：[描述與業務影響]
```
