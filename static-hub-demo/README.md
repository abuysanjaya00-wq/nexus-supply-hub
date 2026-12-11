# ChinaSupply Hub · 静态试用版

纯 HTML / CSS / JS，无需 Node、无需 Vercel。数据保存在当前浏览器的 `localStorage`。

## 本地打开

```bash
cd static-hub-demo
python3 -m http.server 8765 --bind 127.0.0.1
```

浏览器访问 http://127.0.0.1:8765/

也可以直接打开 `index.html`。推荐用本地 HTTP，避免部分浏览器限制本地文件。

## 试用步骤

1. 打开首页，点「进入平台」，或直接打开 `catalog-pro.html`。
2. 左侧点「载入 TEST 数据」。
3. 按工作台主流程走：选品产品列表 / Catalog Pro → 目录入库 → 合作目录 → Facebook 广告图 → 合作问卷 → WhatsApp 客户。
4. Catalog Pro 可粘贴 Excel、导入 xlsx、翻译标题、核算报价、导出画册与存档。
5. 「Etsy 多店铺规划」里，同一产品第二次分配给另一家店会被拒绝。
6. 「产品图片素材中心」里，未授权素材不能标成可提供给合作卖家。

## 范围

- 不登录、不连接 Etsy、不自动打开 1688、不自动外发消息。
- 目录入库在静态版里支持粘贴文本和 CSV/TXT。PDF、PPT、Excel 请在 Next.js 应用里处理。
- 广告图是页面草稿，可打印或另存，不会上传到任何平台。
- 品牌视觉生成服务未连接，只能人工登记说明。
