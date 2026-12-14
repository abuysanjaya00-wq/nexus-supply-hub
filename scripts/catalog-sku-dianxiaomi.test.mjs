/**
 * SKU table → 店小秘 workbook checks.
 * Run: node scripts/catalog-sku-dianxiaomi.test.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import JSZip from "jszip";
import XLSX from "xlsx";

const require = createRequire(import.meta.url);
const sku = require("../static-hub-demo/catalog-sku.js");

const templatePath = "/home/ubuntu/.cursor/projects/agent-repos-nexus-supply-hub/uploads/dianxiaomi-sku-template_b495.xlsx";

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function decodeXml(s) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&#10;/g, "\n")
    .replace(/&amp;/g, "&");
}

async function templateHeaders() {
  const buf = readFileSync(templatePath);
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file("xl/sharedStrings.xml").async("string");
  const headers = [];
  const re = /<si>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = re.exec(xml)) && headers.length < 30) {
    const texts = [];
    const tRe = /<t[^>]*>([\s\S]*?)<\/t>/g;
    let t;
    while ((t = tRe.exec(m[1]))) texts.push(decodeXml(t[1]));
    headers.push(texts.join(""));
  }
  return { headers, names: Object.keys(zip.files) };
}

async function readExport(bytes) {
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files);
  const sheet = await zip.file("xl/worksheets/sheet1.xml").async("string");
  const styles = await zip.file("xl/styles.xml").async("string");
  const wb = XLSX.read(bytes, { type: "array" });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: "" });
  return { names, sheet, styles, wb, rows };
}

function item(partial) {
  return Object.assign({
    title: "Ceramic Cup",
    titleZh: "陶瓷杯",
    rawPrice: 12.5,
    weightKg: 0.35,
    dimsCm: [10, 8, 6],
    src: "https://img.example.com/cup.jpg",
    link1688: "https://detail.1688.com/offer/99887766.html",
    supplier: "广州锦程",
    categoryL1: "文创主题",
    categoryL2: "餐饮用具",
    customPrices: { dropship: 19.99 },
  }, partial);
}

async function main() {
  assert(sku.HEADERS.length === 30, "template has 30 headers");
  assert(sku.COLUMN_KEYS.length === 30, "30 column keys");
  const tpl = await templateHeaders();
  assert(tpl.headers.length === 30, "uploaded template has 30 shared strings");
  sku.HEADERS.forEach((header, i) => {
    assert(header === tpl.headers[i], `header ${i + 1} mismatch\nexpected ${JSON.stringify(tpl.headers[i])}\ngot      ${JSON.stringify(header)}`);
  });

  const range = sku.parsePriceCell("12.5-28.8");
  assert(range.offers.length === 0, "a price range is not split into fake variants");
  assert(range.range && range.range.min === 12.5 && range.range.max === 28.8, "range keeps both ends");

  const labeled = sku.parsePriceCell("红色:12.5;蓝色:28.8");
  assert(labeled.offers.length === 2, "labeled variants stay separate");
  assert(labeled.offers[0].priceRmb === 12.5 && labeled.offers[1].priceRmb === 28.8, "both variant prices kept");

  const slash = sku.parsePriceCell("红色 12.5 / 蓝色 28.8");
  assert(slash.offers.length === 2 && slash.offers[1].priceRmb === 28.8, "slash-separated variants kept");

  assert(sku.kgToGrams(0.35) === 350, "0.35 kg → 350 g");
  assert(sku.kgToGrams(0.1) === 100, "0.1 kg → 100 g");
  assert(sku.parseWeightToKg("300g") === 0.3, "300g → 0.3 kg");

  const legacy = sku.rowsFromCatalogItems([item({})]);
  assert(legacy.rows.length === 1, "legacy single price is one row");
  assert(legacy.rows[0].purchasePriceRmb === 12.5, "purchase price is the RMB raw price");
  assert(legacy.rows[0].purchasePriceRmb !== 19.99, "USD dropship is not the purchase price");
  assert(legacy.rows[0].netWeightG === 350, "grams converted");
  assert(legacy.rows[0].sku === "99887766", "single row can use the 1688 offer id");
  assert(legacy.report.noVariantDetail === 1, "legacy rows explain missing variant detail");
  assert(legacy.rows[0].lengthCm === 10 && legacy.rows[0].sourceUrl.indexOf("https://") === 0, "dims and source url");
  assert(!legacy.rows[0].categoryId, "店小秘 category id is not invented");

  const usdOnly = sku.rowsFromCatalogItems([item({
    rawPrice: 0,
    priceRaw: "",
    priceDetail: "",
    customPrices: { dropship: 19.99 },
  })]);
  assert(usdOnly.rows[0].purchasePriceRmb === "", "dropship-only rows leave purchase price blank");
  assert(usdOnly.report.ignoredDropshipUsd === 1, "dropship-only is reported");

  const ranged = sku.rowsFromCatalogItems([item({
    rawPrice: 12.5,
    priceRaw: "12.5-28.8",
    priceDetail: "range",
    priceRange: { min: 12.5, max: 28.8, text: "12.5-28.8" },
  })]);
  assert(ranged.rows.length === 1, "range without variant names stays one row");
  assert(ranged.rows[0].purchasePriceRmb === "", "range does not keep only the cheap price");
  assert(ranged.rows[0].remark.indexOf("12.5-28.8") !== -1, "range text is in the remark");

  const variants = sku.rowsFromCatalogItems([item({
    rawPrice: 12.5,
    priceDetail: "variants",
    skuOffers: [
      { spec: "红色", priceRmb: 12.5, priceRaw: "12.5" },
      { spec: "蓝色", priceRmb: 28.8, priceRaw: "28.8" },
    ],
  })]);
  assert(variants.rows.length === 2, "one row per variant");
  assert(variants.rows.map((r) => r.purchasePriceRmb).join(",") === "12.5,28.8", "each variant keeps its own RMB price");
  assert(variants.rows[0].sku !== variants.rows[1].sku, "variant SKUs differ");

  const merged = { title: "A", rawPrice: 12.5, priceRaw: "12.5", skuCode: "", specText: "红色" };
  const other = { title: "A", rawPrice: 28.8, priceRaw: "28.8", skuCode: "", specText: "蓝色" };
  sku.mergeSkuMeta(merged, other);
  assert(merged.priceDetail === "variants" && merged.skuOffers.length === 2, "dedupe keeps both variant prices");
  assert(merged.skuOffers[1].priceRmb === 28.8, "higher variant price survives merge");

  const missing = sku.validateForExport([{ sku: "", nameZh: "杯" }]);
  assert(!missing.ok, "empty SKU blocks export");
  let rejected = false;
  try {
    await sku.buildXlsx([{ sku: "  ", nameZh: "杯" }]);
  } catch (err) {
    rejected = true;
    assert(/SKU/.test(err.message), "export error names SKU");
  }
  assert(rejected, "buildXlsx refuses blank SKU");

  const partialCustoms = sku.validateForExport([{ sku: "A1", customsNameEn: "cup" }]);
  assert(!partialCustoms.ok && partialCustoms.errors.some((e) => e.code === "customs"), "customs quartet must be complete");

  const bytes = await sku.buildXlsx(variants.rows);
  const exported = await readExport(bytes);
  assert(exported.wb.SheetNames[0] === "工作表1", "sheet name matches the template");
  assert(!exported.names.some((name) => /drawing|vml|media/i.test(name)), "export has no instruction text box");
  assert(exported.styles.indexOf("FFFF0000") !== -1, "SKU header font is red");
  const headerRow = exported.rows[0];
  assert(headerRow.length === 30, "exported header width is 30");
  sku.HEADERS.forEach((header, i) => {
    assert(headerRow[i] === header, `exported header ${i + 1} drifted`);
  });
  assert(exported.rows[1][0] && exported.rows[2][0], "both variant SKUs are written");
  assert(Number(exported.rows[1][8]) === 12.5, "first purchase price cell");
  assert(Number(exported.rows[2][8]) === 28.8, "second purchase price cell is not collapsed");
  assert(Number(exported.rows[1][7]) === 350, "net weight is grams");
  assert(exported.sheet.indexOf("导入时请删除说明") === -1, "instruction sentence is absent");

  const card = readFileSync(new URL("../static-hub-demo/catalog-pro-app.js", import.meta.url), "utf8");
  const cardFn = card.slice(card.indexOf("function buildCatalogCardHtml"), card.indexOf("function buildPaginatedCatalogHtml"));
  assert(cardFn.indexOf("采购参考价") === -1 && cardFn.indexOf("来源URL") === -1, "partner catalog card does not gain internal SKU columns");
  assert(card.indexOf("etsy-catalog.js") === -1, "catalog pro does not rewrite the frozen etsy catalog module");
  console.log("catalog-sku-dianxiaomi: ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
