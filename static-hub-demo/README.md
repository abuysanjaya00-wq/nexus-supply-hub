# ChinaSupply Hub · 静态前端

纯 HTML / CSS / JS，无需 Node、无需 Vercel。业务数据保存在当前浏览器的 `localStorage`。

侧栏已精简为：**选品中心**、**产品总库**、**Catalog Pro 画册**。配色对齐 Catalog Pro 蓝色（`#1976d2`）。旧路由仍可访问；导航隐藏不等于功能删除。

Catalog Pro 在 Hub 内：`#/hub/partner-catalog/pro`。

## 本地打开

```bash
cd static-hub-demo
python3 -m http.server 8765 --bind 127.0.0.1
```

浏览器访问 http://127.0.0.1:8765/

- 工作台：`#/hub`
- Catalog Pro：`#/hub/partner-catalog/pro`
- 旧地址 `catalog-pro.html` 会自动跳转到上述路由

## 使用步骤

1. 打开首页，点「进入平台」。
2. 需要示例时，左侧点「载入示例数据」。
3. 「Etsy全类目·1688指令」可展开官方卖家类目树（约 3000+ 节点，含 1–6 级细分），搜索并复制采购短指令。
4. 主流程：选品产品列表 → 目录入库 → 合作目录 / Catalog Pro → Facebook 广告图 → 合作问卷 → WhatsApp 客户。
5. Catalog Pro 在「③ 合作目录」下，与 Hub 同页：粘贴 Excel、导入 xlsx、翻译标题、核算报价、导出画册与存档。
6. 「Etsy 多店铺规划」里，同一产品第二次分配给另一家店会被拒绝。
7. 「产品图片素材中心」里，未授权素材不能标成可提供给合作卖家。

## 范围

- 不登录、不连接 Etsy、不自动打开 1688、不自动外发消息。
- 产品总库使用五步批量导入工作台（上传/粘贴 → 识别 → 映射 → 预览检查 → 人工确认入库）；只追加，不覆盖；重复链接跳过且不新建 Product_ID。
- 目录入库支持粘贴文本和 CSV/TXT；Catalog Pro 另有独立的画册 xlsx 导入。
- 广告图是页面草稿，可打印或另存，不会上传到任何平台。
- 类目数据来自 `data/etsy/seller-categories.v1.json`（官方卖家完整类目静态快照）。
