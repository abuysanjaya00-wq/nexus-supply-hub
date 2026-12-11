/**
 * P1 acceptance: Etsy categories + 1688 brief page
 */
import pkg from "/tmp/node_modules/playwright-core/index.js";
const { chromium } = pkg;
import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const catalog = require("../data/etsy/seller-categories.v1.json");

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts/hub-etsy-1688-qa";
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function record(id, item, status, detail) {
  results.push({ id, item, status, detail });
  console.log(`${status} ${id} ${item} — ${detail}`);
}

async function main() {
  const meta = catalog.meta;
  const tops = catalog.nodes.filter((n) => n.level === 1).map((n) => n.name_en);
  const expected15 = [
    "Accessories",
    "Art & Collectibles",
    "Bags & Purses",
    "Bath & Beauty",
    "Books, Movies & Music",
    "Clothing",
    "Craft Supplies & Tools",
    "Electronics & Accessories",
    "Home & Living",
    "Jewelry",
    "Paper & Party Supplies",
    "Pet Supplies",
    "Shoes",
    "Toys & Games",
    "Weddings",
  ];
  const missing = expected15.filter((x) => !tops.includes(x));
  record(
    "T01",
    "15 个一级类目存在",
    missing.length === 0 ? "PASS" : "FAIL",
    missing.length === 0
      ? tops.join(" | ")
      : `missing=${missing.join(",")}`,
  );
  record(
    "T02",
    "节点数量与层级统计",
    meta.node_count === catalog.nodes.length && meta.node_count > 1000
      ? "PASS"
      : "FAIL",
    `nodes=${meta.node_count} maxL=${meta.max_level} dist=${JSON.stringify(meta.level_distribution)} source=${meta.verification_status}`,
  );

  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium-browser",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
    headless: true,
  });
  const page = await browser.newPage();
  page.on("dialog", async (d) => d.dismiss().catch(() => {}));

  await page.goto(`${BASE}/hub/market/etsy-1688`, { waitUntil: "networkidle" });
  await page.waitForSelector(".etsy-1688", { timeout: 20000 });

  // EN search
  await page.fill(".etsy-search-bar input", "Jewelry");
  await page.waitForTimeout(300);
  const enHits = await page.locator(".etsy-hit").count();
  record("T03", "英文搜索", enHits > 0 ? "PASS" : "FAIL", `hits=${enHits}`);

  // ZH search
  await page.fill(".etsy-search-bar input", "首饰");
  await page.waitForTimeout(300);
  const zhHits = await page.locator(".etsy-hit").count();
  record("T04", "中文搜索", zhHits > 0 ? "PASS" : "FAIL", `hits=${zhHits}`);

  // path search
  await page.fill(".etsy-search-bar input", "Home & Living");
  await page.waitForTimeout(300);
  const pathHits = await page.locator(".etsy-hit").count();
  record(
    "T05",
    "完整路径/一级路径搜索",
    pathHits > 0 ? "PASS" : "FAIL",
    `hits=${pathHits}`,
  );

  await page.fill(".etsy-search-bar input", "");
  await page.waitForTimeout(200);

  // expand first top-level Accessories
  const firstToggle = page.locator(".etsy-tree-list.root > li .etsy-tree-toggle").first();
  await firstToggle.click();
  await page.waitForTimeout(200);
  const childRows = await page.locator(".etsy-tree-list.root > li > ul .etsy-tree-row").count();
  record("T06", "一级类目展开", childRows > 0 ? "PASS" : "FAIL", `childRows=${childRows}`);

  // deeper expand first child with toggle
  const deepToggle = page
    .locator(".etsy-tree-list.root > li > ul .etsy-tree-toggle:not(.spacer)")
    .first();
  if ((await deepToggle.count()) > 0) {
    await deepToggle.click();
    await page.waitForTimeout(200);
  }
  const deepRows = await page
    .locator(".etsy-tree-list.root > li > ul ul .etsy-tree-row")
    .count();
  record("T07", "多级类目展开", deepRows > 0 ? "PASS" : "FAIL", `deepRows=${deepRows}`);

  // select via search a leaf jewelry
  await page.fill(".etsy-search-bar input", "Charm Necklaces");
  await page.waitForTimeout(400);
  const charm = page.locator(".etsy-hit").filter({ hasText: "Charm Necklaces" }).first();
  if ((await charm.count()) === 0) {
    // fallback any necklace hit
    await page.locator(".etsy-hit").first().click();
  } else {
    await charm.click();
  }
  await page.waitForTimeout(400);
  const pathText = await page.locator(".etsy-selected-body").innerText();
  record(
    "T08",
    "末级/具体类目选择与路径",
    /路径：/.test(pathText) && pathText.length > 20 ? "PASS" : "FAIL",
    pathText.slice(0, 180).replace(/\n/g, " | "),
  );

  const brief1 = await page.locator(".etsy-brief-pre").innerText();
  const kw1 = (brief1.match(/【1688搜索关键词】[\s\S]*?【产品筛选要求】/) || [""])[0];

  // different category Wall Decor (Home & Living)
  await page.fill(".etsy-search-bar input", "Wall Decor");
  await page.waitForTimeout(400);
  await page
    .locator(".etsy-hit")
    .filter({ hasText: "Home & Living > Home Decor > Wall Decor" })
    .first()
    .click({ timeout: 10000 });
  await page.waitForTimeout(400);
  const brief2 = await page.locator(".etsy-brief-pre").innerText();
  const kw2 = (brief2.match(/【1688搜索关键词】[\s\S]*?【产品筛选要求】/) || [""])[0];
  const craft1 = (brief1.match(/工艺方向：([^\n]+)/) || ["", ""])[1];
  const craft2 = (brief2.match(/工艺方向：([^\n]+)/) || ["", ""])[1];
  record(
    "T09",
    "不同类目采购关键词变化",
    kw1 && kw2 && kw1 !== kw2 ? "PASS" : "FAIL",
    `kw1=${kw1.slice(0, 80)} || kw2=${kw2.slice(0, 80)}`,
  );
  record(
    "T10",
    "不同类目工艺方向变化",
    craft1 && craft2 && craft1 !== craft2 ? "PASS" : "FAIL",
    `c1=${craft1} || c2=${craft2}`,
  );

  // digital non-physical
  await page.fill(".etsy-search-bar input", "Digital Prints");
  await page.waitForTimeout(400);
  await page.locator(".etsy-hit").first().click({ timeout: 10000 });
  await page.waitForTimeout(400);
  const dig = await page.locator(".etsy-brief-pre").innerText();
  record(
    "T11",
    "非实物类目提示",
    /非实物|不生成普通1688/.test(dig) ? "PASS" : "FAIL",
    dig.slice(0, 160).replace(/\n/g, " | "),
  );

  // kids categories are allowed — brief should generate, not block
  await page.fill(".etsy-search-bar input", "Boys' Clothing");
  await page.waitForTimeout(400);
  await page.locator(".etsy-hit").first().click({ timeout: 10000 });
  await page.waitForTimeout(400);
  const boys = await page.locator(".etsy-brief-pre").innerText();
  const boysSel = await page.locator(".etsy-selected-body").innerText();
  record(
    "T12a",
    "儿童类目可生成指令",
    /搜：/.test(boys) && !/暂不开发|不进入采购开发/.test(boys + boysSel)
      ? "PASS"
      : "FAIL",
    (boysSel + " | " + boys).slice(0, 200).replace(/\n/g, " | "),
  );

  // food-contact remains restricted
  await page.fill(".etsy-search-bar input", "Lunch Bags");
  await page.waitForTimeout(400);
  await page.locator(".etsy-hit").first().click({ timeout: 10000 });
  await page.waitForTimeout(400);
  const food = await page.locator(".etsy-brief-pre").innerText();
  const foodSel = await page.locator(".etsy-selected-body").innerText();
  record(
    "T12b",
    "食品接触类目仍受限",
    /食品接触|暂不开发|不进入采购开发/.test(food + foodSel)
      ? "PASS"
      : "FAIL",
    (foodSel + " | " + food).slice(0, 200).replace(/\n/g, " | "),
  );

  // copy button
  await page.fill(".etsy-search-bar input", "Weddings");
  await page.waitForTimeout(300);
  await page
    .locator(".etsy-hit")
    .filter({ hasText: /^Weddings$/ })
    .first()
    .click({ timeout: 10000 })
    .catch(async () => {
      await page.locator(".etsy-hit").first().click({ timeout: 10000 });
    });
  await page.waitForTimeout(300);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.locator("button", { hasText: "复制指令" }).click();
  await page.waitForTimeout(400);
  const toast = await page.locator(".hub-toast").innerText().catch(() => "");
  let clip = "";
  try {
    clip = await page.evaluate(() => navigator.clipboard.readText());
  } catch {
    clip = "";
  }
  record(
    "T13",
    "复制按钮可用",
    /已复制/.test(toast) || clip.includes("【Etsy类目】") ? "PASS" : "FAIL",
    `toast=${toast} clipLen=${clip.length}`,
  );

  // refresh
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".etsy-1688", { timeout: 20000 });
  const metaLine = await page.locator(".hub-meta").first().innerText();
  record(
    "T14",
    "刷新后功能正常",
    /节点/.test(metaLine) && (await page.locator(".etsy-tree-list.root > li").count()) === 15
      ? "PASS"
      : "FAIL",
    metaLine,
  );

  // original market page
  await page.goto(`${BASE}/hub/market`, { waitUntil: "networkidle" });
  const marketOk = await page.locator("text=市场与类目研究").count();
  record("T15", "原 /hub/market 正常", marketOk > 0 ? "PASS" : "FAIL", `count=${marketOk}`);

  // data files unchanged product store presence
  const hubData = path.join(process.cwd(), ".data/chinasupply-hub.json");
  const exists = fs.existsSync(hubData);
  let productCount = 0;
  if (exists) {
    const hub = JSON.parse(fs.readFileSync(hubData, "utf8"));
    productCount = (hub.products || []).length;
  }
  record(
    "T16",
    "原产品等业务数据文件仍在",
    exists && productCount >= 0 ? "PASS" : "FAIL",
    `exists=${exists} products=${productCount}`,
  );

  // auth not reintroduced
  const authApi = await page.request.get(`${BASE}/api/hub/auth/me`);
  record(
    "T17",
    "登录/权限未恢复服务端会话",
    authApi.status() === 404 ? "PASS" : "FAIL",
    `status=${authApi.status()}`,
  );

  await page.screenshot({ path: path.join(OUT, "etsy-1688.png"), fullPage: true });
  await browser.close();

  const summary = {
    pass: results.filter((r) => r.status === "PASS").length,
    fail: results.filter((r) => r.status === "FAIL").length,
    blocked: results.filter((r) => r.status === "BLOCKED").length,
    results,
    meta: {
      node_count: meta.node_count,
      top_level_count: meta.top_level_count,
      max_level: meta.max_level,
      verification_status: meta.verification_status,
      source_url: meta.source_url,
    },
  };
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  if (summary.fail > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
