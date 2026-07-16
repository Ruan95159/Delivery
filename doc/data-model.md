# 資料模型設計文件 (Data Model Design Document)

## 1. 實體關係圖 (Entity Relationship Diagram)
- **ERD (Mermaid)**：
```mermaid
erDiagram
  users {
    UUID id PK
    VARCHAR email UK
    VARCHAR password_hash
    VARCHAR role
    VARCHAR name
    VARCHAR phone
    TIMESTAMP created_at
  }
  shops {
    UUID id PK
    VARCHAR name
    TEXT description
    VARCHAR address
    UUID owner_id FK
    TIMESTAMP created_at
  }
  menu_items {
    UUID id PK
    UUID shop_id FK
    VARCHAR name
    DECIMAL price
    TEXT description
    BOOLEAN is_available
    TIMESTAMP created_at
  }
  orders {
    UUID id PK
    UUID consumer_id FK
    UUID shop_id FK
    UUID rider_id FK
    VARCHAR status
    VARCHAR delivery_address
    DECIMAL total_price
    TEXT notes
    TIMESTAMP created_at
    TIMESTAMP updated_at
  }
  order_items {
    UUID id PK
    UUID order_id FK
    UUID menu_item_id FK
    INT quantity
    DECIMAL unit_price
  }

  users ||--o{ shops : owns
  users ||--o{ orders : places
  users ||--o{ orders : delivers
  shops ||--o{ menu_items : contains
  shops ||--o{ orders : receives
  orders ||--o{ order_items : contains
  menu_items ||--o{ order_items : "included in"
```

---

## 2. 核心實體與欄位設計 (Core Entities & Schema)

### 2.1 實體：`users` (使用者帳號表)
- **說明**：儲存消費者、店家商家、外送員與管理員的登入帳號及基本角色資訊。
- **欄位列表**：
  | 欄位名稱 (Field) | 資料型別 (Type) | SQL 建議型別 | 鍵值 (Key) | 必填 (Null) | 說明/約束 (Description) |
  | --- | --- | --- | --- | --- | --- |
  | `id` | UUID | UUID | PK | NOT NULL | 唯一識別碼，預設值 UUIDv4 |
  | `email` | String | VARCHAR(255) | UK | NOT NULL | 登入信箱，全系統唯一 |
  | `password_hash` | String | VARCHAR(255) | - | NOT NULL | 加密後的密碼雜湊值 (bcrypt) |
  | `role` | String | VARCHAR(50) | - | NOT NULL | 角色類型，限制為: `consumer`, `merchant`, `rider`, `admin` |
  | `name` | String | VARCHAR(100) | - | NOT NULL | 使用者暱稱或店家聯絡人姓名 |
  | `phone` | String | VARCHAR(50) | - | NULL | 聯絡電話，方便配送時聯繫使用 |
  | `created_at` | DateTime | TIMESTAMP | - | NOT NULL | 帳號創建時間，預設目前時間 |

### 2.2 實體：`shops` (店家資訊表)
- **說明**：儲存合作商家的基本店名、地址等營業資訊。
- **欄位列表**：
  | 欄位名稱 (Field) | 資料型別 (Type) | SQL 建議型別 | 鍵值 (Key) | 必填 (Null) | 說明/約束 (Description) |
  | --- | --- | --- | --- | --- | --- |
  | `id` | UUID | UUID | PK | NOT NULL | 唯一識別碼，預設值 UUIDv4 |
  | `name` | String | VARCHAR(100) | - | NOT NULL | 店家名稱 |
  | `description` | Text | TEXT | - | NULL | 店家簡介或描述 |
  | `address` | String | VARCHAR(255) | - | NOT NULL | 店家營業地址 |
  | `owner_id` | UUID | UUID | FK | NOT NULL | 店家擁有者，關聯 `users.id` |
  | `created_at` | DateTime | TIMESTAMP | - | NOT NULL | 店家上架時間，預設目前時間 |

