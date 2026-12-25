---
title: 新增登入 Email 白名單 Auth Hook Migration 與登入拒絕提示
version: v1.0
date: 2026-12-25
status: Active
author: Linetra Dev Team
---

| 屬性 (Metadata) | 內容 (Content) |
| :--- | :--- |
| **文件版本 (Version)** | `v1.0` |
| **最後更新 (Last Updated)** | 2026-12-25 |

# 新增登入 Email 白名單 Auth Hook Migration 與登入拒絕提示

## 變更原因

專案運行於免費資源方案，需要從資料庫與 Supabase Auth 層嚴格限制僅白名單 Email 帳號可註冊與登入，避免陌生帳號消耗 Supabase Auth 與資料庫配額，同時在前端登入頁提供明確的拒絕原因提示。

## 改動方向

1. 新增增量資料庫 Migration `supabase/migrations/20261225175000_add_allowed_emails_auth_hook.sql`，建立 `public.allowed_emails` 白名單表（啟用 RLS 且不開放前端讀寫）與 `public.hook_before_user_created(jsonb)`，並僅授權 `supabase_auth_admin` 執行與查詢。
2. 更新 `frontend/src/views/LoginView.vue` 與 `frontend/tests/views/LoginView.spec.ts`，優先辨識 Supabase `Before User Created` Auth Hook 回傳的白名單拒絕訊息與 `signup_disabled` 錯誤碼，向使用者呈現明確的中文提示。
3. 同步更新 `docs/architecture/database_design.md`、`docs/guides/supabase_setup_guide.md` 與 `docs/product/prd.md`，記錄 `allowed_emails` 資料表、RLS 預設拒絕策略與白名單驗證流程。

## 異動檔案

### 新增

- `docs/history/2026-12-25-add-email-whitelist-auth-hook.md`
- `supabase/migrations/20261225175000_add_allowed_emails_auth_hook.sql`

### 更新

- `docs/architecture/database_design.md`
- `docs/guides/supabase_setup_guide.md`
- `docs/product/prd.md`
- `frontend/src/views/LoginView.vue`
- `frontend/tests/views/LoginView.spec.ts`

## README 檢查結果

- 根目錄 `README.md`：**確認不需更新**。已於前次提交補上 `docs/guides/supabase_setup_guide.md` 索引連結，本次白名單細部設定已收錄於該手冊與 `database_design.md`，未變更根目錄概覽與快速開始步驟。
- `frontend/README.md`：**確認不需更新**。本次僅補強 `LoginView.vue` 的錯誤訊息辨識與單元測試，未新增前端環境變數或變更開發／部署流程。

## 驗證

- 單元測試：`tests/views/LoginView.spec.ts`（7/7 通過）。
- ESLint：`src/views/LoginView.vue` 與 `tests/views/LoginView.spec.ts` 0 errors / 0 warnings。
- 前端建置：`npm run build`（`vue-tsc -b && vite build`）通過。
- 遠端資料庫：已於 Supabase 建立 `allowed_emails`、`hook_before_user_created` 並於 Dashboard 綁定 `Before User Created` Auth Hook。
