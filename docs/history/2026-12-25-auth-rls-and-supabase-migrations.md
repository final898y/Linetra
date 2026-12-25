---
title: 登入驗證錯誤處理、RLS 安全收斂與 Supabase Migration 基準建立
version: v1.0
date: 2026-12-25
status: Active
author: Linetra Dev Team
---

| 屬性 (Metadata) | 內容 (Content) |
| :--- | :--- |
| **文件版本 (Version)** | `v1.0` |
| **最後更新 (Last Updated)** | 2026-12-25 |

# 登入驗證錯誤處理、RLS 安全收斂與 Supabase Migration 基準建立

## 變更原因

1. `docs/product/prd.md` 中的帳號驗證規格仍描述早期自建後端 API（`/auth/*`、HttpOnly Cookie JWT、Refresh Token 黑名單、`users.google_id`），與專案現行 Supabase Auth 架構不一致。
2. 前端 `auth.ts`、`LoginView.vue`、`App.vue` 與 `router/index.ts` 在登入初始化失敗、Google OAuth 回調錯誤或 `signInWithOAuth` 失敗時缺乏完整的錯誤狀態管理與使用者可見提示，測試覆蓋也偏少。
3. 遠端 Supabase 資料庫尚有 `auth.users` 同步 Trigger 安全強化與 `RLS-001` ~ `RLS-004` 待決策項目（特別是 `report_tags` 與 `tags` 原本對所有 `authenticated` 使用者開放寬鬆 `true` policy）。
4. 專案先前缺乏 `supabase/migrations/` 正式基準檔，不利於未來環境重建與資料庫版本控管。

## 改動方向

1. **PRD 規格對齊**：更新 `docs/product/prd.md`（`v2.1`）的 FR-06、10.1 `users`、11.3 Auth 介面、12.1 錯誤狀態、NFR-05、AC-06 與風險清單，全面對齊 Supabase Auth（Google OAuth 2.0）與 PostgreSQL RLS 架構。
2. **前端登入錯誤處理與測試**：
   - `frontend/src/stores/auth.ts`：新增 `error` 與 `clearError()`，防止重試 `initialize()` 時重複註冊 `onAuthStateChange` 監聽，並確保取得初始 session 後正常結束 `loading`。
   - `frontend/src/views/LoginView.vue`：解析 OAuth 回調 URL（query / hash）錯誤參數與 `authStore.error`，於 `role="alert"` 顯示明確提示，重試時自動清除舊錯誤。
   - `frontend/src/App.vue` 與 `frontend/src/router/index.ts`：捕捉 `initialize()` 失敗，避免未處理的 Promise Rejection 並導回 `/login`。
   - 擴充 `frontend/tests/stores/auth.spec.ts` 並新增 `frontend/tests/views/LoginView.spec.ts`。
3. **遠端資料庫安全收斂與前端同步（已於遠端執行並驗證）**：
   - 強化 `public.handle_new_user()`（`SET search_path = public`、`ON CONFLICT DO UPDATE`、姓名 fallback）並建立 `on_auth_user_synced` 同時監聽 `auth.users` 的 `INSERT` 與 `UPDATE`。
   - `RLS-004`：`public.users` 的 `SELECT` 限縮為 `authenticated` 並預先開放本人 `UPDATE`。
   - `RLS-003`：`public.report_items` 明確補齊與 `USING` 一致的 `WITH CHECK`。
   - `RLS-002`：`public.tags` 改為個人專屬標籤（新增 `user_id NOT NULL`、`UNIQUE (user_id, name)`、RLS 限縮為 `auth.uid() = user_id`），同步更新 `database.types.ts`、`reports.ts`、`ReportCreateView.vue` 與 `reports.spec.ts`。
   - `RLS-001`：`public.report_tags` 改為同時驗證 `reports.user_id = auth.uid()` 與 `tags.user_id = auth.uid()`（含 `WITH CHECK`）。
4. **建立 `supabase/migrations/` 基準與文件同步**：
   - 透過 Supabase CLI 匯出遠端完整 schema 至 `supabase/migrations/20261225000000_baseline_schema.sql`，並補齊 `auth.users` 的 `on_auth_user_synced` Trigger。
   - 更新 `docs/architecture/database_design.md`（升級為 `Verified`）、`docs/guides/supabase_setup_guide.md`（補齊第 4 節 Migration 與 `auth.users` Trigger 維護流程）、`docs/architecture/system_architecture.md` 與 `docs/architecture/project_architecture_guidelines.md`。

## 異動檔案

### 新增

- `docs/history/2026-12-25-auth-rls-and-supabase-migrations.md`
- `frontend/tests/views/LoginView.spec.ts`
- `supabase/.gitignore`
- `supabase/README.md`
- `supabase/config.jsonc`
- `supabase/migrations/20261225000000_baseline_schema.sql`

### 更新

- `README.md`
- `docs/architecture/database_design.md`
- `docs/architecture/project_architecture_guidelines.md`
- `docs/architecture/system_architecture.md`
- `docs/guides/supabase_setup_guide.md`
- `docs/product/prd.md`
- `frontend/src/App.vue`
- `frontend/src/router/index.ts`
- `frontend/src/stores/auth.ts`
- `frontend/src/stores/reports.ts`
- `frontend/src/types/database.types.ts`
- `frontend/src/views/LoginView.vue`
- `frontend/src/views/ReportCreateView.vue`
- `frontend/tests/stores/auth.spec.ts`
- `frontend/tests/stores/reports.spec.ts`

## README 檢查結果

- 根目錄 `README.md`：**已同步更新**。補充 `docs/guides/supabase_setup_guide.md` 文件連結並更新最後更新日期為 `2026-12-25`。
- `frontend/README.md`：**確認不需更新**。本次前端改動為既有登入錯誤處理補強、個人標籤寫入參數對齊與單元測試新增，未變更環境變數、目錄結構、開發指令或對外功能說明。

## 驗證

- 目標單元測試：`tests/stores/auth.spec.ts`（8）、`tests/views/LoginView.spec.ts`（5）、`tests/stores/reports.spec.ts`（10）共 3 檔 / 23 tests 全部通過。
- 前端建置：`npm run build`（`vue-tsc -b && vite build`）通過。
- ESLint：所有異動前端與測試檔案 0 errors / 0 warnings。
- 遠端資料庫：已於 Supabase SQL Editor 逐階段驗證 `on_auth_user_synced` Trigger 與 `users`、`report_items`、`report_tags`、`tags` 的最新 RLS Policy，並匯出為 `supabase/migrations/20261225000000_baseline_schema.sql`。
