---
title: 修正 OAuth 回調錯誤在跳轉登入頁時遺失的問題
version: v1.0
date: 2026-12-25
status: Active
author: Linetra Dev Team
---

| 屬性 (Metadata) | 內容 (Content) |
| :--- | :--- |
| **文件版本 (Version)** | `v1.0` |
| **最後更新 (Last Updated)** | 2026-12-25 |

# 修正 OAuth 回調錯誤在跳轉登入頁時遺失的問題

## 變更原因

當非白名單帳號登入被 Supabase Auth Hook 或 `signup_disabled` 拒絕時，Supabase 會將瀏覽器導回根路徑 `/#error=...`（或 `/?error=...`）。在 `LoginView.vue` 掛載前，`@supabase/auth-js` 初始化會清空 URL hash，且 `router.beforeEach` 執行 `next({ name: 'login' })` 亦會遺失原本的 `query` 與 `hash`，導致登入頁完全無法顯示拒絕原因。

## 改動方向

1. 於 `frontend/src/stores/auth.ts` 抽離共用 `parseOAuthCallbackError()`，於模組載入時同步擷取 OAuth 回調錯誤並於 `initialize()` 保留至 `authStore.error`（僅在成功取得 `session` 時清除）。
2. 於 `frontend/src/router/index.ts` 未登入重導至 `/login` 時保留 `to.query` 與 `to.hash`。
3. 於 `frontend/src/views/LoginView.vue` 重用 `parseOAuthCallbackError()`，消除重複邏輯。
4. 補充 `frontend/tests/stores/auth.spec.ts` 與 `frontend/tests/views/LoginView.spec.ts` 測試覆蓋。

## 異動檔案

### 新增

- `docs/history/2026-12-25-preserve-oauth-callback-error-on-redirect.md`

### 更新

- `frontend/src/router/index.ts`
- `frontend/src/stores/auth.ts`
- `frontend/src/views/LoginView.vue`
- `frontend/tests/stores/auth.spec.ts`
- `frontend/tests/views/LoginView.spec.ts`

## README 檢查結果

- 根目錄 `README.md`：**確認不需更新**。本次為前端 OAuth 錯誤狀態保留之 Bug 修正，未變更系統架構、快速開始或文件索引。
- `frontend/README.md`：**確認不需更新**。未變更環境變數、目錄結構、指令或部署流程。

## 驗證

- 單元測試：`tests/stores/auth.spec.ts`（9）+ `tests/views/LoginView.spec.ts`（7）共 16/16 通過。
- ESLint：所有異動前端與測試檔案 0 errors / 0 warnings。
- 前端建置：`npm run build`（`vue-tsc -b && vite build`）通過。
- 使用者實機驗證：非白名單帳號登入時已正確於登入頁顯示錯誤提示。
