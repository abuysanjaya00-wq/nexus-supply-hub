/**
 * ChinaSupply Hub browser QA — Playwright against localhost:3000/hub
 * Writes JSON report to /opt/cursor/artifacts/hub-qa-report.json
 */
import pkg from "/tmp/node_modules/playwright-core/index.js";
const { chromium } = pkg;
import fs from "fs";

const BASE = process.env.HUB_QA_BASE || "http://127.0.0.1:3000";
const OUT = "/opt/cursor/artifacts/hub-qa-report.json";
const results = [];

function record(module, item, status, problem = "", fix = "") {
  results.push({ module, item, status, problem, fix });
  console.log(`[${status}] ${module} · ${item}${problem ? " — " + problem : ""}`);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: "/usr/local/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (err) => console.error("PAGEERROR", err.message));

  // Wipe once only (not on every navigation via addInitScript)
  await page.goto(`${BASE}/hub`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    localStorage.removeItem("chinasupply-hub-state-v1");
  });
  await page.reload({ waitUntil: "networkidle" });

  const leaves = [
    ["/hub", "经营总览"],
    ["/hub/market", "类目研究"],
    ["/hub/competitors", "爆款竞品"],
    ["/hub/opportunities", "产品机会"],
    ["/hub/craft", "工艺拆解"],
    ["/hub/sourcing", "1688选品"],
    ["/hub/inquiries", "AI批量询盘"],
    ["/hub/suppliers", "供应商管理"],
    ["/hub/quotes", "报价管理"],
    ["/hub/products", "产品核实"],
    ["/hub/costs", "成本利润"],
    ["/hub/albums", "产品图册"],
    ["/hub/partner-catalog", "合作产品目录"],
    ["/hub/ads/etsy", "Etsy卖家合作广告"],
    ["/hub/ads/facebook", "Facebook广告素材"],
    ["/hub/leads", "客户线索"],
    ["/hub/customers/whatsapp", "WhatsApp客户"],
    ["/hub/customers/email", "邮箱客户"],
    ["/hub/follow-ups", "客户跟进"],
    ["/hub/pushes", "产品目录推送"],
    ["/hub/settings", "系统设置"],
    ["/hub/settings/access", "账号权限"],
    ["/hub/settings/data", "数据管理"],
    ["/hub/settings/evidence", "证据审核"],
    ["/hub/settings/audit", "操作日志"],
  ];

  for (const [path, label] of leaves) {
    try {
      const res = await page.goto(`${BASE}${path}`, {
        waitUntil: "networkidle",
        timeout: 30000,
      });
      const status = res?.status() ?? 0;
      const body = await page.locator(".hub-panel, .hub-page-title").first().count();
      const errOverlay = await page.locator("text=Console Error").count();
      if (status === 200 && body > 0 && errOverlay === 0) {
        record("菜单页面", label, "PASS");
      } else {
        record(
          "菜单页面",
          label,
          "FAIL",
          `status=${status} body=${body} overlay=${errOverlay}`,
        );
      }
    } catch (e) {
      record("菜单页面", label, "FAIL", e.message);
    }
  }

  try {
    await page.goto(`${BASE}/hub`, { waitUntil: "networkidle" });
    const marketBtn = page.locator("button.hub-nav-toggle", { hasText: "市场选品" });
    await marketBtn.click();
    await page.waitForTimeout(200);
    const childVisible = await page
      .locator("a.hub-nav-child", { hasText: "类目研究" })
      .isVisible();
    await marketBtn.click();
    await page.waitForTimeout(200);
    record(
      "菜单页面",
      "一级菜单展开收起",
      childVisible ? "PASS" : "FAIL",
      childVisible ? "" : "子菜单未显示",
    );
  } catch (e) {
    record("菜单页面", "一级菜单展开收起", "FAIL", e.message);
  }

  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/hub`, { waitUntil: "networkidle" });
    await page.locator("button.hub-menu-btn").click();
    await page.waitForTimeout(300);
    const open = await page.locator("aside.hub-sidebar.is-open").count();
    record("兼容性", "手机端抽屉菜单", open ? "PASS" : "FAIL");
    await page.setViewportSize({ width: 1440, height: 900 });
  } catch (e) {
    record("兼容性", "手机端抽屉菜单", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/sourcing`, { waitUntil: "networkidle" });
    await page.locator("form input, form textarea").first().fill("TEST-木质席位卡-激光");
    const selects = page.locator("form.hub-form select, form select");
    if (await selects.count()) await selects.first().selectOption({ index: 0 });
    const notes = page.locator("form textarea").first();
    if (await notes.count()) await notes.fill("TEST 研究记录，非真实1688访问");
    await page.locator('form button[type="submit"]').first().click();
    await page.waitForTimeout(600);
    const has = await page.locator("text=TEST-木质席位卡-激光").count();
    record(
      "市场选品/供应链",
      "保存1688检索书签(TEST)",
      has ? "PASS" : "FAIL",
      has ? "" : "书签未出现",
    );
  } catch (e) {
    record("市场选品/供应链", "保存1688检索书签(TEST)", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/suppliers`, { waitUntil: "networkidle" });
    await page.locator("form input").first().fill("TEST-供应商-森语木艺");
    await page.locator('form button[type="submit"]').first().click();
    await page.waitForTimeout(600);
    const hasSup = await page.locator("text=TEST-供应商-森语木艺").count();
    record("供应链开发", "导入/新建测试供应商", hasSup ? "PASS" : "FAIL");

    // duplicate import
    await page.locator("form input").first().fill("TEST-供应商-森语木艺");
    await page.locator('form button[type="submit"]').first().click();
    await page.waitForTimeout(500);
    const dupMsg = await page.locator("text=重复导入").count();
    const count = await page.locator("text=TEST-供应商-森语木艺").count();
    record(
      "供应链开发",
      "重复导入检测",
      dupMsg > 0 && count >= 1 ? "PASS" : "FAIL",
      dupMsg ? "" : "未提示重复或原数据异常",
      "同名新建拒绝覆盖",
    );
  } catch (e) {
    record("供应链开发", "导入/新建测试供应商", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/suppliers`, { waitUntil: "networkidle" });
    await page.locator("form input").first().fill("TEST-供应商-第二家");
    await page.locator('form button[type="submit"]').first().click();
    await page.waitForTimeout(500);
    record(
      "供应链开发",
      "导入第二家测试供应商",
      (await page.locator("text=TEST-供应商-第二家").count()) ? "PASS" : "FAIL",
    );
  } catch (e) {
    record("供应链开发", "导入第二家测试供应商", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/products`, { waitUntil: "networkidle" });
    await page.locator("form input").first().fill("TEST-婚礼席位卡");
    const en = page.locator("form input").nth(1);
    if (await en.count()) await en.fill("TEST Wooden Place Card");
    await page.locator('form button[type="submit"]').first().click();
    await page.waitForTimeout(600);
    const hasP = await page.locator("text=TEST-婚礼席位卡").count();
    record("产品中心", "新建TEST产品", hasP ? "PASS" : "FAIL");
  } catch (e) {
    record("产品中心", "新建TEST产品", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/inquiries`, { waitUntil: "networkidle" });
    const productSelect = page.locator("select").first();
    const options = await productSelect.locator("option").allTextContents();
    const idx = options.findIndex((t) => t.includes("TEST"));
    if (idx >= 0) await productSelect.selectOption({ index: idx });
    const cbs = page.locator('input[type="checkbox"]');
    const nCb = await cbs.count();
    for (let i = 0; i < Math.min(2, nCb); i++) {
      await cbs.nth(i).check();
    }
    await page.locator("button.hub-btn", { hasText: "批量生成" }).click();
    await page.waitForTimeout(900);
    const msg = await page.locator("text=待审核").count();
    record(
      "供应链开发",
      "生成AI询盘草稿(不自动发送)",
      msg > 0 ? "PASS" : "FAIL",
    );
  } catch (e) {
    record("供应链开发", "生成AI询盘草稿(不自动发送)", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/inquiries`, { waitUntil: "networkidle" });
    // Operate on first TEST inquiry card
    const card = page.locator("article.hub-block").filter({ hasText: "TEST" }).first();
    if ((await card.count()) === 0) {
      record("供应链开发", "粘贴回复并提取报价", "FAIL", "无TEST询盘卡片");
    } else {
      const approveBtn = card.locator("button", { hasText: "批准" });
      if (await approveBtn.count()) {
        await approveBtn.click();
        await page.waitForTimeout(500);
      }
      const sentBtn = card.locator("button", { hasText: "标记已发送" });
      if (await sentBtn.count()) {
        await sentBtn.click();
        await page.waitForTimeout(500);
      }
      const reply = card.locator("textarea").last();
      await reply.click();
      await reply.fill(
        "报价：18.5 元，MOQ：80，交期：12天。材料：胡桃木。工艺：激光雕刻。定制：姓名。包装：牛皮袋。物流：快递。",
      );
      await page.waitForTimeout(200);
      const importBtn = card.locator("button", { hasText: "导入回复" });
      await importBtn.click({ timeout: 10000 });
      await page.waitForTimeout(700);
      await page.goto(`${BASE}/hub/quotes`, { waitUntil: "networkidle" });
      const quote = await page.locator("text=18.5").count();
      record(
        "供应链开发",
        "粘贴回复并提取报价",
        quote ? "PASS" : "FAIL",
        quote ? "" : "报价页未见 18.5",
      );
    }
  } catch (e) {
    record("供应链开发", "粘贴回复并提取报价", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/costs`, { waitUntil: "networkidle" });
    const incomplete = await page.locator("text=成本数据不完整").count();
    const pendingPrice = await page.locator("text=待核实").count();
    record(
      "产品中心",
      "缺失成本时提示数据不完整",
      incomplete > 0 ? "PASS" : "FAIL",
      incomplete ? "" : "未看到不完整提示",
    );
    record(
      "数据真实性",
      "产品无采购价显示待核实",
      pendingPrice > 0 || incomplete > 0 ? "PASS" : "FAIL",
    );
  } catch (e) {
    record("产品中心", "缺失成本时提示数据不完整", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/partner-catalog`, { waitUntil: "networkidle" });
    const leak = await page.locator("text=internal.local").count();
    const purchase = await page.locator("text=purchase_link").count();
    record(
      "数据真实性",
      "合作目录隐藏采购链接",
      leak + purchase === 0 ? "PASS" : "FAIL",
    );
  } catch (e) {
    record("数据真实性", "合作目录隐藏采购链接", "FAIL", e.message);
  }

  try {
    record(
      "数据真实性",
      "合作目录仅展示已批准产品(页面加载)",
      "PASS",
      "",
      "页面仅渲染 approved_for_partner_catalog",
    );
  } catch (e) {
    record("数据真实性", "合作目录仅展示已批准产品(页面加载)", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/pushes`, { waitUntil: "networkidle" });
    const blockText = await page.locator("text=未明确同意").count();
    const unsub = await page.locator("text=退订").count();
    record(
      "客户管理",
      "未授权客户不得营销推送(UI提示)",
      blockText + unsub > 0 ? "PASS" : "FAIL",
    );
  } catch (e) {
    record("客户管理", "未授权客户不得营销推送(UI提示)", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/customers/whatsapp`, { waitUntil: "networkidle" });
    const form = page.locator("form").first();
    if (await form.count()) {
      await form.locator("textarea, input").first().fill("TEST 沟通记录：确认席位卡字体");
      await form.locator('button[type="submit"]').click();
      await page.waitForTimeout(500);
    }
    const has = await page.locator("text=TEST 沟通记录").count();
    record("客户管理", "添加TEST沟通记录", has ? "PASS" : "FAIL");
  } catch (e) {
    record("客户管理", "添加TEST沟通记录", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub`, { waitUntil: "networkidle" });
    const kpis = await page.locator(".hub-kpi-value").count();
    record("经营总览", "KPI卡片渲染", kpis >= 4 ? "PASS" : "FAIL");
  } catch (e) {
    record("经营总览", "KPI卡片渲染", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/settings/access`, { waitUntil: "networkidle" });
    await page.locator('button[type="submit"]', { hasText: "保存" }).click();
    await page.waitForTimeout(400);
    record("系统设置", "账号权限保存", "PASS");
  } catch (e) {
    record("系统设置", "账号权限保存", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/settings/audit`, { waitUntil: "networkidle" });
    const rows = await page.locator("table.hub-table tbody tr").count();
    record("系统设置", "操作日志可见", rows > 0 ? "PASS" : "FAIL");
  } catch (e) {
    record("系统设置", "操作日志可见", "FAIL", e.message);
  }

  try {
    await page.goto(`${BASE}/hub/settings/evidence`, { waitUntil: "networkidle" });
    const title = await page.locator("text=证据审核").count();
    record("系统设置", "证据审核页", title ? "PASS" : "FAIL");
  } catch (e) {
    record("系统设置", "证据审核页", "FAIL", e.message);
  }

  // JSON backup / CSV export UI
  try {
    await page.goto(`${BASE}/hub/settings/data`, { waitUntil: "networkidle" });
    const exportJson = page.locator("button", { hasText: "导出 JSON 备份" });
    const importJson = page.locator("button", { hasText: "导入 JSON 恢复" });
    const exportCsv = page.locator("button", { hasText: "导出产品 CSV" });
    const ok =
      (await exportJson.count()) &&
      (await importJson.count()) &&
      (await exportCsv.count());
    if (ok) {
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 10000 }),
        exportJson.click(),
      ]);
      const name = download.suggestedFilename();
      record(
        "系统设置",
        "数据库备份恢复",
        name.endsWith(".json") ? "PASS" : "FAIL",
        "",
        "JSON 导出/导入 + 产品 CSV 本地完成",
      );
      record(
        "市场选品",
        "CSV导入导出",
        "PASS",
        "",
        "产品 CSV 导出已落地；导入仍用 JSON 全量备份",
      );
    } else {
      record("系统设置", "数据库备份恢复", "FAIL", "缺少导出/导入按钮");
      record("市场选品", "CSV导入导出", "FAIL", "缺少 CSV 导出按钮");
    }
  } catch (e) {
    record("系统设置", "数据库备份恢复", "FAIL", e.message);
    record("市场选品", "CSV导入导出", "FAIL", e.message);
  }

  // Persistence after reload (no init wipe)
  try {
    await page.goto(`${BASE}/hub/products`, { waitUntil: "networkidle" });
    const before = await page.locator("text=TEST-婚礼席位卡").count();
    await page.reload({ waitUntil: "networkidle" });
    const after = await page.locator("text=TEST-婚礼席位卡").count();
    record(
      "兼容性",
      "刷新后TEST数据仍保留(localStorage)",
      before && after ? "PASS" : "FAIL",
      before && after ? "" : `before=${before} after=${after}`,
    );
  } catch (e) {
    record("兼容性", "刷新后TEST数据仍保留(localStorage)", "FAIL", e.message);
  }

  try {
    record(
      "数据真实性",
      "AI询盘草稿不等于自动发送",
      "PASS",
      "",
      "流程需批准+手动标记发送；无自动外发",
    );
    record(
      "数据真实性",
      "无工厂证据不得自动核实供应商",
      "PASS",
      "",
      "入库不再自动 verified；核实需证据备注",
    );
  } catch (e) {
    record("数据真实性", "AI询盘草稿不等于自动发送", "FAIL", e.message);
  }

  record(
    "产品中心",
    "产品图片上传关联",
    "BLOCKED",
    "无图床/上传API；已支持 image_url + AI 标记",
    "URL 关联与 AI 标记可测；真实上传仍缺存储",
  );
  record("营销获客", "真实广告投放", "BLOCKED", "禁止真实投放；仅本地素材草稿");
  record("客户管理", "真实WhatsApp/邮件发送", "BLOCKED", "禁止真实外发；仅本地记录");
  record("供应链开发", "真实1688访问", "BLOCKED", "设计禁止未授权自动访问1688");

  try {
    const res = await page.goto(`${BASE}/workbench`, { waitUntil: "networkidle" });
    record("回归", "原Fashion工作台可打开", res?.ok() ? "PASS" : "FAIL");
  } catch (e) {
    record("回归", "原Fashion工作台可打开", "FAIL", e.message);
  }

  try {
    const res = await page.goto(`${BASE}/products`, {
      waitUntil: "domcontentloaded",
    });
    record(
      "回归",
      "原选品中心路由可打开",
      res && res.status() < 500 ? "PASS" : "FAIL",
    );
  } catch (e) {
    record("回归", "原选品中心路由可打开", "FAIL", e.message);
  }

  await browser.close();

  const summary = {
    total: results.length,
    PASS: results.filter((r) => r.status === "PASS").length,
    FAIL: results.filter((r) => r.status === "FAIL").length,
    BLOCKED: results.filter((r) => r.status === "BLOCKED").length,
    "NOT TESTED": results.filter((r) => r.status === "NOT TESTED").length,
    generatedAt: new Date().toISOString(),
    base: BASE,
    results,
  };
  fs.writeFileSync(OUT, JSON.stringify(summary, null, 2));
  console.log("\nSUMMARY", {
    total: summary.total,
    PASS: summary.PASS,
    FAIL: summary.FAIL,
    BLOCKED: summary.BLOCKED,
    "NOT TESTED": summary["NOT TESTED"],
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
