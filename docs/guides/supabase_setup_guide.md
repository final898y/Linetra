---
title: Linetra Supabase 建置與驗證手冊
version: v1.4
date: 2026-12-25
status: Active
author: Linetra Dev Team
---

# Linetra Supabase 建置與驗證手冊

> 本文件是 Supabase 專案的建置、驗證與維運手冊，不是資料庫 schema 的第二份定義。資料表、欄位、enum、foreign key、index、trigger、function 與 RLS 的權威狀態，請以 [database_design.md](../architecture/database_design.md) 及正式 migration 為準。

## 1. 文件責任

| 文件 | 用途 |
| --- | --- |
| [database_design.md](../architecture/database_design.md) | 目前 Supabase schema、RLS 與資料庫設計的唯一基準 |
| 本文件 | 建立專案、設定環境、執行 migration 與驗證操作 |
| [document_template_and_key_notes_lecture.md](document_template_and_key_notes_lecture.md) | 公文範本與重點記事的功能規格 |
| `docs/guides/*migration*.md` | 單次 schema 變更的背景與執行紀錄 |

不要在本文件新增另一份長期維護的完整 `CREATE TABLE`、RLS 或 index 定義；若 schema 改變，應先更新 migration，再更新 `database_design.md`。

## 2. 目前環境狀態

目前 Supabase `public` schema 已包含：

- `users`
- `allowed_emails`（登入白名單，Auth Hook 專用）
- `reports`
- `report_items`
- `tags`
- `report_tags`
- `document_templates`
- `document_template_versions`
- `key_notes`
- `key_note_links`

目前已完成的特別變更：

- `template_type` enum 已加入 `youth_policy_update`。
- 10 張 public table 已啟用 RLS（其中 `allowed_emails` 不開放前端讀寫）。
- Supabase Auth `Before User Created` Hook 已綁定 `public.hook_before_user_created(jsonb)` 進行登入 Email 白名單管制。
- `reports`、`document_templates`、`key_notes` 已套用 `handle_updated_at()` trigger。

完整狀態與遠端快照請參考 [database_design.md](../architecture/database_design.md)。

## 3. 建立 Supabase 專案

1. 在 Supabase 建立專案。
2. 記錄 Project URL 與 publishable key。
3. 在 Authentication 中設定 Google 登入提供者、redirect URL，並於 **Auth Hooks → Before User Created** 綁定 `public.hook_before_user_created`（搭配 `public.allowed_emails` 管理允許註冊之 Email 白名單）。
4. 不要將 service role key 放入前端環境變數、repository 或文件。
5. 將本機 `.env` 設定為：

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

前端 client 入口為 `frontend/src/api/supabase.ts`。前端只應使用 publishable key，資料權限由 Auth session 與 PostgreSQL RLS 控制。

## 4. Schema 初始化與 Migration 管理

正式資料庫 migration 檔案統一存放於 `supabase/migrations/`，採標準時間戳命名：`<YYYYMMDDHHMMSS>_<topic>.sql`。

目前基準檔案為 `supabase/migrations/20261225000000_baseline_schema.sql`（含 9 張 `public` 資料表、Enum、Function、Index、RLS Policy 與 `auth.users` 同步 Trigger）。

### 4.1 日常增量變更流程（建議）

1. 先在測試 Supabase 專案驗證 SQL。
2. 於 `supabase/migrations/` 新增獨立增量檔案（例如 `20261226100000_add_xxx.sql`），**不要回頭修改既有 baseline 檔**。
3. 執行 migration（透過 Supabase SQL Editor 或 `npx supabase db push`）。
4. 執行驗證查詢確認欄位、constraint、RLS、index、enum 與 trigger。
5. 更新 [database_design.md](../architecture/database_design.md) 與 `frontend/src/types/database.types.ts`。
6. 執行前端測試與 build。

### 4.2 匯出遠端 Schema 與處理 `auth.users` Trigger

