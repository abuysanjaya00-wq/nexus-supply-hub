# 经营中枢导航精简 · 第一阶段交付

日期：2026-12-11（Asia/Shanghai）  
范围：仅侧边栏重组与新入口占位；**不删除**既有路由与功能；**不改** localStorage 键与字段。

## 数据保护

| 项 | 说明 |
| --- | --- |
| Hub 状态键 | `csh-static-hub-v1`（未改名、未迁移、未清空） |
| Catalog Pro 键 | `b2b_catalog_items_v6` / `b2b_category_tree_v6` / `b2b_pricing_config_v6` / `b2b_settings_v6` 等（未改） |
| 备份目录 | `static-hub-demo/backups/nav-phase1-2026-12-11/`（改前的 `app.js` / `index.html` / `styles.css` / `README.md`） |
| 本阶段禁止 | 自动重置 storage、改字段含义、用演示数填充经营统计 |

用户主动点「清除本机数据」仍会清空 Hub 键；导航改造本身不会触发清除。

## 原导航 → 新导航映射

| 原侧栏位置 | 原路由 | 新工作区 | 新侧栏名称 | 路由是否保留 |
| --- | --- | --- | --- | --- |
| 工作台 | `#/hub` | 经营中枢 | 工作台 | 是 |
| ① 选品 / Etsy全类目·1688指令 | `#/hub/market/etsy-1688` | 选品中心 | 1688 采购指令 | 是 |
| ① 选品 / 类目研究 | `#/hub/market` | 选品中心 | Etsy 全类目研究 | 是 |
| 设置 / 竞品 | `#/hub/competitors` | （侧栏隐藏） | — | **路由保留** |
| 设置 / 机会 | `#/hub/opportunities` | （侧栏隐藏） | — | **路由保留** |
| 设置 / 工艺 | `#/hub/craft` | （侧栏隐藏） | — | **路由保留** |
| ① 选品 / 产品列表 | `#/hub/product-list` | 供应链中心 | 产品总库 | 是 |
| ② 目录入库 / 目录入库 | `#/hub/catalog-intake` | 供应链中心 | 目录入库 | 是 |
| ② / 产品核实 | `#/hub/products` | 供应链中心 | 产品核实 | 是 |
| ② / 供应商 | `#/hub/suppliers` | 供应链中心 | 供应商管理 | 是 |
| ② / 询盘工作台 | `#/hub/inquiries` | 供应链中心 | 询盘管理 | 是 |
| ② / 成本利润 | `#/hub/costs` | 供应链中心 | 成本利润 | 是 |
| ② / 报价 | `#/hub/quotes` | 客户与报价 | 报价管理 | 是（侧栏挪组） |
| Etsy 多店铺规划 / * | `#/hub/portfolio…` | Etsy 合作目录 | 同名各项 | 是 |
| ③ / Catalog Pro | `#/hub/partner-catalog/pro` | Etsy 合作目录 | Catalog Pro 画册 | 是 |
| ③ / 卖家预览 | `#/seller` | Etsy 合作目录 | 卖家预览 | 是 |
| ③ / 产品目录管理 | `#/hub/partner-catalog` | （侧栏隐藏） | — | **路由保留** |
| ③ / 产品图册 | `#/hub/albums` | （侧栏隐藏） | — | **路由保留** |
| ④ Facebook广告图 | `#/hub/ads/facebook` | 招商获客 | Facebook 广告素材 | 是 |
| ④ Etsy合作广告 | `#/hub/ads/etsy` | 招商获客 | Etsy 合作广告 | 是 |
| ④ 广告线索 | `#/hub/leads` | 招商获客 | 招商线索 | 是 |
| ④ 合作问卷登记 | `#/hub/leads/survey` | 招商获客 | 合作问卷 | 是 |
| ⑤ WhatsApp客户 | `#/hub/customers/whatsapp` | （侧栏隐藏） | — | **路由保留** |
| ⑤ 邮箱客户 | `#/hub/customers/email` | （侧栏隐藏） | — | **路由保留** |
| — | `#/hub/customers` | 客户与报价 | 客户档案 | **新路由**（只读聚合现有 customers，不改 ID） |
| — | `#/hub/customers/needs` | 客户与报价 | 客户需求 | **新占位** |
| ⑤ 目录推送 | `#/hub/pushes` | 客户与报价 | 目录推送 | 是 |
| ⑤ 跟进 | `#/hub/follow-ups` | 客户与报价 | 客户跟进 | 是 |
| — | `#/hub/orders` 及子路由 | 合作订单 | 订单/采购/生产/物流/售后 | **新占位** |
| 设置 / * | `#/hub/settings/*` | 系统设置 | 同名 | 是 |

## 功能清单（已实现 / 部分 / 空）

| 状态 | 功能 |
| --- | --- |
| 已实现 | 工作台、Etsy 类目树与 1688 短指令、产品总库导入、目录入库筛选、产品核实、供应商、询盘草稿、报价、成本、合作目录打印、Catalog Pro、图册、卖家预览、FB/Etsy 广告草稿、线索、问卷、WhatsApp/邮箱客户表、推送、跟进、多店铺规划全套、素材唯一归属规则、数据备份/设置/证据/日志、竞品/机会/工艺列表 |
| 部分实现 | 客户档案（第一阶段仅统一列表展示，联系方式类型列；未做 Partner_ID 关联改造）、产品总库与正式产品仍是两套数组（`supply` / `products`，第二阶段再统一 Product_ID）、询盘报价跟进尚未强制 Partner_ID |
| 空占位（新） | 客户需求；订单管理；采购审批；生产进度；国际物流；售后记录 |
| 侧栏隐藏但可用 | `#/hub/competitors`、`#/hub/opportunities`、`#/hub/craft`、`#/hub/partner-catalog`、`#/hub/albums`、`#/hub/customers/whatsapp`、`#/hub/customers/email` |

## 第二阶段（未做）

- 统一 Product_ID 主数据与展示源
- WhatsApp/邮箱深度合并与 Partner_ID
- 线索/问卷强关联客户档案
- 合作订单真实流程（人工采购审批）
- 去掉重复页面（仅在你批准删除后）

## 未完成事项

- 合作订单五页仅为导航占位
- 客户需求仅为占位
- 数据模型统一与重复入口收敛留待第二阶段

## 路由测试结果

- 测试路由数：43
- 失败：0
- 侧栏分组：经营中枢, 选品中心, 供应链中心, Etsy 合作目录, 招商获客, 客户与报价, 合作订单, 系统设置
- 页面错误：无

## 本机数据完整性

- `csh-static-hub-v1` 在载入示例并遍历关键路由后内容不变：是
- 长度：5894 → 5894
- 说明：访问 Catalog Pro 可能写入其原有汇率缓存键（如 `b2b_fx_v6`），这是既有行为，不是导航清空 Hub 数据。