### 2.3 實體：`menu_items` (菜單商品表)
- **說明**：儲存店家上架的所有商品與餐點資訊。
- **欄位列表**：
  | 欄位名稱 (Field) | 資料型別 (Type) | SQL 建議型別 | 鍵值 (Key) | 必填 (Null) | 說明/約束 (Description) |
  | --- | --- | --- | --- | --- | --- |
  | `id` | UUID | UUID | PK | NOT NULL | 唯一識別碼，預設值 UUIDv4 |
  | `shop_id` | UUID | UUID | FK | NOT NULL | 所屬店家，關聯 `shops.id` |
  | `name` | String | VARCHAR(100) | - | NOT NULL | 餐點品項名稱 |
  | `price` | Decimal | DECIMAL(10, 2) | - | NOT NULL | 餐點售價，必須大於零 |
  | `description` | Text | TEXT | - | NULL | 餐點細節或過敏原說明 |
  | `is_available` | Boolean | BOOLEAN | - | NOT NULL | 是否供應中，預設 `true` (軟刪除與上下架控制) |
  | `created_at` | DateTime | TIMESTAMP | - | NOT NULL | 餐點上架時間，預設目前時間 |

### 2.4 實體：`orders` (訂單表)
- **說明**：記錄訂單狀態變化、交易金額與配送資訊。
- **欄位列表**：
  | 欄位名稱 (Field) | 資料型別 (Type) | SQL 建議型別 | 鍵值 (Key) | 必填 (Null) | 說明/約束 (Description) |
  | --- | --- | --- | --- | --- | --- |
  | `id` | UUID | UUID | PK | NOT NULL | 唯一識別碼，預設值 UUIDv4 |
  | `consumer_id` | UUID | UUID | FK | NOT NULL | 下單消費者，關聯 `users.id` |
  | `shop_id` | UUID | UUID | FK | NOT NULL | 下單店家，關聯 `shops.id` |
  | `rider_id` | UUID | UUID | FK | NULL | 接單外送員，關聯 `users.id`，允許為空 (未接單) |
  | `status` | String | VARCHAR(50) | - | NOT NULL | 訂單狀態：`created` (下單), `preparing` (準備中), `ready_for_pickup` (待取餐), `delivering` (配送中), `delivered` (已送達), `cancelled` (已取消) |
  | `delivery_address` | String | VARCHAR(255) | - | NOT NULL | 送餐地址 |
  | `total_price` | Decimal | DECIMAL(10, 2) | - | NOT NULL | 訂單總金額，預設 0.00 |
  | `notes` | Text | TEXT | - | NULL | 備註（如外送指示、去冰半糖等） |
  | `created_at` | DateTime | TIMESTAMP | - | NOT NULL | 下單時間，預設目前時間 |
  | `updated_at` | DateTime | TIMESTAMP | - | NOT NULL | 最後更新時間，狀態變更時更新 |

### 2.5 實體：`order_items` (訂單品項明細表)
- **說明**：記錄訂單中具體點了哪些餐點、單價與數量，避免未來商品價格變更時影響歷史交易統計。
- **欄位列表**：
  | 欄位名稱 (Field) | 資料型別 (Type) | SQL 建議型別 | 鍵值 (Key) | 必填 (Null) | 說明/約束 (Description) |
  | --- | --- | --- | --- | --- | --- |
  | `id` | UUID | UUID | PK | NOT NULL | 唯一識別碼，預設值 UUIDv4 |
  | `order_id` | UUID | UUID | FK | NOT NULL | 所屬訂單，關聯 `orders.id`，當訂單刪除時級聯刪除 |
  | `menu_item_id` | UUID | UUID | FK | NOT NULL | 餐點品項，關聯 `menu_items.id`，採用 Restricted 限制刪除 |
  | `quantity` | Integer | INT | - | NOT NULL | 購買數量，必須大於等於 1 |
  | `unit_price` | Decimal | DECIMAL(10, 2) | - | NOT NULL | 下單時的商品價格（快照） |

---

## 3. 資料驗證規則 (Data Validation Rules)
- **`users.email`**：
  - 驗證規則：必須符合標準 Email 格式（Regex: `^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$`）。
  - 錯誤處理：回傳 HTTP 422 格式錯誤。
