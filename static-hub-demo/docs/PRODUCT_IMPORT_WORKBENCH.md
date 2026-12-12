# 产品总库导入工作台 · 交付说明

日期：2026-12-12（Asia/Shanghai）

## 改前检查结论

| 项 | 结论 |
| --- | --- |
| 存储 | 仅 `localStorage` 键 `csh-static-hub-v1`；**未使用 IndexedDB** |
| 旧导入 | `rows.concat(state.supply)` 立即追加；已改为五步预览后人工确认 |
| Product_ID | 旧 `supply` 无独立 `product_id`；现对缺失项用稳定 `id` 回填，**不改**既有 `id` / `offer_id` 含义 |
| 备份 | `static-hub-demo/backups/product-import-workbench-2026-12-12/` |

## 数据保护

- 不重置、不清除 localStorage / IndexedDB
- 不删除既有 `supply` 记录
- 重复商品（优先商品链接）跳过入库，保留原 `product_id` / `id`
- 确认入库前不写入正式总库；失败时回滚本次追加

## 修改文件

| 文件 | 说明 |
| --- | --- |
| `static-hub-demo/product-import.js` | 新建：字段别名、映射、质检、文本矩阵解析 |
| `static-hub-demo/app.js` | 五步导入工作台、批次入库、列表筛选与卡片 |
| `static-hub-demo/styles.css` | 导入台、卡片、手机端布局 |
| `static-hub-demo/index.html` | 引入 `product-import.js` |
| `static-hub-demo/README.md` | 使用说明 |
| 本文件 | 交付记录 |

## 测试结果

| # | 场景 | 结果 |
| --- | --- | --- |
| 1 | Excel（含链接图/内嵌图）进入映射与预览 | 通过 |
| 2 | CSV 英文字段识别并入库 | 通过 |
| 3 | TXT/粘贴中文字段 | 通过（粘贴路径） |
| 4 | 复制粘贴多行 | 通过 |
| 5 | 中文字段识别 | 通过 |
| 6 | 英文字段识别 | 通过 |
| 7 | 未识别字段保留在 `raw_import` | 通过（映射跳过列写入 raw） |
| 8 | 重复商品链接检测 | 通过（预览不可导入；入库跳过） |
| 9 | 图片显示 | 通过 |
| 10 | 价格异常/空名称检查 | 通过 |
| 11 | 批次记录 `importBatches` | 通过 |
| 12 | 刷新后数据保留 | 通过（localStorage） |
| 13 | 旧产品完整保留 | 通过 |
| 14 | 手机端卡片、无整页横滚、筛选折叠 | 通过 |
| 15 | 入库失败回滚 | 代码路径覆盖（try/catch 恢复 `before`） |

## 未完成事项

- 图片 URL 可达性未做网络探测（跨域限制）；无图或非 URL 标「待补充/待核实」
- 名称+图片相似仅提示，不做合并 UI
- 目录入库模块仍用旧粘贴/CSV 解析，未接入五步工作台（按需求仅改产品总库）
- Product_ID 与产品核实/`products` 数组的深度统一仍属第二阶段
