# 系統架構設計文件 (System Architecture Design Document)

## 1. 系統架構 (System Architecture)
- **架構概述**：
  本系統採用分離式的**前後端分離單體架構 (Decoupled Monolithic Architecture)**。
  - **前端 (Frontend)**：React 單頁應用程式 (SPA)，以行動端優先 (Mobile-First) 的 RWD 響應式網頁呈現，提供消費者、店家、外送員與管理員各自的介面。
  - **後端 (Backend)**：FastAPI RESTful API 服務，負責處理所有業務邏輯、權限驗證與資料庫操作。
  - **資料儲存 (Database)**：開發環境使用 SQLite 本地檔案；正式生產環境使用 Render PostgreSQL。
  - **部署架構**：後端與靜態前端資源打包在一起由 FastAPI 進行託管（或於 Render 部署為單一 Web Service），以簡化部署結構並避免多個免費服務的冷啟動時間。

- **系統架構圖 (Mermaid)**：
```mermaid
graph TD
  subgraph Client_Side [客戶端 - React RWD]
    C_UI[消費者介面]
    M_UI[店家後台]
    R_UI[外送員接單大廳]
    A_UI[管理員儀表板]
  end

  subgraph API_Gateway [後端服務 - FastAPI]
    API[RESTful API Endpoints]
    Auth_M[身分驗證 & RBAC 中介軟體]
    Biz_L[業務邏輯層 Service Layer]
    DAO[資料存取層 Repository]
  end

  subgraph Data_Storage [資料儲存]
    DB_Local[(SQLite - 本地開發)]
    DB_Prod[(Render PostgreSQL - 正式環境)]
  end

  C_UI -->|HTTP / JSON| API
  M_UI -->|HTTP / JSON| API
  R_UI -->|HTTP / JSON| API
  A_UI -->|HTTP / JSON| API
  
  API --> Auth_M
  Auth_M --> Biz_L
  Biz_L --> DAO
  
  DAO -->|SQL - SQLite| DB_Local
  DAO -->|SQL - PostgreSQL| DB_Prod
```

---

## 2. 核心模組職責 (Core Module Responsibilities)
- **身分驗證與權限模組 (Authentication & Auth Module)**：
  - **職責說明**：負責使用者註冊、登入、密碼雜湊加密、JWT (JSON Web Token) 的簽發與驗證，以及基於角色的權限存取控制 (RBAC)。
  - **關鍵組件**：`AuthRouter`, `JWTService`, `PasswordHasher`, `RolePermissionGuard`
- **店家與菜單模組 (Merchant & Menu Module)**：
  - **職責說明**：提供店家資訊檢視、菜單品項上架、下架、編輯與價格調整。
  - **關鍵組件**：`ShopRouter`, `MenuRouter`, `ShopService`, `MenuItemRepository`
- **訂單交易模組 (Order Transaction Module)**：
  - **職責說明**：處理消費者下單、計算總金額、處理店家接單與準備狀態更新，以及管理訂單狀態機。
  - **關鍵組件**：`OrderRouter`, `OrderService`, `OrderRepository`
- **配送大廳模組 (Delivery Lobby Module)**：
  - **職責說明**：維護待配送訂單池，處理外送員的搶單/選單業務，以及配送中、已送達等狀態更新。
  - **關鍵組件**：`DeliveryRouter`, `DeliveryService`
- **系統管理後台模組 (Admin Dashboard Module)**：
  - **職責說明**：供管理員檢視全局交易歷史、手動變更異常狀態、以及處理交易爭議。
  - **關鍵組件**：`AdminRouter`, `AdminService`

---

## 3. 資料流 (Data Flow)
- **核心業務流程：訂單生命週期資料流 (Order Lifecycle Data Flow)**：
  - **資料流說明**：
    1. 消費者選擇餐點後送出訂單，系統建立 `status = 'created'` 的訂單。
    2. 店家透過 Polling 輪詢獲取新訂單，確認接單並更新為 `preparing`。
    3. 店家製作完成，更新為 `ready_for_pickup`，訂單進入外送大廳。
    4. 外送員瀏覽大廳並選單（搶單），訂單更新為 `delivering`，並綁定外送員 ID。
    5. 外送員送達並收取現金，更新為 `delivered`。
  - **序列圖 (Mermaid)**：