- **`users.role`**：
  - 驗證規則：值必須為 `consumer`、`merchant`、`rider` 或 `admin` 其中之一。
  - 錯誤處理：不接受其他任何字串輸入。
- **`users.phone`**：
  - 驗證規則：必須符合一般電話或手機格式（若有輸入）。
  - 錯誤處理：回傳錯誤並提示「電話格式不正確」。
- **`menu_items.price`**：
  - 驗證規則：必須大於零。
  - 錯誤處理：阻擋並回傳「售價必須為正數」。
- **`orders.status`**：
  - 驗證規則：狀態機變更必須符合規範：
    - `created` 只能轉為 `preparing` 或 `cancelled`。
    - `preparing` 只能轉為 `ready_for_pickup`。
    - `ready_for_pickup` 只能轉為 `delivering`。
    - `delivering` 只能轉為 `delivered`。
  - 錯誤處理：拒絕非法的狀態變更要求。
- **`order_items.quantity`**：
  - 驗證規則：必須是正整數（`>= 1`）。

---

## 4. 索引建議 (Index Suggestions)
- **`users` 表**：
  - **`idx_users_email_unique`**：在 `email` 欄位建立 Unique B-Tree 索引。
  - 理由：登入與權限檢查時最頻繁的查詢條件。
- **`orders` 表**：
  - **`idx_orders_status_lobby`**：在 `(status, created_at DESC)` 欄位組合建立複合索引。
  - 理由：外送員接單大廳會極頻繁地以 Polling 輪詢篩選 `status = 'ready_for_pickup'` 的最新訂單，此索引能確保輪詢不會對資料庫造成效能瓶頸。
  - **`idx_orders_consumer_id`** & **`idx_orders_shop_id`**：分別為外鍵建立 B-Tree 索引。
  - 理由：加速消費者歷史訂單、店家已接單列表的查詢速度。
- **`menu_items` 表**：
  - **`idx_menu_items_shop_id`**：針對 `shop_id` 欄位建立 B-Tree 索引。
  - 理由：消費者點餐前瀏覽特定店家菜單時，需要依據店家 ID 快速過濾餐點。

---

## 5. 資料生命週期 (Data Lifecycle)
- **餐點軟刪除 (Soft Delete)**：
  - 規則：當店家移除某一餐點時，系統不執行資料庫的 `DELETE` 指令，而是將 `is_available` 設為 `false`。
  - 理由：若直接物理刪除餐點，會破壞過去已點該餐點的訂單明細（`order_items`）的外鍵關聯完整性。
- **訂單歷史永久保存**：
  - 規則：所有成功送達（`delivered`）與已取消（`cancelled`）的訂單皆永久保留在資料庫中，不做定期物理刪除，以供財務統計與後台爭議排解稽核。

---

## 6. 敏感資料處理 (Sensitive Data Handling)
- **密碼安全 (Password Encryption)**：
  - 加密欄位：`users.password_hash`
  - 處理方式：使用 `bcrypt` 進行單向雜湊加密（Salt 疊加），後端永不儲存、亦不傳輸明文密碼。
- **資料庫連接資訊 (Secrets Protection)**：
  - Render PostgreSQL 的連線字串（包含使用者名稱與密碼）應從環境變數 `DATABASE_URL` 獲取，嚴禁將連線字串以明文寫在資料庫設定檔中。

---

## 7. 已確認之資料決策 (Confirmed Data Decisions)
依據業主確認，已完成下列資料設計決策，目前無其他待確認事項：
1. **店家數限制**：確認一位使用者（Merchant）目前在資料庫中可以擁有一間店家（`owner_id` 外鍵保證）。
2. **餐點單價快照**：在 `order_items` 中規劃了 `unit_price` 欄位，記錄下單時的餐點價格，避免店家後續修改售價導致歷史訂單金額被竄改。
3. **聯絡資訊欄位**：確認在 `users` 表格中新增 `phone` 欄位，儲存聯絡電話，以便外送配送時店家、外送員與消費者能進行聯繫。
