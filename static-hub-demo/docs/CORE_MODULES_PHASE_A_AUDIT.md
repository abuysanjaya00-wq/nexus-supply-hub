# ChinaSupply Hub 第一批核心模块 · 阶段 A 审计报告

日期：2026-12-12（Asia/Shanghai）  
范围：`static-hub-demo` 静态经营中枢  
约束：不修改 1688 采购助手（`#/hub/market*`、`etsy-catalog.js`）；不重置本机数据；不删路由。

## 0. Git / 工作区检查

| 项 | 结果 |
| --- | --- |
| 审计时所在分支 | `cursor/product-list-import-workbench-2f7b`（干净，已与远端同步） |
| 本阶段工作分支 | `cursor/core-modules-phase-a-2f7b` |
| 工作区未提交修改 | 无（审计开始时） |
| stash | 存在他人/他任务 WIP（`p2a-1688-candidates`），**未触碰、未清理** |
| 备份 | `static-hub-demo/backups/core-modules-phase-a-2026-12-12/` |

## 1. 路由与模块现状

| 模块 | 路由 | 侧栏 | 实现程度 |
| --- | --- | --- | --- |
| 1688 / Etsy 类目（禁止改） | `#/hub/market`, `#/hub/market/etsy-1688` | 选品中心 | 已实现；本次锁定 |
| 产品总库 | `#/hub/product-list` | 供应链中心 | 五步导入工作台已有；字段/主数据未完全达标 |
| 目录入库 | `#/hub/catalog-intake` | 供应链中心 | 粘贴+CSV；**无**五步映射预览 |
| 产品核实 | `#/hub/products` | 供应链中心 | 简单状态按钮；无分项核实清单 |
| 供应商管理 | `#/hub/suppliers` | 供应链中心 | 名称/城市/备注；无 Supplier_ID 关联产品 |
| 多店铺分配 | `#/hub/portfolio/assign` 等 | Etsy 合作目录 | 已有唯一归属+转移 |
| 图片素材 | `#/hub/portfolio/media` | 同上 | 仅元数据登记；无文件/引用存储 |
| Catalog Pro | `#/hub/partner-catalog/pro` | 同上 | **独立** `b2b_*` localStorage |
| 卖家预览 | `#/seller` | 同上 | 读 `products` 已上架；字段较少 |

遗留隐藏路由仍保留：`#/hub/partner-catalog`、`#/hub/albums`、WhatsApp/邮箱客户等。

## 2. 存储与 ID

| 项 | 结论 |
| --- | --- |
| IndexedDB | **未使用** |
| Hub 键 | `csh-static-hub-v1` |
| Catalog Pro 键 | `b2b_catalog_items_v6` 等（与 Hub **隔离**） |

| ID | 现状 |
| --- | --- |
| Product_ID | `supply.product_id` 部分具备；`products.id` 另一套；二者未统一 |
| Supplier_ID | 仅有 `suppliers.id`；产品用文本 `shop`/`supplier`，无外键 |
| Store_ID | `stores.store_id` + `products.assigned_store_id` 已可用 |
| Image_ID | 仅有 `assets.asset_id`；无图片文件/安全引用层 |

## 3. 三套产品数据（核心架构风险）

```
① state.supply     ← 产品总库导入
② state.products   ← 目录入库写入 / 产品核实 / 店铺分配 / 卖家预览
③ b2b_* Catalog Pro ← 画册独立导入
```

这与「产品总库是唯一主档案、其他模块只引用」**冲突**。  
Catalog Pro 与卖家预览当前**不读** `supply`。

## 4. 各模块差距摘要

### 产品总库
- 已有：搜索、部分筛选、图片、五步导入、批次、重复链接跳过、Product_ID 回填  
- 缺：编辑/详情、完整字段表、Supplier_ID、店铺分配视图、导出、与 `products` 统一

### 目录入库
- 已有：粘贴/CSV、适合度、写入核实  
- 缺：xlsx、字段映射五步、批次、与总库同一 Product_ID 入口