```mermaid
sequenceDiagram
  autonumber
  actor Consumer as 消費者
  actor Merchant as 店家
  actor Rider as 外送員
  participant API as FastAPI 服務
  participant DB as 資料庫

  Consumer->>API: 建立訂單 (POST /api/v1/orders)
  API->>DB: 寫入 Order (Status: created)
  API-->>Consumer: 回傳訂單編號與初始狀態

  Note over Merchant, API: 店家端每 10 秒 Polling 輪詢新訂單
  Merchant->>API: 查詢新訂單 (GET /api/v1/orders/merchant/my-orders)
  API-->>Merchant: 回傳新訂單列表
  Merchant->>API: 確認接單 (PUT /api/v1/orders/{id}/status, status: preparing)
  API->>DB: 更新狀態為 preparing
  
  Note over Merchant: 製作餐點中...
  
  Merchant->>API: 餐點製作完成 (PUT /api/v1/orders/{id}/status, status: ready_for_pickup)
  API->>DB: 更新狀態為 ready_for_pickup
  
  Note over Rider, API: 外送員端每 5 秒 Polling 輪詢大廳
  Rider->>API: 瀏覽接單大廳 (GET /api/v1/orders/rider/lobby)
  API-->>Rider: 回傳待接訂單列表
  Rider->>API: 選擇搶單 (PUT /api/v1/orders/{id}/status, status: delivering, rider_id)
  API->>DB: 綁定 rider_id 並更新狀態為 delivering
  
  Note over Rider: 配送並收取現金...
  
  Rider->>API: 回報已送達 (PUT /api/v1/orders/{id}/status, status: delivered)
  API->>DB: 更新狀態為 delivered
  API-->>Rider: 配送完成確認
```

---

## 4. 資料庫設計建議 (Database Design)
- **資料庫類型選型建議**：
  本地開發使用輕量無伺服器的 **SQLite**，生產環境使用託管的 **Render PostgreSQL**。所有欄位均使用標準 SQL 型別，確保資料庫遷移 (Migration) 順暢。
- **實體關係建議或資料表規劃**：
  - **`users` (使用者表)**
    - 欄位：`id` (UUID, PK), `email` (VARCHAR(255), Unique), `password_hash` (VARCHAR(255)), `role` (VARCHAR(50) - 'consumer', 'merchant', 'rider', 'admin'), `name` (VARCHAR(100)), `created_at` (TIMESTAMP)
    - 說明：記錄系統中所有角色的基本帳號資料與角色權限。
  - **`shops` (店家表)**
    - 欄位：`id` (UUID, PK), `name` (VARCHAR(100)), `description` (TEXT), `address` (VARCHAR(255)), `owner_id` (UUID, FK -> `users.id`), `created_at` (TIMESTAMP)
    - 說明：記錄店家的基本資料與對應的商家帳號。
  - **`menu_items` (菜單品項表)**
    - 欄位：`id` (UUID, PK), `shop_id` (UUID, FK -> `shops.id`), `name` (VARCHAR(100)), `price` (DECIMAL(10, 2)), `description` (TEXT), `is_available` (BOOLEAN), `created_at` (TIMESTAMP)
    - 說明：記錄店家提供的商品、單價與供應狀態。
  - **`orders` (訂單表)**
    - 欄位：`id` (UUID, PK), `consumer_id` (UUID, FK -> `users.id`), `shop_id` (UUID, FK -> `shops.id`), `rider_id` (UUID, FK -> `users.id`, Nullable), `status` (VARCHAR(50) - 'created', 'preparing', 'ready_for_pickup', 'delivering', 'delivered', 'cancelled'), `delivery_address` (VARCHAR(255)), `total_price` (DECIMAL(10, 2)), `notes` (TEXT), `created_at` (TIMESTAMP), `updated_at` (TIMESTAMP)
    - 說明：訂單主表，紀錄消費者、店家、外送員關聯及狀態變化。
  - **`order_items` (訂單品項明細表)**
    - 欄位：`id` (UUID, PK), `order_id` (UUID, FK -> `orders.id`), `menu_item_id` (UUID, FK -> `menu_items.id`), `quantity` (INT), `unit_price` (DECIMAL(10, 2))
    - 說明：紀錄每筆訂單購買的餐點細項、數量與購買時的單價。

---

## 5. API 設計建議 (API Design)
- **API 通訊協定**：使用基於 JSON 的 RESTful HTTP API。
- **關鍵 API 端點清單**：

