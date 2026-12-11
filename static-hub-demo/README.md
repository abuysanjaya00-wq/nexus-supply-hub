# ChinaSupply Hub · 静态前端

纯 HTML / CSS / JS，无需 Node、无需 Vercel。业务数据保存在当前浏览器的 `localStorage`。

## 本地打开

```bash
cd static-hub-demo
python3 -m http.server 8765 --bind 127.0.0.1
```

浏览器访问：

- Hub：http://127.0.0.1:8765/
- Catalog Pro：http://127.0.0.1:8765/catalog-pro.html

## 使用步骤

1. 打开首页，点「进入平台」。
2. 需要示例时，左侧点「载入示例数据」。
3. 「Etsy全类目·1688指令」可展开官方卖家类目树（约 3000+ 节点，含 1–6 级细分），搜索并复制采购短指令。
4. 主流程：选品产品列表 → 目录入库 → 合作目录 / Catalog Pro → Facebook 广告图 → 合作问卷 → WhatsApp 客户。
5. Catalog Pro 在「③ 合作目录」下：粘贴 Excel、导入 xlsx、翻译标题、核算报价、导出画册与存档。
6. 「Etsy 多店铺规划」里，同一产品第二次分配给另一家店会被拒绝。
7. 「产品图片素材中心」里，未授权素材不能标成可提供给合作卖家。

## 范围

- 不登录、不连接 Etsy、不自动打开 1688、不自动外发消息。
- 目录入库支持粘贴文本和 CSV/TXT。PDF、PPT、Excel 可在 Catalog Pro 或完整 Next.js 应用中处理。
- 广告图是页面草稿，可打印或另存，不会上传到任何平台。
- 类目数据来自 `data/etsy/seller-categories.v1.json`（官方卖家完整类目静态快照）。