### 产品核实
- 已有：待核实→已核实→已批准→已上架  
- 缺：分项核实、证据、人员、知识产权项、禁止 AI 自动批准（当前无 AI 批准，可保持人工）

### 供应商
- 缺：Supplier_ID 规范字段、合作能力、审核状态、产品反向关联

### 多店铺分配
- 已有：一产品一店正式归属、转移确认、事件账本  
- 待加强：仅「已批准」可分配的硬门槛、未分配列表体验

### 图片素材
- 风险：大量 base64 写入 localStorage 会撑爆配额  
- 需：**文件引用 + 备份机制**，禁止无限制塞 LS

### Catalog Pro / 卖家预览
- 需改为读取已批准主数据 + 字段白名单  
- 严禁客户侧出现：成本、利润、供应商联系方式、1688 采购链接、内部备注

## 5. 验收相关现状速查

| 验收点 | 现状 |
| --- | --- |
| 旧数据可保留 | 是（追加/合并 emptyState） |
| 采购助手不变 | 是（未改；后续锁定） |
| 重复不新建 Product_ID | 总库导入按链接跳过；入库→核实仍可能新建 `prd-*` |
| 一产品一店 | 分配逻辑已有 |
| Catalog 不泄密 | 卖家预览较好；Catalog Pro 仍含成本/1688 |
| 手机端 | 总库已改善；其他页参差 |

## 6. 最小改造方案（需你确认后才进入阶段 B）

### 方案 M1 — 主数据统一（推荐）

1. **以 `supply` 为唯一产品主档案**（Product_ID = `product_id`）。  
2. `products` 降级为「核实/分配视图」：只引用 `product_id`，**不再**作为第二套主数据新建副本。  
3. 目录入库五步确认后 **写入/更新 supply**，核实状态写在同一记录。  
4. 旧 `products` 记录：一次性**非破坏映射**（按 `source_raw.offer_id` / 名称+店 尝试挂 `product_id`）；映射不上的保留并标「待人工关联」，**不删除**。  
5. 1688 采购助手：**零修改**。

### 方案 M2 — Catalog Pro 同源

1. Catalog Pro 增加「从已批准店铺产品生成画册」只读导入。  
2. 保留现有 `b2b_*` 作为画册草稿缓存，但展示字段走白名单。  
3. 卖家预览改为读主数据白名单视图，不读成本/1688。

### 方案 M3 — 图片安全存储

1. 小图可继续 data URL（有配额警告）。  
2. 默认：保存 `image_ref`（URL 或用户本机文件名/相对路径说明）+ 元数据；大批量导出 ZIP 说明，**不**把整包 base64 永久写入 `csh-static-hub-v1`。  
3. 授权默认「待确认」，未授权不可标对外可用。

### 请你确认

请回复选择（可多选）：

1. **是否批准 M1**（supply 唯一主档案，products 改为引用）？  
2. **是否批准 M2**（Catalog Pro / 卖家预览改读主数据 + 白名单）？  
3. **是否批准 M3**（图片以引用为主，限制 LS 大图）？  
4. 若有保留双轨（supply 采集 + products 正式）的偏好，请说明，将改为「确认晋升」管道而非合并。

**在你确认前，不开始阶段 B 的结构性改造。**  
确认后按顺序：B 总库+入库+核实 → C 供应商 → D 店铺分配 → E 素材 → F 画册+预览；每阶段测试再进入下一阶段。

## 7. 阶段 A 交付物

| 交付 | 位置 |
| --- | --- |
| 本审计报告 | `static-hub-demo/docs/CORE_MODULES_PHASE_A_AUDIT.md` |
| 改前备份 | `static-hub-demo/backups/core-modules-phase-a-2026-12-12/` |
| 代码修改 | **无功能性代码改动**（仅文档+备份） |

## 8. 已知风险

- 强行三库合并若无映射策略，会重复 Product_ID 或丢分配关系。  
- Catalog Pro 与 Hub 若不同源，客户目录与经营主数据会再次分叉。  
- localStorage 配额导致导入大图后「整库写失败」风险真实存在。  
- stash 中有其他任务 WIP，后续操作不得 `stash drop` / 强制清理。