| 方法 (Method) | 路徑 (Path) | 權限 (Auth) | 描述 (Description) | 請求參數/Body (JSON) | 回傳格式 (Response) |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | 公開 | 註冊新帳號 | `{email, password, role, name}` | `{id, email, role, name}` |
| POST | `/api/v1/auth/login` | 公開 | 使用者登入取得 Token | `{email, password}` | `{access_token, token_type}` |
| GET | `/api/v1/shops` | 已登入 | 獲取合作店家清單 | 無 | `[{id, name, description, address}]` |
| GET | `/api/v1/shops/{shop_id}/menu` | 已登入 | 獲取特定店家的菜單 | 無 | `[{id, name, price, description, is_available}]` |
| POST | `/api/v1/shops/{shop_id}/menu` | 店家 | 店家上架新餐點 | `{name, price, description}` | `{id, name, price}` |
| POST | `/api/v1/orders` | 消費者 | 消費者提交新訂單 | `{shop_id, delivery_address, items: [{menu_item_id, quantity}], notes}` | `{id, status, total_price}` |
| PUT | `/api/v1/orders/{order_id}/cancel` | 消費者 | 消費者在店家接單前取消訂單 | 無 | `{id, status, cancelled_at}` |
| GET | `/api/v1/orders/merchant/my-orders` | 店家 | 店家輪詢接收到的訂單 | 無 | `[{id, status, total_price, items}]` |
| GET | `/api/v1/orders/rider/lobby` | 外送員 | 外送員瀏覽可搶訂單 | 無 | `[{id, shop_name, shop_address, delivery_address, total_price}]` |
| PUT | `/api/v1/orders/{order_id}/status` | 店家/外送員 | 更新訂單狀態 | `{status}` (例如: preparing, delivering) | `{id, status, updated_at}` |
| GET | `/api/v1/admin/orders` | 管理員 | 管理員查看全局交易紀錄 | 無 | `[{id, consumer_name, shop_name, rider_name, status, total_price}]` |
| PUT | `/api/v1/admin/orders/{order_id}/resolve` | 管理員 | 手動排除異常訂單 | `{status, notes}` | `{id, status, notes}` |

---

## 6. 技術選型 (Technology Stack)
- **前端 (Frontend)**：
  - React 18+ (使用 Vite 作為建置工具，Vanilla CSS 進行純手寫樣式設計)。
  - *理由*：輕量、啟動與建置極快，且不導入過多繁雜的 CSS 框架以確保今天內能完成。
- **後端 (Backend)**：
  - FastAPI (Python 3.10+)。
  - *理由*：非同步 (async/await) 支持，執行效能佳，並自動生成互動式 Swagger API 文件，極利於前後端串接除錯。
- **資料庫 (Database)**：
  - 本地：SQLite。正式：Render PostgreSQL (透過 SQLAlchemy ORM 及 Alembic 工具處理資料遷移)。
  - *理由*：本地零配置便於快速驗證，正式環境使用 Render 提供的高可用 PostgreSQL 管理型服務。

---

## 7. 安全性設計 (Security)
- **身份驗證與授權 (Authentication & Authorization)**：
  - 基於 JWT 的無狀態 Bearer Token 機制。
  - 後端實作 Middleware/Dependency Injection 限制端點角色（如消費者只能調用下單 API，外送員只能調用大廳搶單 API）。
- **資料保護 (Data Protection)**：
  - 密碼採用 `bcrypt` 或 `argon2` 強雜湊演算法進行加密，不可逆向儲存。
  - 生產環境強制使用 HTTPS。
- **防禦機制 (Defense Mechanisms)**：
  - 使用 SQLAlchemy 預編譯語句防範 SQL 注入。
  - 後端針對表單輸入實作 Pydantic 嚴格型別驗證，防止惡意資料寫入。

---

## 8. 部署方式 (Deployment)
- **部署環境架構**：
  - 部署於 Render.com 的 Web Service。
  - 在建置階段，將 React 前端進行 `npm run build`，將打包後的靜態檔直接放置於後端 FastAPI 的靜態資料夾（例如 `/static`），由 FastAPI 的 `StaticFiles` 掛載。
  - 這樣一來，前端與後端將共用同一個 Render 服務，節省免費版冷啟動等待時間。
- **環境變數管理**：
  - 所有連線資訊與密鑰均存放於 `.env` 中而不進入 Git 儲存庫。

---

## 9. 已確認之架構決策 (Confirmed Architecture Decisions)
依據業主確認，已完成下列系統架構決策，並無其他待確認事項：
1. **店家與外送員註冊機制**：MVP 階段採用「即註冊即使用」模式，無需平台管理員人工審核。
2. **消費者訂單取消權限**：消費者可在店家接單前（狀態為 `created`）自主取消訂單（呼叫 `/api/v1/orders/{order_id}/cancel` API），取消後訂單狀態更新為 `cancelled`。
3. **外送員搶單防併發**：採用資料庫級的樂觀鎖控制，更新時檢查條件 `rider_id IS NULL`，確保一筆訂單只會被一位外送員成功接單配送。
