---
title: 補充前端 Vercel CLI 部署與更新指南
version: v1.0
date: 2026-12-25
status: Active
author: Linetra Dev Team
---

| 屬性 (Metadata) | 內容 (Content) |
| :--- | :--- |
| **文件版本 (Version)** | `v1.0` |
| **最後更新 (Last Updated)** | 2026-12-25 |

# 補充前端 Vercel CLI 部署與更新指南

## 變更原因

`frontend/README.md` 原本只涵蓋本機開發、環境變數與 Google Calendar 設定，缺少使用 Vercel CLI 上傳更新正式網站的標準步驟與部署前檢查清單；根目錄 `README.md` 亦缺少指向 `frontend/README.md` 的文件導覽連結。

## 改動方向

1. 於 `frontend/README.md` 新增「Vercel 部署與更新」章節，記錄 `frontend/vercel.json` 設定、初次／換機準備（`npx vercel login` / `npx vercel link`、Vercel 環境變數、Supabase Auth Redirect URLs、Google OAuth Authorized JavaScript origins）與日常更新指令（`npx vercel --prod`）。
2. 於根目錄 `README.md` 的「專案文件」索引補上指向 `frontend/README.md` 的導覽連結。

## 異動檔案

### 新增

- `docs/history/2026-12-25-add-vercel-deploy-guide.md`

### 更新

- `README.md`
- `frontend/README.md`

## README 檢查結果

- 根目錄 `README.md`：**已同步更新**，補上指向 `frontend/README.md` 的文件索引連結。
- `frontend/README.md`：**已同步更新**，新增「Vercel 部署與更新」章節。

## 驗證

- 已確認兩份 README 的連結與指令格式正確，且無程式碼異動。
- 已執行 `git diff --staged --check`。
