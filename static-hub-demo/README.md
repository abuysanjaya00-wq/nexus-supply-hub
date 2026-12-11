# ChinaSupply Hub · 多店铺规划（静态试用版）

纯 HTML/CSS/JS，无需 Node / Vercel。数据保存在浏览器 `localStorage`。

## 本地打开

```bash
cd static-hub-demo
python3 -m http.server 8765 --bind 127.0.0.1
```

浏览器访问：http://127.0.0.1:8765/

或直接双击 `index.html`（部分浏览器对模块/字体有限制，推荐用本地 HTTP）。

## 试用步骤

1. 点「载入 TEST 数据」
2. 在「产品唯一分配」验证二次分配会被拒绝
3. 在「产品图片素材中心」查看未授权素材不能进卖家包

本试用版不连接 Etsy、不自动开店、不上传图片文件。
