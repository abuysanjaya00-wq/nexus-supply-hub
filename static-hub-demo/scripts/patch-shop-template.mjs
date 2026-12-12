import fs from "fs";

const path = new URL("../catalog-pro-app.js", import.meta.url);
let s = fs.readFileSync(path, "utf8");

const reps = [
  [
    '<button class=\\"ghost mobile-drawer-btn\\" onclick=\\"toggleDrawer()\\">☰ 类目</button>\\n    <button class=\\"excel\\"',
    '<button class=\\"ghost mobile-drawer-btn\\" onclick=\\"toggleDrawer()\\">☰ 菜单</button>\\n    <button class=\\"ghost\\" onclick=\\"setCatalogViewMode(\'category\')\\">📁 类目</button>\\n    <button class=\\"shops\\" onclick=\\"planEtsyShops()\\">🏪 店铺规划</button>\\n    <button class=\\"excel\\"',
  ],
  [
    '<button class=\\"export-html\\" onclick=\\"saveAsHTML()\\">💾 导出画册</button>\\n    <button class=\\"export-json\\" onclick=\\"exportJSON()\\">📦 导出存档</button>',
    '<button class=\\"export-html\\" onclick=\\"saveAsHTML()\\">💾 导出画册</button>\\n    <button class=\\"export-shops\\" onclick=\\"exportShopCatalog()\\">🏪 导出店铺PDF</button>\\n    <button class=\\"export-json\\" onclick=\\"exportJSON()\\">📦 导出存档</button>',
  ],
  [
    '<div class=\\"sidebar-header\\">\\n      <span>📁 产品类目</span>\\n      <div class=\\"sidebar-head-right\\">\\n        <span class=\\"total-count\\" id=\\"totalCount\\">0 款</span>\\n        <button id=\\"catEditBtn\\" class=\\"cat-edit-toggle\\" onclick=\\"toggleCatEdit()\\">✏️ 编辑</button>\\n      </div>\\n    </div>\\n    <div class=\\"search-box\\"><input type=\\"text\\" id=\\"searchInput\\" placeholder=\\"🔍 搜索标题/类目…\\" oninput=\\"renderPages()\\"></div>\\n    <div class=\\"category-list\\" id=\\"categoryList\\"></div>\\n  </div>',
    '<div class=\\"sidebar-header\\">\\n      <span id=\\"sidebarModeLabel\\">📁 产品类目</span>\\n      <div class=\\"sidebar-head-right\\">\\n        <span class=\\"total-count\\" id=\\"totalCount\\">0 款</span>\\n        <button id=\\"catEditBtn\\" class=\\"cat-edit-toggle\\" onclick=\\"toggleCatEdit()\\">✏️ 编辑</button>\\n      </div>\\n    </div>\\n    <div class=\\"search-box\\"><input type=\\"text\\" id=\\"searchInput\\" placeholder=\\"🔍 搜索标题/类目/工艺…\\" oninput=\\"renderPages()\\"></div>\\n    <div class=\\"category-list\\" id=\\"categoryList\\"></div>\\n    <div class=\\"shop-plan-list\\" id=\\"shopPlanList\\" style=\\"display:none\\"></div>\\n  </div>',
  ],
];

for (const [a, b] of reps) {
  if (!s.includes(a)) {
    console.error("MISSING fragment:", a.slice(0, 120));
    process.exit(1);
  }
  s = s.replace(a, b);
}

fs.writeFileSync(path, s);
console.log("TEMPLATE patched OK");
