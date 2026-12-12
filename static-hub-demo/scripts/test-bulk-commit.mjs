#!/usr/bin/env node
/**
 * Smoke-test bulk commit: paste N rows → confirm write → assert IndexedDB + UI count.
 * Usage: node scripts/test-bulk-commit.mjs [count=5914] [base=http://127.0.0.1:8765]
 */
import { chromium } from "playwright";

const COUNT = Number(process.argv[2] || 5914);
const BASE = process.argv[3] || "http://127.0.0.1:8765";
const KEY = "csh-static-hub-v1";
const IDB_NAME = "csh-hub-idb-v1";

function buildTsv(n) {
  const lines = ["名称\t价格\t类目\t店铺\t工艺\t商品链接"];
  for (let i = 1; i <= n; i += 1) {
    lines.push(
      `批量测试商品 ${i}\t${(10 + (i % 50)).toFixed(2)}\t女装/连衣裙\t测试店铺\t刺绣\thttps://detail.1688.com/offer/bulk${i}.html`,
    );
  }
  return lines.join("\n");
}

async function clearHubStorage(page) {
  await page.evaluate(
    async ({ key, idbName }) => {
      localStorage.removeItem(key);
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase(idbName);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    },
    { key: KEY, idbName: IDB_NAME },
  );
}

async function readSupplyLen(page) {
  return page.evaluate(
    async ({ key, idbName }) => {
      const raw = localStorage.getItem(key);
      let meta = {};
      let parseOk = false;
      try {
        meta = JSON.parse(raw || "{}");
        parseOk = true;
      } catch {
        parseOk = false;
      }
      let idbLen = 0;
      try {
        idbLen = await new Promise((resolve, reject) => {
          const open = indexedDB.open(idbName, 1);
          open.onupgradeneeded = () => {
            const db = open.result;
            if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
          };
          open.onsuccess = () => {
            const db = open.result;
            try {
              const tx = db.transaction("kv", "readonly");
              const req = tx.objectStore("kv").get("supply");
              req.onsuccess = () => {
                const v = req.result;
                resolve(Array.isArray(v) ? v.length : 0);
                db.close();
              };
              req.onerror = () => {
                db.close();
                reject(req.error);
              };
            } catch (err) {
              db.close();
              reject(err);
            }
          };
          open.onerror = () => reject(open.error);
        });
      } catch {
        idbLen = 0;
      }
      const lsLen = Array.isArray(meta.supply) ? meta.supply.length : 0;
      const heading = Array.from(document.querySelectorAll("h3")).find((h) =>
        /产品总库/.test(h.textContent || ""),
      );
      const toast = document.getElementById("toast");
      const rows = document.querySelectorAll(".table-wrap tbody tr").length;
      const pager = document.querySelector(".supply-pager")?.textContent || "";
      return {
        supplyLen: Math.max(idbLen, lsLen),
        idbLen,
        lsLen,
        supplyStorage: meta.supplyStorage || "",
        supplyCount: meta.supplyCount || 0,
        parseOk,
        heading: heading?.textContent || "",
        toast: toast && !toast.hidden ? toast.textContent : "",
        visibleRows: rows,
        pager,
        rawBytes: raw ? raw.length : 0,
      };
    },
    { key: KEY, idbName: IDB_NAME },
  );
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(240000);

  const logs = [];
  page.on("console", (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on("pageerror", (err) => logs.push(`[pageerror] ${err.message}`));

  await page.goto(`${BASE}/index.html#/hub/product-list`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#root", { timeout: 15000 });
  await clearHubStorage(page);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-act="import-open"]', { timeout: 20000 });

  await page.click('[data-act="import-open"]');
  await page.waitForSelector("#list-paste");

  const tsv = buildTsv(COUNT);
  await page.fill("#list-paste", tsv);
  await page.click('[data-act="import-parse-paste"]');
  await page.waitForSelector('[data-act="import-step"][data-step="3"]', { timeout: 180000 });

  await page.click('[data-act="import-step"][data-step="3"]');
  await page.waitForSelector('[data-act="import-build-preview"]');
  await page.click('[data-act="import-build-preview"]');
  await page.waitForSelector('[data-act="import-step"][data-step="5"]:not([disabled])', {
    timeout: 240000,
  });
  await page.click('[data-act="import-step"][data-step="5"]');
  await page.waitForSelector('[data-act="import-commit"]:not([disabled])');

  const t0 = Date.now();
  await page.click('[data-act="import-commit"]');

  await page.waitForFunction(
    (expected) => {
      const toast = document.getElementById("toast");
      const toastOk = toast && !toast.hidden && /已入库/.test(toast.textContent || "");
      const heading = Array.from(document.querySelectorAll("h3")).find((h) =>
        /产品总库/.test(h.textContent || ""),
      );
      const m = heading && (heading.textContent || "").match(/产品总库\s*·\s*(\d+)\s*\/\s*(\d+)/);
      const countOk = m && Number(m[2]) >= expected;
      return toastOk || countOk;
    },
    COUNT,
    { timeout: 240000 },
  );
  const elapsed = Date.now() - t0;

  // Allow IndexedDB transaction to settle, then re-check after soft reload hydrate.
  await page.waitForTimeout(300);
  let result = await readSupplyLen(page);
  if (result.supplyLen < COUNT) {
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("h3", { timeout: 20000 });
    await page.waitForTimeout(400);
    result = await readSupplyLen(page);
  }

  await browser.close();

  const ok =
    result.parseOk &&
    result.supplyLen >= COUNT &&
    result.idbLen >= COUNT &&
    result.rawBytes < 1_500_000 &&
    /产品总库/.test(result.heading) &&
    result.visibleRows > 0 &&
    result.visibleRows <= 120;

  console.log(
    JSON.stringify(
      {
        ok,
        count: COUNT,
        elapsedMs: elapsed,
        ...result,
        logTail: logs.slice(-12),
      },
      null,
      2,
    ),
  );
  if (!ok) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
