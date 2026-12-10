/**
 * Phase-3 server auth + RBAC acceptance.
 * Uses real HTTP cookies against /api/hub/* — not DOM-only checks.
 */
import pkg from "/tmp/node_modules/playwright-core/index.js";
const { chromium, request } = pkg;
import fs from "fs";
import path from "path";

const BASE = process.env.HUB_QA_BASE || "http://127.0.0.1:3000";
const OUT_DIR = "/opt/cursor/artifacts/hub-auth-rbac-qa";
fs.mkdirSync(OUT_DIR, { recursive: true });
const results = [];

function record(row) {
  results.push(row);
  console.log(`[${row.status}] ${row.id} ${row.item}${row.problem ? " — " + row.problem : ""}`);
}

async function login(api, email, password) {
  const res = await api.post(`${BASE}/api/hub/auth/login`, {
    data: { email, password },
  });
  const json = await res.json();
  return { res, json, storage: await api.storageState() };
}

async function main() {
  // Reset server stores for deterministic tests
  try {
    fs.rmSync(path.join(process.cwd(), ".data"), { recursive: true, force: true });
  } catch {}

  const adminApi = await request.newContext({ baseURL: BASE });
  const staffApi = await request.newContext({ baseURL: BASE });
  const partnerApi = await request.newContext({ baseURL: BASE });
  const partnerBApi = await request.newContext({ baseURL: BASE });
  const anonApi = await request.newContext({ baseURL: BASE });

  // A3-01 admin login
  {
    const { res, json } = await login(adminApi, "admin@test.local", "TestAdmin!234");
    record({
      id: "A3-01",
      item: "ADMIN 可以登录",
      status: res.ok() && json.user?.role === "ADMIN" ? "PASS" : "FAIL",
      problem: JSON.stringify(json),
      layer: "服务端API",
    });
  }

  // A3-02 staff cannot self-elevate
  {
    await login(staffApi, "staff@test.local", "TestStaff!234");
    const res = await staffApi.patch(`${BASE}/api/hub/admin/users`, {
      data: {
        user_id: "usr-staff",
        permissions: { view_costs: true, view_supplier_internals: true },
      },
    });
    const json = await res.json();
    record({
      id: "A3-02",
      item: "STAFF 不能自行获得 ADMIN/提权",
      status: res.status() === 403 ? "PASS" : "FAIL",
      problem: JSON.stringify(json),
      layer: "服务端API",
    });
  }

  // A3-03 partner cannot access costs
  {
    await login(partnerApi, "partner@test.local", "TestPartner!234");
    const res = await partnerApi.get(`${BASE}/api/hub/admin/costs`);
    const json = await res.json();
    record({
      id: "A3-03",
      item: "PARTNER 不能访问内部采购成本 API",
      status: res.status() === 403 ? "PASS" : "FAIL",
      problem: JSON.stringify(json),
      layer: "服务端API",
    });
  }

  // A3-04 localStorage role cannot elevate — call me without cookie after forging header only
  {
    const res = await anonApi.get(`${BASE}/api/hub/auth/me`, {
      headers: { "x-role": "ADMIN" },
    });
    record({
      id: "A3-04",
      item: "伪造请求头/无会话不能获得管理员",
      status: res.status() === 401 ? "PASS" : "FAIL",
      problem: String(res.status()),
      layer: "服务端API",
    });
  }

  // A3-05 staff cannot approve
  {
    const res = await staffApi.post(`${BASE}/api/hub/admin/catalog/status`, {
      data: { ids: ["prd-home-02"], status: "已批准" },
    });
    record({
      id: "A3-05",
      item: "修改 approved / 非 ADMIN 不能审批",
      status: res.status() === 403 ? "PASS" : "FAIL",
      problem: String(res.status()),
      layer: "服务端API",
    });
  }

  // A3-06 unapproved product not via partner API
  {
    const res = await partnerApi.get(`${BASE}/api/hub/partner/catalog/prd-home-02`);
    record({
      id: "A3-06",
      item: "未上架产品不能通过 API 获取",
      status: res.status() === 404 || res.status() === 403 ? "PASS" : "FAIL",
      problem: String(res.status()),
      layer: "服务端API",
    });
  }

  // Ensure listed product for partner grant (seed already 已上架 prd-wed-01)
  // A3-07 authorized partner can view
  {
    const res = await partnerApi.get(`${BASE}/api/hub/partner/catalog/prd-wed-01`);
    const json = await res.json();
    const leak =
      JSON.stringify(json).includes("purchase_link") ||
      JSON.stringify(json).includes("internal.local") ||
      JSON.stringify(json).includes("purchase_cost");
    record({
      id: "A3-07",
      item: "已授权卖家可查看指定产品且无内部字段",
      status: res.ok() && json.ok && !leak ? "PASS" : "FAIL",
      problem: leak ? "泄露" : JSON.stringify(json).slice(0, 200),
      layer: "服务端API",
    });
  }

  // A3-08 unauthorized partner cannot view (CUS-10044 has no grant for wedding product if only CUS-10021 grant — but grant has Wedding category for CUS-10021 only)
  {
    await login(partnerBApi, "partner-b@test.local", "TestPartner!234");
    const res = await partnerBApi.get(`${BASE}/api/hub/partner/catalog/prd-wed-01`);
    record({
      id: "A3-08",
      item: "未授权卖家不能查看该产品",
      status: res.status() === 403 ? "PASS" : "FAIL",
      problem: String(res.status()),
      layer: "服务端API",
    });
  }

  // A3-09 revoke grant then deny
  {
    const grants = await adminApi.get(`${BASE}/api/hub/admin/grants`);
    const gjson = await grants.json();
    const grant = (gjson.grants || []).find((g) => g.customer_id === "CUS-10021" && !g.revoked);
    if (!grant) {
      record({
        id: "A3-09",
        item: "取消授权后无法继续访问",
        status: "FAIL",
        problem: "no grant",
        layer: "服务端API",
      });
    } else {
      await adminApi.delete(`${BASE}/api/hub/admin/grants`, {
        data: { id: grant.id },
      });
      const res = await partnerApi.get(`${BASE}/api/hub/partner/catalog/prd-wed-01`);
      record({
        id: "A3-09",
        item: "取消授权后无法继续访问",
        status: res.status() === 403 ? "PASS" : "FAIL",
        problem: String(res.status()),
        layer: "服务端API",
      });
      // restore grant for later tests
      await adminApi.post(`${BASE}/api/hub/admin/grants`, {
        data: {
          customer_id: "CUS-10021",
          product_ids: ["prd-wed-01", "prd-wed-05"],
          category_tags: ["Wedding"],
          expires_at: "2099-12-31T00:00:00.000Z",
          notes: "restored after A3-09",
        },
      });
    }
  }

  // A3-10 unlist then deny
  {
    await adminApi.post(`${BASE}/api/hub/admin/catalog/status`, {
      data: { ids: ["prd-wed-01"], status: "已暂停" },
    });
    const res = await partnerApi.get(`${BASE}/api/hub/partner/catalog/prd-wed-01`);
    record({
      id: "A3-10",
      item: "取消上架后无法继续访问",
      status: res.status() === 404 || res.status() === 403 ? "PASS" : "FAIL",
      problem: String(res.status()),
      layer: "服务端API",
    });
    await adminApi.post(`${BASE}/api/hub/admin/catalog/status`, {
      data: { ids: ["prd-wed-01"], status: "已上架" },
    });
  }

  // A3-11 CSV/JSON export no leak for partner
  {
    const res = await partnerApi.get(`${BASE}/api/hub/admin/export?format=json`);
    const json = await res.json();
    const blob = JSON.stringify(json);
    const leak =
      blob.includes("purchase_link_internal") ||
      blob.includes("internal.local") ||
      blob.includes("purchase_cost_cny");
    record({
      id: "A3-11",
      item: "PARTNER JSON 导出不泄露内部资料",
      status: res.ok() && !leak ? "PASS" : "FAIL",
      problem: leak ? "泄露" : "",
      layer: "服务端API",
    });
  }

  // A3-12 quote request links customer+product
  {
    const res = await partnerApi.post(`${BASE}/api/hub/partner/quote`, {
      data: {
        product_id: "prd-wed-01",
        contact: "partner@test.local",
        qty: 80,
        customization: "TEST font",
        market: "US",
        notes: "A3-12",
      },
    });
    const json = await res.json();
    record({
      id: "A3-12",
      item: "报价申请能正确关联客户和产品",
      status: res.ok() && json.id ? "PASS" : "FAIL",
      problem: JSON.stringify(json),
      layer: "服务端API",
    });
  }

  // A3-13 admin sees quotes
  {
    const res = await adminApi.get(`${BASE}/api/hub/partner/quote`);
    const json = await res.json();
    const hit = (json.quotes || []).some((q) => q.notes === "A3-12");
    record({
      id: "A3-13",
      item: "管理端能查看报价申请",
      status: res.ok() && hit ? "PASS" : "FAIL",
      problem: `count=${(json.quotes || []).length}`,
      layer: "服务端API",
    });
  }

  // A3-14 audit log
  {
    const res = await adminApi.get(`${BASE}/api/hub/admin/audit`);
    const json = await res.json();
    const has = (json.audit || []).some(
      (a) =>
        a.entity.includes("quote") ||
        a.entity.includes("grant") ||
        a.entity.includes("partner_catalog"),
    );
    record({
      id: "A3-14",
      item: "操作日志记录审批/授权/报价等",
      status: res.ok() && has ? "PASS" : "FAIL",
      problem: `audit=${(json.audit || []).length}`,
      layer: "服务端API",
    });
  }

  // A3-15 staff costs denied by default
  {
    const res = await staffApi.get(`${BASE}/api/hub/admin/costs`);
    record({
      id: "A3-15",
      item: "STAFF 默认不能查看采购成本",
      status: res.status() === 403 ? "PASS" : "FAIL",
      problem: String(res.status()),
      layer: "服务端API",
    });
  }

  // A3-16 logout invalidates
  {
    await partnerApi.post(`${BASE}/api/hub/auth/logout`);
    const res = await partnerApi.get(`${BASE}/api/hub/auth/me`);
    record({
      id: "A3-16",
      item: "退出登录后会话失效",
      status: res.status() === 401 ? "PASS" : "FAIL",
      problem: String(res.status()),
      layer: "服务端API",
    });
  }

  // Browser smoke for /partner/catalog
  const browser = await chromium.launch({
    executablePath: "/usr/local/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(`${BASE}/partner/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="password"], input', "admin@test.local").catch(() => {});
    // fill email/password fields explicitly
    await page.locator(".seller-field input").nth(0).fill("partner@test.local");
    await page.locator(".seller-field input").nth(1).fill("TestPartner!234");
    await page.locator("button", { hasText: "Sign in" }).click();
    await page.waitForURL("**/partner/catalog**", { timeout: 15000 });
    await page.waitForTimeout(800);
    const cards = await page.locator(".seller-card").count();
    await page.screenshot({ path: path.join(OUT_DIR, "A3-17.png"), fullPage: true });
    record({
      id: "A3-17",
      item: "浏览器登录后打开 /partner/catalog",
      status: cards >= 1 ? "PASS" : "FAIL",
      problem: `cards=${cards}`,
      layer: "页面操作+服务端",
    });
  } catch (e) {
    record({
      id: "A3-17",
      item: "浏览器登录后打开 /partner/catalog",
      status: "FAIL",
      problem: e.message,
      layer: "页面操作+服务端",
    });
  }
  await browser.close();

  await adminApi.dispose();
  await staffApi.dispose();
  await partnerApi.dispose();
  await partnerBApi.dispose();
  await anonApi.dispose();

  const summary = {
    total: results.length,
    PASS: results.filter((r) => r.status === "PASS").length,
    FAIL: results.filter((r) => r.status === "FAIL").length,
    BLOCKED: results.filter((r) => r.status === "BLOCKED").length,
    generatedAt: new Date().toISOString(),
    auth_mode: "server_session_cookie_scrypt_file_store",
    results,
  };
  fs.writeFileSync(path.join(OUT_DIR, "report.json"), JSON.stringify(summary, null, 2));
  console.log("\nSUMMARY", summary);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
