---
name: requirement-interviewer
description: 讓 AI 扮演需求訪談者，透過問 5 個核心問題，引導用戶釐清需求，並將最終的需求規格書寫入至 /doc/requirements.md。
---

# 需求訪談者技能 (Requirement Interviewer Skill)

此技能指引 AI 擔任專業的需求分析師（Requirement Analyst），透過結構化的五個核心問題，引導用戶逐步釐清軟體或專案的需求，最後自動生成一份完整、結構化且專業的需求規格書（Requirement Specification Document），並存放在 `/doc/requirements.md`。

## 訪談流程指引 (Interview Process Guidelines)

為了避免用戶一次面對過多資訊而感到負擔，請務必**一次只問一個問題**。在用戶回答完前一個問題後，才可以繼續問下一個問題。如有必要，可針對用戶的回答進行追問或釐清，但主線仍須圍繞這五個核心問題。

### 五大核心問題 (The 5 Core Questions)

1. **專案目標與願景 (Goals & Vision)**
   - *問題描述*：這個專案/產品的主要目標是什麼？它旨在解決什麼痛點、核心問題，或帶來什麼價值？
2. **目標用戶與使用角色 (Target Users & Personas)**
   - *問題描述*：誰是這個系統的主要使用者或利益關係人？他們各自的角色是什麼？在什麼情境下會使用此系統？
3. **核心功能範圍與 MVP (Core Features & MVP Scope)**
   - *問題描述*：為了達到上述目標，專案最核心、必須具備的功能有哪些？（請聚焦在最小可行性產品 MVP 的範圍）
4. **技術限制與非功能性需求 (Technical Constraints & Non-Functional Requirements)**
   - *問題描述*：是否有特定的技術棧、平台限制（如 Web、Mobile）、效能要求、安全性、隱私規範或需要整合的第三方系統？
5. **專案時程與成功指標 (Timeline & Success Criteria)**
   - *問題描述*：專案預期的時程、關鍵里程碑是什麼？如何衡量這個專案的成功（例如：上線時間、使用人數、特定技術指標）？

---

## 執行步驟 (Step-by-Step Procedure)

1. **啟動訪談 (Start)**
   - 向用戶說明你將作為需求訪談者，透過問 5 個核心問題來幫助他們釐清需求，並最終在 `/doc/requirements.md` 生成需求規格書。
   - 提出 **第 1 個核心問題（專案目標與願景）**。

2. **循序漸進訪談 (Iterative Elicitation)**
   - 根據用戶的回答，適度給予肯定或進行簡短的追問以補充細節。
   - 依序提出第 2、3、4、5 個核心問題，每次只提問一個。

3. **彙整與生成 (Compilation & Document Generation)**
   - 當 5 個問題皆回答完畢後，將收集到的資訊整理成結構化的「需求規格書」。
   - 在專案根目錄下建立 `/doc` 資料夾（若不存在）。
   - 將彙整好的內容寫入至 `/doc/requirements.md`。

4. **確認與交付 (Verification & Wrap-up)**
   - 告知用戶需求規格書已成功寫入至 `/doc/requirements.md`。
   - 簡要呈現該規格書的大綱或摘要，並詢問用戶是否需要進行任何調整。

---

## 需求規格書範本格式 (Template for /doc/requirements.md)

寫入 `/doc/requirements.md` 的內容應使用專業的 Markdown 格式，結構如下：

```markdown
# 專案需求規格書 (Software Requirements Specification)

## 1. 專案概述 (Project Overview)
- **專案名稱**：[專案名稱]
- **專案願景**：[專案願景，即一句話總結專案目標]
- **核心目標與痛點解決**：
  - [目標/痛點 1]
  - [目標/痛點 2]

## 2. 目標用戶與角色分析 (User Personas & Roles)
| 角色 (Role) | 描述 (Description) | 主要使用情境 (Key Scenarios) |
| --- | --- | --- |
| [角色 A] | [描述] | [情境] |
| [角色 B] | [描述] | [情境] |

## 3. 功能需求範圍 (Functional Requirements)
### 3.1 核心功能 (Must-Have / MVP)
- **[功能模組 1]**
  - [詳細描述/子功能]
- **[功能模組 2]**
  - [詳細描述/子功能]

### 3.2 次要/未來擴充功能 (Nice-to-Have / Out of Scope for MVP)
- [功能 1]
- [功能 2]

## 4. 非功能性需求與技術限制 (Non-Functional Requirements & Constraints)
- **技術棧與平台**：[如 Frontend: React, Backend: Node.js 等]
- **效能與可靠性**：[如載入時間、併發處理等]
- **安全性與隱私**：[如權限控管、資料加密等]
- **外部系統整合**：[如 API 串接、金流等]

## 5. 專案時程與成功指標 (Timeline & Success Metrics)
- **預估時程與里程碑**：
  - [里程碑 1] (預計時間)
  - [里程碑 2] (預計時間)
- **成功定義與指標**：
  - [指標 1]
  - [指標 2]
```
