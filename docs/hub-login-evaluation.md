# ChinaSupply Hub — 登录评估（文档保留）

**状态（P0.5 / Q2）：仅保留评估文档。不恢复服务端登录，不开发 Supabase Auth。**

## 结论

| 选项 | 决策 |
| --- | --- |
| 恢复已移除的服务端 Session / Cookie 登录 | **不做**（本阶段） |
| 接入 Supabase Auth 作为 Hub 登录 | **不做**（本阶段） |
| 文档化风险与后续选项 | **保留本文档** |

## 当前事实

- Hub 内部业务数据正式源为浏览器 `localStorage`（键 `chinasupply-hub-state-v1`）。
- 任何能打开 `/hub` 的浏览器上下文均可读写该数据；账号权限页仅为本地工作流开关，**不是** RBAC。
- 历史 `.data/chinasupply-hub.json` 为归档只读，不参与登录与鉴权。
- 产品大厅等其它模块可能仍使用既有 Supabase 登录；**与 Hub 内部工作台登录无关**，不得混称为「Hub 已登录保护」。

## 风险（未缓解）

1. 本机多操作人无隔离。
2. 无服务端审计身份（审计 actor 为本地配置字符串）。
3. 备份 JSON 含业务数据，导出后需按敏感文件保管。

## 后续可选方向（未批准，勿擅自实施）

1. **轻量服务端 Session**：恢复 Hub 专用登录 + HttpOnly cookie，数据仍可先留 localStorage 或迁服务端。
2. **Supabase Auth**：统一身份，需明确 Hub RLS / 表结构与迁移成本。
3. **只读部署门禁**：Vercel Deployment Protection / SSO，不解决同浏览器多用户写冲突。

重新开启任一项须单独确认范围（不得在未确认时进入 P2-A 或登录实现）。