若未來需要重新匯出遠端完整 baseline schema，請在專案根目錄執行：

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db dump --remote --schema public -f supabase/migrations/<YYYYMMDDHHMMSS>_baseline_schema.sql
```

> **重要**：`--schema public` 不會匯出掛在 `auth.users` 上的自訂 Trigger（切勿改用 `--schema auth`，以免混入 Supabase 內部系統表）。每次重新匯出 baseline 後，務必檢查並於檔尾補上（或另以獨立 migration 維護）`auth.users` 的同步 Trigger：

```sql
DROP TRIGGER IF EXISTS "on_auth_user_synced" ON "auth"."users";

CREATE TRIGGER "on_auth_user_synced"
    AFTER INSERT OR UPDATE OF "email", "raw_user_meta_data"
    ON "auth"."users"
    FOR EACH ROW
    EXECUTE FUNCTION "public"."handle_new_user"();
```

若未來新增其他掛在 `auth.*` 的 Trigger，亦應採相同原則：日常直接寫進增量 migration 檔，重建 baseline 時一併檢查補齊。

## 5. RLS 驗證

每張 public table 都應確認 RLS 開啟：

```sql
select
  n.nspname as schemaname,
  c.relname as tablename,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as force_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by c.relname;
```

查詢 policy：

```sql
select
  p.schemaname,
  p.tablename,
  c.relrowsecurity as rowsecurity,
  p.policyname,
  p.permissive,
  p.roles,
  p.cmd,
  p.qual,
  p.with_check
from pg_policies p
join pg_class c on c.relname = p.tablename
join pg_namespace n
  on n.oid = c.relnamespace
 and n.nspname = p.schemaname
where p.schemaname = 'public'
order by p.tablename, p.policyname;
```

驗證時至少要測試：

- 使用者只能讀寫自己的 `reports`。
- `report_items`、`document_template_versions`、`key_note_links` 不能繞過父表 owner 權限。
- 未登入使用者不能讀取個人資料。
- `tags` 與 `report_tags` 僅允許案件與標籤擁有者本人操作。

## 6. Schema 驗證查詢

### 6.1 資料表與欄位

```sql
select
  table_name,
  column_name,
  ordinal_position,
  data_type,
  udt_name,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;
```

### 6.2 Foreign key、primary key 與 unique constraint

```sql
select
  ns.nspname as schema_name,
  conrel.relname as table_name,
  con.conname as constraint_name,
  pg_get_constraintdef(con.oid) as constraint_definition
from pg_constraint con
join pg_class conrel on conrel.oid = con.conrelid
join pg_namespace ns on ns.oid = conrel.relnamespace
where ns.nspname = 'public'
order by conrel.relname, con.conname;
```

### 6.3 Index

```sql
select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
order by tablename, indexname;
```

### 6.4 Enum、function 與 trigger

請使用 [database_design.md](../architecture/database_design.md) 第 9 節的查詢，並將結果與前端型別及正式 migration 比對。

## 7. 變更後檢查清單

- [ ] 已在測試專案驗證 migration。
- [ ] 已確認欄位、enum、constraint、index、trigger、function 與 RLS。
- [ ] 已更新 `database_design.md`。
- [ ] 已同步更新 `frontend/src/types/database.types.ts`。
- [ ] 已新增或更新測試。
- [ ] 已執行 `npm run test` 與 `npm run build`。
- [ ] 已確認根目錄 `README.md` 與 `frontend/README.md` 是否需要更新。
- [ ] commit 前已在 `docs/history/` 建立變更紀錄。

## 8. 安全注意事項

- 不要把 service role key 放入前端或提交至 Git。
- 不要只用前端條件判斷資料權限。
- 不要直接在正式環境手動修改 schema 而不留下 migration 紀錄。
- 不要把 SQL Editor 的查詢結果與任何機密憑證一起分享。
