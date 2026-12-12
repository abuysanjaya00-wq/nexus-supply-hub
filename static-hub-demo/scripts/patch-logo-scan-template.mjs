import fs from "fs";

const path = new URL("../catalog-pro-app.js", import.meta.url);
let s = fs.readFileSync(path, "utf8");

const a =
  '<button class=\\"shops\\" onclick=\\"planEtsyShops()\\">🏪 店铺规划</button>\\n    <button class=\\"excel\\"';
const b =
  '<button class=\\"shops\\" onclick=\\"planEtsyShops()\\">🏪 店铺规划</button>\\n    <button class=\\"ghost\\" onclick=\\"scanLogoWatermarks()\\">🔍 扫水印/Logo</button>\\n    <button class=\\"excel\\"';

if (!s.includes(a)) {
  console.error("missing shops button fragment");
  process.exit(1);
}
if (s.includes("scanLogoWatermarks()")) {
  console.log("already patched");
  process.exit(0);
}
s = s.replace(a, b);

// Inject results panel before detail modal
const modal =
  "<!-- ================= 详情弹窗 ================= -->";
const panel =
  "<!-- ================= 水印/Logo 扫描结果 ================= -->\\n" +
  '<div class=\\"logo-scan-panel\\" id=\\"logoScanPanel\\" hidden>\\n' +
  '  <div class=\\"logo-scan-head\\">\\n' +
  '    <strong id=\\"logoScanTitle\\">水印 / Logo 扫描</strong>\\n' +
  '    <button type=\\"button\\" class=\\"ghost\\" onclick=\\"closeLogoScanPanel()\\">关闭</button>\\n' +
  "  </div>\\n" +
  '  <p class=\\"logo-scan-summary\\" id=\\"logoScanSummary\\"></p>\\n' +
  '  <div class=\\"logo-scan-actions\\">\\n' +
  '    <button type=\\"button\\" class=\\"danger\\" onclick=\\"deleteLogoFlaggedItems()\\">删除疑似含水印/Logo 的款</button>\\n' +
  '    <button type=\\"button\\" onclick=\\"cropLogoFlaggedCorners()\\">轻量去水印（裁四角）</button>\\n' +
  '    <button type=\\"button\\" class=\\"ghost\\" onclick=\\"clearLogoFlags()\\">清除标记</button>\\n' +
  "  </div>\\n" +
  '  <div class=\\"logo-scan-list\\" id=\\"logoScanList\\"></div>\\n' +
  '  <p class=\\"logo-scan-note\\">说明：优先扫描 Excel 内嵌图 / data URL。外链图若跨域无法读像素会标为「无法检测」。完整 AI 去水印需云端模型，当前提供删除与四角裁切。</p>\\n' +
  "</div>\\n\\n" +
  modal;

if (!s.includes(modal)) {
  console.error("missing modal marker");
  process.exit(1);
}
s = s.replace(modal, panel);

fs.writeFileSync(path, s);
console.log("logo scan template patched");
