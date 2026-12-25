---
title: 新增免登入訪客預覽範例模式（localStorage 本地試玩）
version: v1.0
date: 2026-12-25
status: Active
author: Linetra Dev Team
---

| 屬性 (Metadata) | 內容 (Content) |
| :--- | :--- |
| **文件版本 (Version)** | `v1.0` |
| **最後更新 (Last Updated)** | 2026-12-25 |

# 新增免登入訪客預覽範例模式（localStorage 本地試玩）

## 變更原因

專案採免費資源與 Email 白名單控管，一般訪客無法直接登入使用；為了讓非白名單訪客也能免登入瀏覽完整網站架構與互動體驗，同時達成零 Supabase API 配額消耗與零 RLS 安全風險，需實作純前端本地儲存的訪客預覽範例模式。

## 改動方向

1. 新增 `frontend/src/mocks/demoData.ts`，以獨立命名空間（`linetra:demo:v1:*`）提供 `localStorage` 持久化與記憶體降級容錯，並以動態相對日期產生案件、任務、公文範本（含版本）與重點記事（含連結）初始範例及 `resetDemoData()`。
2. 於 `frontend/src/stores/auth.ts` 新增 `isGuest`、`enterGuestMode()` 與 `exitGuestMode()`，支援重整恢復訪客狀態，且偵測到真實 Supabase session 時自動退出訪客模式。
3. 更新 `frontend/src/router/index.ts` 放行 `session || isGuest` 存取主介面，`guestOnly` 僅阻擋真實已登入者；於 `frontend/src/views/LoginView.vue` 新增「免登入預覽範例」按鈕。
4. 更新 `frontend/src/stores/reports.ts` 與 `frontend/src/stores/knowledge.ts`，於訪客模式直接於本地執行全部 CRUD、篩選、排序與關鍵字搜尋，不呼叫 Supabase；於 `frontend/src/components/layout/MainLayout.vue` 新增訪客模式頂部橫幅（附「重置範例」與「登入正式帳號」按鈕）。
5. 更新 `frontend/src/types/models.ts` 的 `Tag` 介面補上選填 `user_id?: string`，並於 `auth.spec.ts`、`reports.spec.ts`、`LoginView.spec.ts` 補充單元測試。

## 異動檔案

### 新增

- `docs/history/2026-12-25-add-guest-demo-mode.md`
- `frontend/src/mocks/demoData.ts`

### 更新

- `README.md`
- `frontend/README.md`
- `frontend/src/components/layout/MainLayout.vue`
- `frontend/src/router/index.ts`
- `frontend/src/stores/auth.ts`
- `frontend/src/stores/knowledge.ts`
- `frontend/src/stores/reports.ts`
- `frontend/src/types/models.ts`
- `frontend/src/views/LoginView.vue`
- `frontend/tests/stores/auth.spec.ts`
- `frontend/tests/stores/reports.spec.ts`
- `frontend/tests/views/LoginView.spec.ts`

## README 檢查結果

- 根目錄 `README.md`：**已同步更新**，於「核心功能」補上「免登入訪客預覽模式 (Guest Demo Mode)」說明。
- `frontend/README.md`：**已同步更新**，於目錄結構補上 `src/mocks/`，並於「核心功能」補充訪客預覽模式說明。

## 驗證

- 單元測試：`tests/stores/auth.spec.ts`（11）、`tests/stores/reports.spec.ts`（11）、`tests/views/LoginView.spec.ts`（8）、`src/stores/knowledge.test.ts`（1）共 4 檔 / 31 tests 全部通過。
- ESLint：11 個新增與修改前端檔案 0 errors / 0 warnings。
- 前端建置：`npm run build`（`vue-tsc -b && vite build`）通過。
- 使用者實機測試確認訪客預覽模式運作正常。
