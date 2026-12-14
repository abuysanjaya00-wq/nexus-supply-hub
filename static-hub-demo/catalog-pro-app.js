/* Catalog Pro — mountable inside JURESO */
(() => {
  let root = null;
  let booted = false;
  let inputsBound = false;
  let outsideClickBound = false;

  function $cpro(id) {
    if (!root) return null;
    return root.querySelector("#" + CSS.escape(id));
  }

  const TEMPLATE = "<div id=\"loadingOverlay\">\n  <div class=\"spinner\"></div>\n  <div id=\"loadingText\">正在处理，请稍候…</div>\n  <div id=\"loadingSubText\">正在解析数据并智能归类</div>\n</div>\n<div id=\"toastBox\"></div>\n\n<!-- ================= 工具栏 ================= -->\n<div class=\"toolbar\">\n  <div class=\"left\">\n    <span class=\"brand\">JURESO</span>\n    <button class=\"ghost mobile-drawer-btn\" onclick=\"toggleDrawer()\">☰ 菜单</button>\n    <button class=\"ghost\" onclick=\"setCatalogViewMode('category')\">📁 类目</button>\n    <button class=\"sku\" onclick=\"openSkuTable()\">📋 SKU表</button>\n    <button class=\"ghost\" onclick=\"openSupplierDirectory()\">🏪 供应商目录</button>\n    <button class=\"shops\" onclick=\"planSupplierShops()\">🏬 店铺规划</button>\n    <button class=\"ghost\" onclick=\"scanLogoWatermarks()\">🔍 扫中文/水印</button>\n    <button class=\"excel\" onclick=\"window.CatalogPro.click('excelInput')\">📂 导入表格</button>\n    <input type=\"file\" id=\"excelInput\" accept=\".xlsx,.xls\" multiple hidden>\n    <button class=\"translate\" onclick=\"manualTranslate()\">🌐 标题英文化</button>\n    <button class=\"ghost\" onclick=\"window.CatalogPro.click('jsonInput')\">📥 导入存档</button>\n    <input type=\"file\" id=\"jsonInput\" accept=\".json\" multiple hidden>\n  </div>\n  <div class=\"right\">\n    <details class=\"settings-details\" id=\"settingsDetails\">\n      <summary>⚙️ 参数设置</summary>\n      <div class=\"config-wrap\" id=\"configWrap\"></div>\n    </details>\n    <button class=\"export-html\" onclick=\"saveAsHTML()\">💾 导出画册</button>\n    <button class=\"export-shops\" onclick=\"exportShopCatalog()\">🏪 导出店铺PDF</button>\n    <button class=\"export-json\" onclick=\"exportJSON()\">📦 导出存档</button>\n    <button class=\"ghost\" onclick=\"undo()\" id=\"undoBtn\" disabled title=\"Ctrl+Z\">↶ 撤销</button>\n    <button class=\"ghost\" onclick=\"dedupeCatalogInPlace()\">🧹 去重</button>\n    <button class=\"danger\" onclick=\"hardReset()\">清空</button>\n    <button onclick=\"printCatalog()\">🖨️ 打印/PDF</button>\n  </div>\n</div>\n\n<div class=\"drawer-mask\" id=\"drawerMask\" onclick=\"toggleDrawer()\"></div>\n\n<div class=\"app-container\">\n  <div class=\"sidebar\" id=\"sidebar\">\n    <div class=\"sidebar-header\">\n      <span id=\"sidebarModeLabel\">📁 产品类目</span>\n      <div class=\"sidebar-head-right\">\n        <span class=\"total-count\" id=\"totalCount\">0 款</span>\n        <button id=\"catEditBtn\" class=\"cat-edit-toggle\" onclick=\"toggleCatEdit()\">✏️ 编辑</button>\n      </div>\n    </div>\n    <div class=\"search-box\"><input type=\"text\" id=\"searchInput\" placeholder=\"🔍 搜索标题/类目/供应商…\" oninput=\"renderPages()\"></div>\n    <div class=\"category-list\" id=\"categoryList\"></div>\n    <div class=\"shop-plan-list\" id=\"supplierPlanList\" style=\"display:none\"></div>\n    <div class=\"shop-plan-list\" id=\"shopPlanList\" style=\"display:none\"></div>\n    <div class=\"shop-plan-list\" id=\"skuSideList\" style=\"display:none\"></div>\n  </div>\n  <div class=\"main-content\">\n    <div class=\"paste-zone\" id=\"pasteZone\">\n      <textarea class=\"paste-area\" id=\"pasteArea\" placeholder=\"📋 直接从 Excel 复制表格粘贴到这里（需含表头：商品标题 / 图片地址 / 价格 / 宝贝链接 / 重量）…\"></textarea>\n      <div class=\"tips\">\n        💡 支持列名：商品标题、图片地址、代发价、宝贝链接、类目、供应商/店铺、重量(kg)、体积或尺寸<br>\n        💡 也可以点「导入表格」直接读 xlsx（会自动提取内嵌图片）；点「供应商目录」按供应链浏览；店铺规划按品类+材质拆分\n      </div>\n    </div>\n    <div class=\"preview-container\" id=\"preview\"></div>\n  </div>\n</div>\n\n<!-- ================= 水印/Logo 扫描结果 ================= -->\n<div class=\"logo-scan-panel\" id=\"logoScanPanel\" hidden>\n  <div class=\"logo-scan-head\">\n    <strong id=\"logoScanTitle\">中文文案 / 水印扫描</strong>\n    <button type=\"button\" class=\"ghost\" onclick=\"closeLogoScanPanel()\">关闭</button>\n  </div>\n  <p class=\"logo-scan-summary\" id=\"logoScanSummary\"></p>\n  <div class=\"logo-scan-actions\">\n    <button type=\"button\" class=\"ghost\" onclick=\"selectAllChineseScan(true)\">勾选全部中文</button>\n    <button type=\"button\" class=\"ghost\" onclick=\"selectAllChineseScan(false)\">取消勾选</button>\n    <button type=\"button\" class=\"danger\" onclick=\"deleteSelectedScanItems()\">删除已勾选</button>\n    <button type=\"button\" class=\"danger\" onclick=\"deleteLogoFlaggedItems()\">删除全部疑似水印/中文</button>\n    <button type=\"button\" onclick=\"cropLogoFlaggedCorners()\">轻量去水印（裁四角）</button>\n    <button type=\"button\" class=\"ghost\" onclick=\"clearLogoFlags()\">清除标记</button>\n  </div>\n  <div class=\"logo-scan-list\" id=\"logoScanList\"></div>\n  <p class=\"logo-scan-note\">说明：优先扫描 Excel 内嵌图 / data URL。外链图若跨域无法读像素会标为「无法检测」。完整 AI 去水印需云端模型，当前提供删除与四角裁切。</p>\n</div>\n\n<!-- ================= 详情弹窗 ================= -->\n<div class=\"modal-overlay\" id=\"detailModal\" onclick=\"closeModal(event)\">\n  <div class=\"modal-content\" onclick=\"event.stopPropagation()\">\n    <button class=\"modal-close\" onclick=\"closeModal(event)\">×</button>\n    <div class=\"modal-img-box\" id=\"modalImgBox\"></div>\n    <div class=\"modal-info-box\">\n      <h2 id=\"modalTitle\"></h2>\n\n      <div class=\"edit-cat-area\">\n        <label>🏷️ 类目</label>\n        <div class=\"edit-cat-row\">\n          <select id=\"editCatL1\" onchange=\"updateSubCatOptions()\"></select>\n          <select id=\"editCatL2\"></select>\n        </div>\n        <button class=\"btn-save-cat\" onclick=\"saveCategoryChange()\">保存分类</button>\n      </div>\n\n      <div class=\"edit-attr-area\">\n        <label>📦 物流参数（影响成本核算）</label>\n        <div class=\"attr-row\">\n          <input type=\"number\" id=\"modalWeight\" step=\"0.01\" min=\"0\" placeholder=\"重量 kg\" onchange=\"saveItemAttr()\">\n          <input type=\"number\" id=\"modalLen\" step=\"0.1\" min=\"0\" placeholder=\"长 cm\" onchange=\"saveItemAttr()\">\n          <input type=\"number\" id=\"modalWid\" step=\"0.1\" min=\"0\" placeholder=\"宽 cm\" onchange=\"saveItemAttr()\">\n          <input type=\"number\" id=\"modalHgt\" step=\"0.1\" min=\"0\" placeholder=\"高 cm\" onchange=\"saveItemAttr()\">\n        </div>\n        <div class=\"attr-hint\" id=\"attrHint\">填写重量与尺寸后，物流费和库位会自动匹配</div>\n      </div>\n\n      <div class=\"edit-attr-area\">\n        <label>💲 手工改价（留空 = 按公式自动计算）</label>\n        <div class=\"attr-row\" style=\"grid-template-columns:1fr 1fr;\">\n          <input type=\"number\" id=\"modalDropPrice\" step=\"0.01\" min=\"0\" placeholder=\"代发价 $\" onchange=\"saveCustomPrice()\">\n          <input type=\"number\" id=\"modalRetailPrice\" step=\"0.01\" min=\"0\" placeholder=\"零售价 $\" onchange=\"saveCustomPrice()\">\n        </div>\n        <div class=\"attr-hint\">改价后利润、佣金、平台费会自动重算；清空即恢复公式价</div>\n      </div>\n\n      <details class=\"product-info-fold\" id=\"productInfoFold\">\n        <summary>📦 产品信息（供应商 / 工艺）</summary>\n        <div class=\"edit-attr-area\" style=\"margin-top:8px;\">\n          <label>🏪 供应商 / 商家</label>\n          <div class=\"attr-row\" style=\"grid-template-columns:1fr;\">\n            <input type=\"text\" id=\"modalSupplier\" placeholder=\"供应商名称（搜索同商家产品）\" onchange=\"saveSupplier()\" onblur=\"saveSupplier()\">\n          </div>\n          <div class=\"attr-hint\">不在目录卡片上展示；点供应商目录或搜索可筛同一供应链</div>\n        </div>\n        <div class=\"edit-attr-area\">\n          <label>🧵 工艺</label>\n          <div class=\"attr-row\" style=\"grid-template-columns:1fr;\">\n            <input type=\"text\" id=\"modalCraft\" placeholder=\"工艺（可选）\" onchange=\"saveCraft()\" onblur=\"saveCraft()\">\n          </div>\n        </div>\n        <div class=\"edit-attr-area\">\n          <button type=\"button\" class=\"btn-save-cat\" onclick=\"openShipChannelForModalItem()\">✈️ 为此供应商配置物流公式</button>\n          <div class=\"attr-hint\">打开参数设置中的物流价格通道，可按供应链设置不同计重与档位</div>\n        </div>\n      </details>\n\n      <div class=\"edit-link-area\">\n        <label>🛒 1688 采购链接</label>\n        <div class=\"edit-link-row\">\n          <input type=\"text\" id=\"modal1688Link\" placeholder=\"粘贴 1688 链接…\" onblur=\"save1688Link()\">\n          <a id=\"modal1688Btn\" href=\"#\" target=\"_blank\" class=\"btn-go-1688\" style=\"display:none;\">前往采购</a>\n        </div>\n      </div>\n\n      <div class=\"modal-desc\" id=\"modalDesc\" contenteditable=\"true\" onblur=\"saveModalDesc()\" data-placeholder=\"商品描述…\"></div>\n\n      <div class=\"modal-price-box\" id=\"modalPriceBox\"></div>\n\n      <div class=\"modal-actions\">\n        <button class=\"btn-quote\" onclick=\"copyInquiry()\">📋 复制报价</button>\n        <button class=\"btn-etsy\" onclick=\"searchEtsy()\">🔍 Etsy 搜同款</button>\n      </div>\n    </div>\n  </div>\n</div>";


/* ============================================================
 *  PART 1 — 价格引擎（内联，与 pricing-engine.js 保持一致）
 * ============================================================ */

const SHIPPING_ZONES = {
  US: { name:'United States', nameCn:'美国', code:'US', eta:'7-12', months:{
    '2026-11':[{max:0.1,ratePerKg:177,handling:20},{max:0.2,ratePerKg:172,handling:18},{max:0.45,ratePerKg:166,handling:16},{max:0.7,ratePerKg:164,handling:16},{max:1,ratePerKg:162,handling:9},{max:1.5,ratePerKg:162,handling:9},{max:30,ratePerKg:154,handling:9}],
    '2026-12':[{max:0.1,ratePerKg:183,handling:20},{max:0.2,ratePerKg:178,handling:18},{max:0.45,ratePerKg:172,handling:16},{max:0.7,ratePerKg:170,handling:16},{max:1,ratePerKg:168,handling:9},{max:1.5,ratePerKg:168,handling:9},{max:30,ratePerKg:160,handling:9}]
  }},
  GB: { name:'United Kingdom', nameCn:'英国', code:'GB', eta:'6-10', note:'偏远邮编需开通白名单', months:{
    '2026-11':[{max:0.3,ratePerKg:99,handling:16},{max:1,ratePerKg:100,handling:16},{max:20,ratePerKg:102,handling:16}],
    '2026-12':[{max:0.3,ratePerKg:99,handling:16},{max:1,ratePerKg:100,handling:16},{max:20,ratePerKg:102,handling:16}]
  }},
  MX: { name:'Mexico', nameCn:'墨西哥', code:'MX', eta:'10-15', months:{
    '2026-11':[{max:0.499,ratePerKg:102,handling:18},{max:30,ratePerKg:92,handling:18}],
    '2026-12':[{max:0.499,ratePerKg:102,handling:18},{max:30,ratePerKg:92,handling:18}]
  }},
  CA: { name:'Canada', nameCn:'加拿大', code:'CA', eta:'10-15', months:{
    '2026-11':[{max:0.15,ratePerKg:105,handling:23},{max:2,ratePerKg:108,handling:23},{max:30,ratePerKg:100,handling:23}],
    '2026-12':[{max:0.15,ratePerKg:105,handling:23},{max:2,ratePerKg:108,handling:23},{max:30,ratePerKg:100,handling:23}]
  }},
  FR: { name:'France', nameCn:'法国', code:'FR', eta:'6-10', months:{
    '2026-11':[{max:0.2,ratePerKg:80,handling:19},{max:0.4,ratePerKg:80,handling:20},{max:30,ratePerKg:78,handling:23}],
    '2026-12':[{max:0.2,ratePerKg:80,handling:19},{max:0.4,ratePerKg:80,handling:20},{max:30,ratePerKg:78,handling:23}]
  }},
  DE: { name:'Germany', nameCn:'德国', code:'DE', eta:'6-10', months:{
    '2026-11':[{max:0.1,ratePerKg:82,handling:23},{max:0.3,ratePerKg:82,handling:22},{max:30,ratePerKg:78,handling:23}],
    '2026-12':[{max:0.1,ratePerKg:82,handling:23},{max:0.3,ratePerKg:82,handling:22},{max:30,ratePerKg:78,handling:23}]
  }},
  IT: { name:'Italy', nameCn:'意大利', code:'IT', eta:'8-12', months:{
    '2026-11':[{max:1,ratePerKg:84,handling:25},{max:30,ratePerKg:88,handling:25}],
    '2026-12':[{max:1,ratePerKg:84,handling:25},{max:30,ratePerKg:88,handling:25}]
  }},
  ES: { name:'Spain', nameCn:'西班牙', code:'ES', eta:'6-10', months:{
    '2026-11':[{max:1,ratePerKg:81,handling:18},{max:30,ratePerKg:85,handling:18}],
    '2026-12':[{max:1,ratePerKg:81,handling:18},{max:30,ratePerKg:85,handling:18}]
  }}
};

const BIN_TIERS = [
  { name:'小盒',     size:'300*148*230',  priceMonth:3,  priceDay:0.1  },
  { name:'中盒',     size:'300*225*230',  priceMonth:6,  priceDay:0.2  },
  { name:'大盒',     size:'360*300*230',  priceMonth:12, priceDay:0.4  },
  { name:'特大盒',   size:'450*600*300',  priceMonth:15, priceDay:0.5  },
  { name:'一层两位', size:'915*600*615',  priceMonth:24, priceDay:0.8  },
  { name:'一层一位', size:'1830*600*615', priceMonth:50, priceDay:1.67 }
];

const DEFAULT_SHIP_CHANNEL = {
  label: '默认通道',
  shipCountry: 'US',
  shipMonth: '2026-12',
  // fixed = 全通道统一计重；item = 按单品重量（缺省用 defaultWeightKg）
  weightMode: 'fixed',
  forceWeightKg: 0.1,
  defaultWeightKg: 0.1,
  // null → 用内置 SHIPPING_ZONES；数组 → 可编辑公式档位
  customTiers: null,
};

const DEFAULT_PRICING_CONFIG = {
  exchangeRate: 6.69,   // 内置基准值（离线兜底）；联网时由实时汇率接口覆盖
  miscFeeRmb: 0, // 去掉杂费
  defaultWeightKg: 0.1, // 100g — catalog shipping uses this for every SKU
  forceShippingWeightKg: 0.1, // 画册运费统一按 100g 计，不读单品实际重量
  shipCountry: 'US',
  shipMonth: '2026-12',
  /** Per supply-chain shipping formula channels. Key `_default` = global fallback. */
  shippingChannels: { _default: JSON.parse(JSON.stringify(DEFAULT_SHIP_CHANNEL)) },
  warehouse: {
    enabled: true, binTiers: BIN_TIERS, defaultBin: '中盒', itemsPerBin: 1,
    turnoverDays: 45, freeDaysFirst50: 60, freeDaysAfter50: 7,
    slowMovingDays1: 45, slowMovingMultiplier1: 1.5,
    slowMovingDays2: 60, slowMovingMultiplier2: 2.0,
    orderHandlingFeeRmb: 0, // 去掉订单处理费
    returnFeePerItemRmb: 0.1, returnFeeMinRmb: 20
  },
  etsy: {
    transactionPct: 6.5, paymentPct: 3, paymentFixedUsd: 0.25,
    listingFeeUsd: 0.20, adsPct: 0, targetMarginPct: 25  // targetMarginPct 保留字段（已不参与定价，仅兼容旧存档）
  },
  // ★ 零售价 = 总成本¥ × retailMultiplier（人民币数字直接当美金，默认 1.0）
  retailMultiplier: 1.0,
  dropRate: 0.70, // 代发价 = 零售价 × 70%
  commissionPct: 0, // 取消团队佣金
  fxAutoRefresh: true,
  /** Per-supplier bulk weight (kg) — source of truth restored on every refresh. */
  supplierWeights: {},
};

/** Which shipping channel is open in 参数设置. */
let uiShipChannelKey = '_default';

function num(v, dflt = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : dflt;
  const n = parseFloat(String(v == null ? '' : v).replace(/[,，\s¥$￥%]/g, ''));
  return Number.isFinite(n) ? n : dflt;
}
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

function listMonths(cc) { const z = SHIPPING_ZONES[cc]; return z ? Object.keys(z.months).sort() : []; }
function getTiers(cc, month) {
  const z = SHIPPING_ZONES[cc]; if (!z) return [];
  if (month && z.months[month]) return z.months[month];
  const ms = Object.keys(z.months).sort(); return z.months[ms[ms.length - 1]] || [];
}

function cloneShipChannel(src) {
  return JSON.parse(JSON.stringify(src || DEFAULT_SHIP_CHANNEL));
}

/** Ensure shippingChannels exists; seed `_default` from legacy top-level fields. */
function ensureShippingChannels(cfg) {
  const c = cfg || APP_CFG;
  if (!c.shippingChannels || typeof c.shippingChannels !== 'object') c.shippingChannels = {};
  if (!c.shippingChannels._default || typeof c.shippingChannels._default !== 'object') {
    const forced = c.forceShippingWeightKg;
    c.shippingChannels._default = cloneShipChannel({
      label: '默认通道',
      shipCountry: c.shipCountry || 'US',
      shipMonth: c.shipMonth || '2026-12',
      weightMode: (forced === 0 || forced === '0') ? 'item' : 'fixed',
      forceWeightKg: num(forced, 0.1) || 0.1,
      defaultWeightKg: num(c.defaultWeightKg, 0.1) || 0.1,
      customTiers: null,
    });
  }
  const d = c.shippingChannels._default;
  if (!d.label) d.label = '默认通道';
  if (!d.shipCountry) d.shipCountry = c.shipCountry || 'US';
  if (!d.shipMonth) d.shipMonth = listMonths(d.shipCountry).pop() || c.shipMonth || '2026-12';
  if (d.weightMode !== 'item' && d.weightMode !== 'fixed') d.weightMode = 'fixed';
  if (!(num(d.forceWeightKg, 0) > 0)) d.forceWeightKg = 0.1;
  if (!(num(d.defaultWeightKg, 0) > 0)) d.defaultWeightKg = 0.1;
  // Keep legacy top-level fields in sync with default channel.
  c.shipCountry = d.shipCountry;
  c.shipMonth = d.shipMonth;
  c.defaultWeightKg = d.defaultWeightKg;
  c.forceShippingWeightKg = d.weightMode === 'fixed' ? d.forceWeightKg : 0;
  return c;
}

function listShippingChannelKeys(cfg) {
  const c = ensureShippingChannels(cfg || APP_CFG);
  const keys = Object.keys(c.shippingChannels || {});
  keys.sort((a, b) => {
    if (a === '_default') return -1;
    if (b === '_default') return 1;
    return String(a).localeCompare(String(b), 'zh');
  });
  return keys;
}

function getShippingChannel(key, cfg) {
  const c = ensureShippingChannels(cfg || APP_CFG);
  const k = key || '_default';
  if (!c.shippingChannels[k]) return cloneShipChannel(c.shippingChannels._default);
  return c.shippingChannels[k];
}

/**
 * Resolve channel for an item: supplier-specific override → fuzzy name match → `_default`.
 * Fuzzy match prevents weight/shipping resets when supplier labels are lightly rewritten.
 */
function findShippingChannelKeyForSupplier(supplier, cfg) {
  const c = ensureShippingChannels(cfg || APP_CFG);
  const name = normalizeSupplierName(supplier || '');
  if (!name || name === '未标注供应链') return '';
  if (c.shippingChannels[name]) return name;
  const short = shortSupplierLabel(name) || name;
  const keys = Object.keys(c.shippingChannels || {});
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i];
    if (!k || k === '_default') continue;
    if (normalizeSupplierName(k) === name) return k;
    if ((shortSupplierLabel(k) || k) === short) return k;
  }
  return '';
}

/** Resolve channel for an item: supplier-specific override → `_default`. */
function resolveShippingChannel(item, cfg) {
  const c = ensureShippingChannels(cfg || APP_CFG);
  let supplier = '';
  try { supplier = item ? supplierOfItem(item) : ''; } catch (e) { supplier = ''; }
  const key = findShippingChannelKeyForSupplier(supplier, c);
  if (key && c.shippingChannels[key]) {
    return { key, channel: c.shippingChannels[key] };
  }
  return { key: '_default', channel: c.shippingChannels._default };
}

function shippingWeightForChannel(item, channel, cfg) {
  const ch = channel || DEFAULT_SHIP_CHANNEL;
  const fallback = num(ch.defaultWeightKg, num((cfg || APP_CFG).defaultWeightKg, 0.1)) || 0.1;
  if (ch.weightMode === 'item') {
    const w = num(item && item.weightKg, 0);
    return w > 0 ? w : fallback;
  }
  return num(ch.forceWeightKg, fallback) || fallback;
}

function getChannelTiers(channel) {
  const ch = channel || DEFAULT_SHIP_CHANNEL;
  if (Array.isArray(ch.customTiers) && ch.customTiers.length) {
    return ch.customTiers
      .map((t) => ({ max: num(t.max), ratePerKg: num(t.ratePerKg), handling: num(t.handling) }))
      .filter((t) => t.max > 0)
      .sort((a, b) => a.max - b.max);
  }
  return getTiers(ch.shipCountry || 'US', ch.shipMonth).map((t) => ({
    max: num(t.max), ratePerKg: num(t.ratePerKg), handling: num(t.handling),
  }));
}

function calcShippingFee(weightKg, countryCode, month, customTiers) {
  const cc = countryCode || 'US', z = SHIPPING_ZONES[cc], w = num(weightKg, 0);
  const tiers = (Array.isArray(customTiers) && customTiers.length)
    ? customTiers
    : getTiers(cc, month);
  const usedMonth = (month && z && z.months[month]) ? month : (z ? Object.keys(z.months).sort().pop() : '');
  if (w <= 0 || !tiers.length) return { fee:0, tier:null, overLimit:false, country:cc, month:usedMonth, breakdown:'无重量' };
  const sorted = [...tiers].sort((a,b) => num(a.max) - num(b.max));
  for (const t of sorted) {
    if (w <= num(t.max) + 1e-9) {
      return { fee: r2(num(t.ratePerKg)*w + num(t.handling)), tier:t, overLimit:false,
        country:cc, month:usedMonth, breakdown:`¥${t.ratePerKg}/kg × ${w}kg + ¥${t.handling}` };
    }
  }
  const last = sorted[sorted.length-1];
  return { fee: r2(num(last.ratePerKg)*w + num(last.handling)), tier:last, overLimit:true,
    country:cc, month:usedMonth, breakdown:`超重区间` };
}

function calcStorageFee(item, wh) {
  const w = Object.assign({}, DEFAULT_PRICING_CONFIG.warehouse, wh || {});
  const notes = [];
  if (!w.enabled) return { storageFeeRmb:0, bin:null, billableDays:0, dailyCost:0, multiplier:1, notes:['仓储未启用'], freeDays:0, stayDays:0 };

  let bin = null;
  const tiers = (Array.isArray(w.binTiers) && w.binTiers.length) ? w.binTiers : BIN_TIERS;
  const vol = num(item && item.volumeCm3, 0);

  const parsed = tiers.map(t => {
    const m = String(t.size||'').match(/(\d+)\s*[*x×]\s*(\d+)\s*[*x×]\s*(\d+)/i);
    const sidesCm = m ? [num(m[1])/10, num(m[2])/10, num(m[3])/10].sort((a,b)=>b-a) : [];
    // 库位内部净空：三边各留 1.5cm 取放余量，避免"理论能塞进去实际拿不出"
    const usable = sidesCm.map(s => Math.max(0, s - 3)).sort((a,b)=>b-a);
    const capacity = sidesCm.length===3 ? sidesCm[0]*sidesCm[1]*sidesCm[2] : 0;
    return { tier:t, capacity, sides:sidesCm, usable };
  }).filter(x => x.capacity > 0).sort((a,b) => a.capacity - b.capacity);

  if (vol > 0) {
    let dims = (item && Array.isArray(item.dimsCm) && item.dimsCm.length===3)
      ? item.dimsCm.map(x => num(x)).sort((a,b)=>b-a)
      : (() => { const s = Math.cbrt(vol); return [s,s,s]; })();
    // 体积不超过库位容积，且三边都能放进净空（含 6 向任意摆放的近似判定）
    const fit = parsed.find(x => vol <= x.capacity &&
      dims[0] <= x.usable[0]+1e-9 && dims[1] <= x.usable[1]+1e-9 && dims[2] <= x.usable[2]+1e-9);
    bin = (fit || parsed[parsed.length-1] || {}).tier || null;
    if (!fit) notes.push('尺寸超出最大库位');
  }
  if (!bin) bin = tiers.find(t => t.name === w.defaultBin) || tiers[1] || tiers[0];

  const perBin = Math.max(1, num(w.itemsPerBin, 1));
  const dailyCost = num(bin.priceDay) / perBin;

  const skuIdx = num(item && item.skuIndex, 1);
  const freeDays = skuIdx <= 50 ? num(w.freeDaysFirst50, 60) : num(w.freeDaysAfter50, 7);
  const stayDays = Math.max(0, num(w.turnoverDays, 45));
  const billableDays = Math.max(0, stayDays - freeDays);
  if (billableDays === 0) notes.push(`在仓${stayDays}天≤免租${freeDays}天`);

  let multiplier = 1;
  if (stayDays > num(w.slowMovingDays2, 60)) { multiplier = num(w.slowMovingMultiplier2, 2); notes.push(`>${w.slowMovingDays2}天 ×${multiplier}`); }
  else if (stayDays > num(w.slowMovingDays1, 45)) { multiplier = num(w.slowMovingMultiplier1, 1.5); notes.push(`>${w.slowMovingDays1}天 ×${multiplier}`); }

  return {
    storageFeeRmb: r2(dailyCost * billableDays * multiplier),
    bin, billableDays, dailyCost: r2(dailyCost), multiplier, notes, freeDays, stayDays
  };
}

function calcOrderHandlingFee(wh) {
  const w = Object.assign({}, DEFAULT_PRICING_CONFIG.warehouse, wh || {});
  if (!w.enabled) return 0;
  return r2(num(w.orderHandlingFeeRmb, 0));
}

function calcPricing(item, cfg) {
  const c = Object.assign({}, DEFAULT_PRICING_CONFIG, cfg || {});
  if (cfg && cfg.shippingChannels) c.shippingChannels = cfg.shippingChannels;
  ensureShippingChannels(c);
  const e = Object.assign({}, DEFAULT_PRICING_CONFIG.etsy, (cfg && cfg.etsy) || {});
  const wh = Object.assign({}, DEFAULT_PRICING_CONFIG.warehouse, (cfg && cfg.warehouse) || {});

  const rawPrice = num(item && item.rawPrice, 0);
  const resolved = resolveShippingChannel(item, c);
  const channel = resolved.channel || c.shippingChannels._default;
  const weightKg = shippingWeightForChannel(item, channel, c);
  const useCustom = Array.isArray(channel.customTiers) && channel.customTiers.length > 0;
  const channelTiers = useCustom ? getChannelTiers(channel) : null;
  const rate = num(c.exchangeRate, 6.69) || 6.69;
  const misc = num(c.miscFeeRmb, 0);
  const mult = num(c.retailMultiplier, 1);

  const ship = calcShippingFee(
    weightKg,
    channel.shipCountry || c.shipCountry,
    channel.shipMonth || c.shipMonth,
    channelTiers,
  );
  const store = calcStorageFee(item, wh);
  const orderFee = calcOrderHandlingFee(wh);

  const totalCostRmb = rawPrice > 0 ? rawPrice + ship.fee + store.storageFeeRmb + orderFee + misc : 0;
  const totalCostUsd = totalCostRmb / rate;

  let retail=0, drop=0, commission=0, myProfit=0, resellerProfit=0, etsyFeeTotal=0;

  if (rawPrice > 0) {
    // ★ 零售价 = 总成本¥ × 倍数（人民币数字直接当美金）
    retail = r2(totalCostRmb * mult);
    drop = r2(retail * num(c.dropRate, 0.70));
    commission = r2(drop * num(c.commissionPct, 0) / 100);
    etsyFeeTotal = r2(retail*(num(e.transactionPct)+num(e.paymentPct)+num(e.adsPct))/100 + num(e.paymentFixedUsd) + num(e.listingFeeUsd));
    myProfit = r2(drop - totalCostUsd - commission);
    resellerProfit = r2(retail - drop - etsyFeeTotal);
  }

  const cp = (item && item.customPrices) || {};
  const hasCustomDrop = num(cp.dropship,0) > 0;
  const hasCustomRetail = num(cp.etsy,0) > 0;
  if (hasCustomRetail) retail = num(cp.etsy);
  if (hasCustomDrop) drop = num(cp.dropship);
  // 手工改过任一价格后，利润与费率随之重算，保证明细与合计自洽
  if (rawPrice > 0 && (hasCustomDrop || hasCustomRetail)) {
    commission = r2(drop * num(c.commissionPct, 0) / 100);
    etsyFeeTotal = r2(retail*(num(e.transactionPct)+num(e.paymentPct)+num(e.adsPct))/100 + num(e.paymentFixedUsd) + num(e.listingFeeUsd));
    myProfit = r2(drop - totalCostUsd - commission);
    resellerProfit = r2(retail - drop - etsyFeeTotal);
  }

  return {
    rawPrice, weightKg, rate, misc, retailMultiplier: mult,
    shippingChannelKey: resolved.key,
    shippingChannelLabel: channel.label || (resolved.key === '_default' ? '默认通道' : resolved.key),
    shippingWeightMode: channel.weightMode || 'fixed',
    shippingUsesCustomTiers: !!useCustom,
    shippingFee: ship.fee, shippingTier: ship.tier, shippingOverLimit: ship.overLimit,
    shippingBreakdown: ship.breakdown, shippingCountry: ship.country, shippingMonth: ship.month,
    shippingZoneName: (SHIPPING_ZONES[ship.country]||{}).nameCn || ship.country,
    storageFee: store.storageFeeRmb, storageBin: store.bin, storageBillableDays: store.billableDays,
    storageDailyCost: store.dailyCost, storageMultiplier: store.multiplier, storageNotes: store.notes,
    storageFreeDays: store.freeDays, storageStayDays: store.stayDays,
    orderHandlingFee: orderFee,
    totalCostRmb: r2(totalCostRmb), totalCostUsd: r2(totalCostUsd),
    retail, drop, msrp: r2(retail*1.4), dropRate: num(c.dropRate, 0.70),
    commission, commissionPct: num(c.commissionPct, 0),
    myProfit, myProfitRmb: r2(myProfit*rate),
    resellerProfit, resellerProfitRmb: r2(resellerProfit*rate),
    etsyFeeTotal,
    myMarginPct: drop > 0 ? r2(myProfit/drop*100) : 0,
    resellerMarginPct: retail > 0 ? r2(resellerProfit/retail*100) : 0,
    isLoss: rawPrice > 0 && myProfit < 0
  };
}

/* ============================================================
 *  PART 2 — 应用状态 & 工具
 * ============================================================ */

let parsedItems = [];
let categoryTree = {};
let currentModalIndex = -1;
let currentCategory = 'All';
let currentSubCategory = 'All';
let openCategory = null;
let catEditMode = false;
let dragState = null, dropIndicator = { el:null, pos:null }, isDraggingCategory = false;
let APP_CFG = JSON.parse(JSON.stringify(DEFAULT_PRICING_CONFIG));
let undoStack = [];
const UNDO_LIMIT = 25;

/** Catalog view: category browse vs supplier directory vs Etsy-style shop plan vs internal SKU table */
let catalogViewMode = 'category'; // 'category' | 'suppliers' | 'shops' | 'sku'
let skuRows = [];
let skuReport = null;
let skuPage = 0;
let skuFilter = 'all';
const SKU_PAGE_SIZE = 40;
const LS_SKU = 'b2b_sku_table_v1';
let currentShopId = 'all';
let currentSupplier = 'all';
/** Supplier directory rail: collapsed by default; expand to browse supply chains. */
let supplierDirExpanded = false;
/** True while ZH→EN title batch is running (saveItems must not force-fallback mid-flight). */
let translateBusy = false;
let shopPlan = { version: 5, maxPerShop: 100, groupBy: 'theme', builtAt: '', shops: [] };
/** v12: title theme + material split (no fabric/metal mix in one shop). */
const LS_SHOP_PLAN = 'b2b_shop_plan_v12';
/** Hard cap: every Etsy shop holds at most 100 listings. */
const SHOP_MAX_PRODUCTS = 100;
/** Catalog size guidance (browser localStorage + DOM). Soft warn / hard warn / refuse more imports. */
const CATALOG_SOFT_LIMIT = 3000;
const CATALOG_HARD_LIMIT = 8000;
const CATALOG_ABSOLUTE_MAX = 12000;

/* ---------- Toast ---------- */
function toast(msg, type = '', ms = 2600) {
  const box = $cpro('toastBox');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 320); }, ms);
}

/** Non-blocking background job pill — never covers the page like #loadingOverlay. */
const bgJobs = new Map();
function ensureBgJobBar() {
  let el = document.getElementById('bgJobBar');
  if (el) return el;
  const host = document.getElementById('catalog-pro-root') || document.body;
  el = document.createElement('div');
  el.id = 'bgJobBar';
  el.className = 'bg-job-bar';
  el.hidden = true;
  el.setAttribute('aria-live', 'polite');
  host.appendChild(el);
  return el;
}
function renderBgJobBar() {
  const el = ensureBgJobBar();
  const jobs = Array.from(bgJobs.values());
  if (!jobs.length) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  el.hidden = false;
  el.innerHTML = jobs.map((j) => `
    <div class="bg-job-card" data-job="${esc(j.id)}">
      <div class="bg-job-spin" aria-hidden="true"></div>
      <div class="bg-job-copy">
        <strong>${esc(j.title)}</strong>
        <span>${esc(j.detail || '处理中…')}</span>
      </div>
      <div class="bg-job-meter"><i style="width:${Math.max(0, Math.min(100, Number(j.pct) || 0))}%"></i></div>
    </div>`).join('');
}
function showBgJob(id, { title, detail, pct } = {}) {
  bgJobs.set(id, {
    id,
    title: title || '后台任务',
    detail: detail || '',
    pct: pct == null ? 0 : pct,
  });
  renderBgJobBar();
}
function hideBgJob(id) {
  bgJobs.delete(id);
  renderBgJobBar();
}

/* ---------- 转义 ---------- */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
/** 用于 onclick 内联字符串参数 */
function A(s) { return esc(JSON.stringify(String(s == null ? '' : s))); }

/** Normalize craft labels (display / supply enrich only — not shop grouping). */
function normalizeCraftName(raw) {
  const s = String(raw == null ? '' : raw).trim().replace(/\s+/g, ' ');
  if (!s || s === '-' || s === '—' || /未标注|未知|null|undefined/i.test(s)) return '未标注工艺';
  return s.slice(0, 48);
}

function craftOfItem(it) {
  return normalizeCraftName(it && it.craft);
}

function normalizeCategoryLabel(raw, fallback) {
  const s = String(raw == null ? '' : raw).trim().replace(/\s+/g, ' ');
  if (!s || s === '-' || s === '—' || /未标注|未知|null|undefined/i.test(s)) {
    return fallback || '未分类';
  }
  return s.slice(0, 48);
}

/**
 * Strip the 1688 purchase-assistant default export title from a label/filename.
 * Keeps the supplier name that follows, e.g.
 *   "1688采购助手 全店导出_广州锦程" → "广州锦程"
 *   "1688采购助手 全店导出.xlsx" → ""
 */
function strip1688ExportPrefix(raw) {
  let s = String(raw == null ? '' : raw).trim();
  s = s
    .replace(/^.*[\\/]/, '')
    .replace(/\.(xlsx?|csv|tsv|txt|json)$/i, '')
    .replace(/\s*\(\d+\)\s*$/g, '')
    .trim();
  // Remove tool prefix (with optional separators) — keep the trailing supplier.
  s = s.replace(/^1688\s*采购助手\s*全店导出/i, '');
  s = s.replace(/^1688\s*采购助手/i, '');
  s = s.replace(/^采购助手\s*全店导出/i, '');
  s = s.replace(/^全店导出/i, '');
  s = s.replace(/^alibaba\s*purchase\s*assistant(?:\s*full[\s_-]*store[\s_-]*export)?/i, '');
  s = s.replace(/^[\s_\-—–·|./]+/, '').trim();
  s = s.replace(/[_\s]+/g, ' ').trim();
  return s;
}

/** True when label is empty or only the 1688 export tool title (no supplier suffix). */
function isJunkSupplierLabel(raw) {
  return !strip1688ExportPrefix(raw);
}

/** Normalize supplier / supply-chain labels used for Etsy shop grouping. */
function normalizeSupplierName(raw) {
  // Always drop the 1688 export tool prefix; keep trailing supplier name.
  const s = strip1688ExportPrefix(raw);
  // Exact placeholders only — do NOT substring-match (e.g. 未知数 / 未填写价).
  if (
    !s
    || s === '-'
    || s === '—'
    || /^(未标注(供应链|供应商|工艺)?|未知(供应商|供应链)?|未填(店铺|供应商|供应链)?|null|undefined)$/i.test(s)
  ) {
    return '未标注供应链';
  }
  return s.slice(0, 80);
}

/** Basename of an imported spreadsheet → supplier label (one file = one supplier). */
function supplierFromImportFileName(fileName) {
  return normalizeSupplierName(fileName);
}

/**
 * Tag source_file and fill supplier only when the row has no real supplier yet.
 * Never overwrite a per-row Excel「供应商/厂家」column with the file name —
 * one workbook may contain multiple supply chains.
 */
function applySupplierFromImportFile(items, fileName) {
  const label = supplierFromImportFileName(fileName);
  const srcName = String(fileName || '').replace(/^.*[\\/]/, '');
  if (!Array.isArray(items) || !items.length) return label;
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    if (!it) continue;
    if (srcName) it.source_file = srcName;
    const existing = supplierOfItem(it);
    if (existing && existing !== '未标注供应链') continue;
    if (label && label !== '未标注供应链') {
      it.supplier = label;
      it.supplier_name = label;
      it.shop = label;
    }
  }
  return label;
}

/** If supplier is blank but we still have the import file name, restore it. */
function backfillSupplierFromSourceFile(items) {
  const list = Array.isArray(items) ? items : parsedItems;
  let n = 0;
  for (let i = 0; i < list.length; i += 1) {
    const it = list[i];
    if (!it || !it.source_file) continue;
    if (supplierOfItem(it) !== '未标注供应链') continue;
    applySupplierFromImportFile([it], it.source_file);
    if (supplierOfItem(it) !== '未标注供应链') n += 1;
  }
  return n;
}

/** Strip 1688采购助手/全店导出 prefix; keep trailing supplier; fix categories. */
function scrubJunkImportLabels(items) {
  const list = Array.isArray(items) ? items : parsedItems;
  let n = 0;
  for (let i = 0; i < list.length; i += 1) {
    const it = list[i];
    if (!it) continue;
    const rawSup = it.supplier || it.supplier_name || it.shop || '';
    const hasToolPrefix = /1688\s*采购助手|全店导出|采购助手/i.test(String(rawSup));
    const fromFile = it.source_file ? supplierFromImportFileName(it.source_file) : '未标注供应链';
    const fromRaw = normalizeSupplierName(rawSup);
    // Prefer real row/column supplier; file name is only a fallback.
    const next = (fromRaw !== '未标注供应链' ? fromRaw : fromFile);
    if (hasToolPrefix || isJunkSupplierLabel(rawSup) || (rawSup && normalizeSupplierName(rawSup) !== String(rawSup).trim().replace(/\s+/g, ' '))) {
      if (next !== '未标注供应链') {
        if (it.supplier !== next || it.shop !== next) {
          it.supplier = next;
          it.supplier_name = next;
          it.shop = next;
          n += 1;
        }
      } else if (rawSup && (hasToolPrefix || isJunkSupplierLabel(rawSup))) {
        it.supplier = '未标注供应链';
        it.supplier_name = '';
        it.shop = '';
        n += 1;
      }
    }
    const cat1 = String(it.categoryL1 || '');
    const cat2 = String(it.categoryL2 || '');
    const catHasTool = /1688\s*采购助手|全店导出/i.test(cat1) || /1688\s*采购助手|全店导出/i.test(cat2);
    if (catHasTool) {
      const catFixed = normalizeSupplierName(cat1 || cat2);
      if (catFixed !== '未标注供应链') {
        it.categoryL1 = catFixed;
        it.categoryL2 = catFixed;
      } else {
        const r = autoCategorize(it.title || '', '');
        it.categoryL1 = r.l1;
        it.categoryL2 = r.l2;
      }
      n += 1;
    }
  }
  Object.keys(categoryTree || {}).forEach((k) => {
    if (!/1688\s*采购助手|全店导出/i.test(k)) return;
    const fixed = normalizeSupplierName(k);
    if (fixed !== '未标注供应链' && fixed !== k) {
      categoryTree[fixed] = categoryTree[k];
    }
    delete categoryTree[k];
    n += 1;
  });
  return n;
}

function collectSupplierStats() {
  const map = new Map();
  let unlabeled = 0;
  parsedItems.forEach((it) => {
    const s = supplierOfItem(it);
    if (!s || s === '未标注供应链' || isJunkSupplierLabel(s)) {
      unlabeled += 1;
      return;
    }
    map.set(s, (map.get(s) || 0) + 1);
  });
  const rows = Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'));
  return { rows, unlabeled, total: parsedItems.length };
}

function supplierOfItem(it) {
  return normalizeSupplierName(
    (it && (it.supplier || it.supplier_name || it.shop || it.vendor)) || '',
  );
}

function shopSupplierOfItem(it) {
  const labelZh = supplierOfItem(it);
  return { key: labelZh, labelZh, supplier: labelZh };
}

/**
 * Title → product niche for Etsy shop planning.
 * Order matters: more specific product keywords first.
 * Embroidery / DIY kits MUST come before jewelry — titles often share words like 挂件.
 */
const SHOP_TITLE_THEMES = [
  { key: 'christmas-decor', zh: '圣诞装饰', en: 'Christmas Decor', shopEn: 'TwinklePine Studio', shopZh: '松光圣诞工坊', kw: /圣诞|圣诞节|Christmas|Xmas|圣誕|树裙|树顶|圣诞树|网纱|花环|花圈|铃铛装饰|雪人|麋鹿|姜饼/i },
  { key: 'halloween-decor', zh: '万圣节装饰', en: 'Halloween Decor', shopEn: 'Moonlit Haunt Co', shopZh: '月影万圣馆', kw: /万圣节|Halloween|南瓜灯|骷髅|鬼节|蝙蝠装饰/i },
  { key: 'embroidery-diy', zh: '刺绣材料包', en: 'Embroidery DIY', shopEn: 'NeedleBloom Studio', shopZh: '绣意工坊', kw: /刺绣|绣花|十字绣|苏绣|戳戳绣|线绣|绣绷|材料包|diy\s*材料|手工刺绣|embroidery|cross[\s-]?stitch|needlework|punch\s*needle|sachet|香囊|绣片/i },
  { key: 'necklace-jewelry', zh: '项链吊坠', en: 'Necklace & Pendant', shopEn: 'Lumen Necklace Co', shopZh: '琉光项链馆', kw: /项链|吊坠|项坠|锁骨链|颈链|古巴链|pendant|necklace|choker|项圈(?!绣)/i },
  { key: 'earrings', zh: '耳环耳钉', en: 'Earrings', shopEn: 'Glimmer Ear Atelier', shopZh: '微光耳饰社', kw: /耳环|耳钉|耳坠|耳饰|earring/i },
  { key: 'bracelet-ring', zh: '手链戒指', en: 'Bracelet & Ring', shopEn: 'Ringlet & Band', shopZh: '环语手作', kw: /手链|手镯|手环|戒指|指环|bracelet|bangle|ring\b/i },
  { key: 'keychain', zh: '钥匙扣挂件', en: 'Keychain Charms', shopEn: 'PocketCharm Shop', shopZh: '口袋挂件铺', kw: /钥匙扣|钥匙链|包包挂|钥匙圈|keychain|key\s*ring/i },
  { key: 'wall-decor', zh: '墙饰挂画', en: 'Wall Decor', shopEn: 'WallStory Studio', shopZh: '墙语装饰社', kw: /墙贴|墙饰|挂画|门牌|门挂|壁画|墙面|wall\s*art|wall\s*decor|plaque/i },
  { key: 'home-textile', zh: '家纺布艺', en: 'Home Textiles', shopEn: 'SoftNest Home', shopZh: '软巢家纺', kw: /抱枕|枕套|毯|窗帘|桌布|餐垫|毛巾|浴帘|cushion|pillow|blanket|towel/i },
  { key: 'kitchen-dining', zh: '餐饮厨具', en: 'Kitchen & Dining', shopEn: 'Tabletide Kitchen', shopZh: '餐潮厨物', kw: /马克杯|杯垫|开瓶器|饭盒|砧板|厨|餐具|mug|coaster|kitchen|cutlery/i },
  { key: 'garden-outdoor', zh: '庭院户外', en: 'Garden & Outdoor', shopEn: 'YardWhisper Co', shopZh: '庭语户外', kw: /花园旗|风铃|园艺|庭院|户外|garden|wind\s*chime|yard/i },
  { key: 'pet-goods', zh: '宠物用品', en: 'Pet Goods', shopEn: 'Pawday Goods', shopZh: '爪日宠物铺', kw: /宠物|宠粮|牵引绳|pet\s*bed|dog\s*leash|cat\s*toy|puppy|kitten/i },
  { key: 'bags-wallets', zh: '包袋钱包', en: 'Bags & Wallets', shopEn: 'CarryLittle Co', shopZh: '随身小包社', kw: /钱包|手提包|斜挎|收纳包|帆布袋|箱包|wallet|handbag|tote|purse/i },
  { key: 'apparel', zh: '服装配饰', en: 'Apparel', shopEn: 'Threadway Apparel', shopZh: '线途服饰', kw: /T恤|卫衣|帽子|围巾|服饰|shirt|hoodie|cap\b|scarf|apparel/i },
  { key: 'phone-tech', zh: '手机配件', en: 'Phone Accessories', shopEn: 'CasePulse Tech', shopZh: '壳律数码', kw: /手机壳|手机支架|充电|耳机套|phone\s*case|phone\s*stand/i },
  { key: 'stationery', zh: '办公文具', en: 'Stationery', shopEn: 'Inkbench Studio', shopZh: '墨台文具', kw: /笔记本|贴纸|笔筒|书签|文具|notebook|sticker|stationery/i },
  { key: 'party-gifts', zh: '派对礼品', en: 'Party & Gifts', shopEn: 'CelebrateBox Co', shopZh: '礼遇派对', kw: /礼品袋|礼品盒|气球|横幅|派对|邀请函|party|gift\s*bag|banner/i },
  { key: 'toys-games', zh: '玩具游戏', en: 'Toys & Games', shopEn: 'Playnook Toys', shopZh: '玩角玩具', kw: /玩具|拼图|积木|玩偶|toy|puzzle|plush/i },
  { key: 'beauty', zh: '美妆个护', en: 'Beauty & Care', shopEn: 'SoftGlow Beauty', shopZh: '柔光美护', kw: /美妆|护肤|化妆|镜子|beauty|skincare|makeup|cosmetic/i },
  { key: 'auto', zh: '汽摩用品', en: 'Auto Accessories', shopEn: 'Roadkit Auto', shopZh: '路匣车品', kw: /车载|汽车|摩托|车用|auto|car\s*access/i },
];

/** Material families — different materials never share one Etsy shop. */
const SHOP_MATERIALS = [
  { key: 'fabric', zh: '布艺刺绣', en: 'Fabric', kw: /刺绣|绣花|十字绣|布艺|棉|麻|纱|线|织物|材料包|香囊|embroidery|cross[\s-]?stitch|fabric|cotton|linen|felt|canvas|sachet|diy/i },
  { key: 'metal', zh: '金属合金', en: 'Metal', kw: /合金|金属|不锈钢|钛钢|镀金|镀银|铜|铁|锌|古巴链|hip\s*hop|alloy|stainless|metal|gold\s*plated|silver\s*plated|brass|copper/i },
  { key: 'crystal', zh: '水晶宝石', en: 'Crystal', kw: /水晶|锆石|宝石|钻|彩钻|gem|crystal|rhinestone|cz\b|diamond/i },
  { key: 'wood', zh: '木质', en: 'Wood', kw: /木质|实木|竹|wood|bamboo|walnut|oak/i },
  { key: 'resin', zh: '树脂滴胶', en: 'Resin', kw: /树脂|滴胶|环氧|resin|epoxy/i },
  { key: 'leather', zh: '皮革', en: 'Leather', kw: /皮革|真皮|PU革|leather|suede/i },
  { key: 'ceramic', zh: '陶瓷', en: 'Ceramic', kw: /陶瓷|瓷|ceramic|porcelain/i },
  { key: 'plastic', zh: '塑料亚克力', en: 'Acrylic', kw: /亚克力|塑料|acrylic|plastic|pvc/i },
];

function inferMaterialFromTitle(title, themeKey) {
  const text = String(title || '');
  // Theme-driven defaults prevent fabric kits landing in metal jewelry shops.
  if (themeKey === 'embroidery-diy') {
    return { key: 'fabric', zh: '布艺刺绣', en: 'Fabric' };
  }
  for (const m of SHOP_MATERIALS) {
    if (m.kw.test(text)) return { key: m.key, zh: m.zh, en: m.en };
  }
  if (/necklace|pendant|earring|bracelet|ring|古巴|吊坠|项链|耳环|手链/i.test(text)) {
    return { key: 'metal', zh: '金属合金', en: 'Metal' };
  }
  return { key: 'mixed', zh: '综合材质', en: 'Mixed' };
}

const EMBROIDERY_EXCLUDE_RE = /刺绣|绣花|十字绣|材料包|香囊|embroidery|cross[\s-]?stitch|needlework|diy\s*(kit|material)|punch\s*needle/i;

const SHOP_NAME_SUFFIXES = ['Studio', 'Co', 'Atelier', 'Shop', 'House', 'Works'];
const SHOP_NAME_SUFFIXES_ZH = ['工坊', '馆', '社', '铺', '工作室', '小店'];

/**
 * Auto-design an Etsy-style shop name from product theme (+ split part).
 * Uses curated brand names per niche; falls back to title/theme words.
 */
function designShopName(theme, part, parts, sampleTitles) {
  const t = theme || {};
  const baseKey = String(t.baseKey || t.key || '').split('__')[0];
  const preset = SHOP_TITLE_THEMES.find((x) => x.key === baseKey);
  let nameEn = (t.shopEn || (preset && preset.shopEn) || '');
  let nameZh = (t.shopZh || (preset && preset.shopZh) || '');

  if (!nameEn) {
    const enBase = String(t.en || supplierToShopEnglish(t.zh) || 'Handmade Finds')
      .replace(/\s*&\s*/g, ' ')
      .trim();
    const first = enBase.split(/\s+/)[0] || 'Handmade';
    nameEn = /studio|shop|co|atelier|house|works/i.test(enBase)
      ? enBase
      : `${first} ${SHOP_NAME_SUFFIXES[Math.abs(hashStr(t.key || first)) % SHOP_NAME_SUFFIXES.length]}`;
  }
  if (!nameZh) {
    const zhBase = String(t.zh || '精选好物').replace(/·.*$/, '').trim();
    const suf = SHOP_NAME_SUFFIXES_ZH[Math.abs(hashStr(t.key || zhBase)) % SHOP_NAME_SUFFIXES_ZH.length];
    nameZh = /工坊|馆|社|铺|工作室|小店$/.test(zhBase) ? zhBase : `${zhBase}${suf}`;
  }

  // Surface material in the shop name when it is not already implied by the niche.
  const matEn = t.materialEn || '';
  const matZh = t.materialZh || '';
  if (matEn && matEn !== 'Mixed' && baseKey !== 'embroidery-diy' && !new RegExp(matEn, 'i').test(nameEn)) {
    nameEn = `${nameEn} · ${matEn}`;
  }
  if (matZh && matZh !== '综合材质' && baseKey !== 'embroidery-diy' && nameZh.indexOf(matZh) === -1) {
    nameZh = `${nameZh} · ${matZh}`;
  }

  // If still generic, peek at a sample title for a distinctive word.
  if ((!preset || baseKey === 'uncategorized') && Array.isArray(sampleTitles) && sampleTitles.length) {
    const tip = designNameHintFromTitles(sampleTitles);
    if (tip.en) nameEn = tip.en;
    if (tip.zh) nameZh = tip.zh;
  }

  const p = Math.max(1, Number(part) || 1);
  const total = Math.max(1, Number(parts) || 1);
  if (total > 1) {
    const pad = String(p).padStart(2, '0');
    nameEn = `${nameEn} ${pad}`;
    nameZh = `${nameZh} · ${p}/${total}`;
  }
  return { nameEn, nameZh };
}

function hashStr(s) {
  let h = 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i += 1) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return h;
}

/** Pull a short brandable hint from product titles when theme is unknown. */
function designNameHintFromTitles(titles) {
  const blob = (titles || []).slice(0, 12).map((t) => String(t || '')).join(' ');
  const enWord = (blob.match(/\b([A-Z][a-z]{3,12}|[A-Za-z]{4,10})\b/) || [])[1];
  const zhWord = (blob.match(/([\u4e00-\u9fff]{2,6})/) || [])[1];
  const sufEn = SHOP_NAME_SUFFIXES[Math.abs(hashStr(blob)) % SHOP_NAME_SUFFIXES.length];
  const sufZh = SHOP_NAME_SUFFIXES_ZH[Math.abs(hashStr(blob + 'zh')) % SHOP_NAME_SUFFIXES_ZH.length];
  return {
    en: enWord ? `${enWord} ${sufEn}` : '',
    zh: zhWord ? `${zhWord}${sufZh}` : '',
  };
}

function inferShopThemeFromTitle(title) {
  const text = String(title || '').trim();
  if (!text) {
    return {
      key: 'uncategorized__mixed',
      baseKey: 'uncategorized',
      zh: '未识别品类',
      en: 'Unsorted Finds',
      shopEn: 'Found & Gathered',
      shopZh: '拾集精选铺',
      materialKey: 'mixed',
      materialZh: '综合材质',
      materialEn: 'Mixed',
      matched: false,
    };
  }

  let base = null;
  for (const t of SHOP_TITLE_THEMES) {
    if (!t.kw.test(text)) continue;
    // Never let embroidery / DIY kits fall into jewelry niches.
    if (
      (t.key === 'necklace-jewelry' || t.key === 'earrings' || t.key === 'bracelet-ring' || t.key === 'keychain')
      && EMBROIDERY_EXCLUDE_RE.test(text)
    ) {
      continue;
    }
    base = t;
    break;
  }

  if (!base && EMBROIDERY_EXCLUDE_RE.test(text)) {
    base = SHOP_TITLE_THEMES.find((t) => t.key === 'embroidery-diy') || {
      key: 'embroidery-diy', zh: '刺绣材料包', en: 'Embroidery DIY', shopEn: 'NeedleBloom Studio', shopZh: '绣意工坊',
    };
  }

  if (!base) {
    try {
      const cat = autoCategorize(text, '');
      if (cat && cat.l2 && cat.l2 !== '未分类' && cat.l2 !== '默认') {
        base = {
          key: `cat-${cat.l1}-${cat.l2}`,
          zh: cat.l2,
          en: categoryToShopEnglish(cat.l2),
        };
      }
    } catch (e) { /* ignore */ }
  }

  if (!base) {
    base = {
      key: 'uncategorized',
      zh: '未识别品类',
      en: 'Unsorted Finds',
      shopEn: 'Found & Gathered',
      shopZh: '拾集精选铺',
    };
  }

  const material = inferMaterialFromTitle(text, base.key);
  return {
    key: `${base.key}__${material.key}`,
    baseKey: base.key,
    zh: base.zh,
    en: base.en,
    shopEn: base.shopEn,
    shopZh: base.shopZh,
    materialKey: material.key,
    materialZh: material.zh,
    materialEn: material.en,
    matched: base.key !== 'uncategorized',
  };
}

function shopThemeOfItem(it) {
  if (it && it.shop_theme_key && it.shop_theme_zh) {
    const parts = String(it.shop_theme_key).split('__');
    return {
      key: it.shop_theme_key,
      baseKey: parts[0] || it.shop_theme_key,
      zh: it.shop_theme_zh,
      en: it.shop_theme_en || supplierToShopEnglish(it.shop_theme_zh),
      shopEn: it.shop_theme_shop_en,
      shopZh: it.shop_theme_shop_zh,
      materialKey: it.shop_material_key || parts[1] || 'mixed',
      materialZh: it.shop_material_zh || '',
      materialEn: it.shop_material_en || '',
      matched: !String(it.shop_theme_key).startsWith('uncategorized'),
    };
  }
  return inferShopThemeFromTitle(it && it.title);
}

function hasChineseChars(s) {
  return /[\u4e00-\u9fff]/.test(String(s || ''));
}

const SUPPLIER_SHOP_PREFIXES = [
  'Lumen', 'Glimmer', 'Nest', 'Harbor', 'Cedar', 'Aurora', 'Velvet', 'Pine',
  'Copper', 'Silk', 'Amber', 'Willow', 'Coral', 'Moss', 'Ivory', 'Ember',
];

/** Stable English brand for a Chinese (or mixed) supplier label — never keeps 汉字. */
function englishBrandFromLabel(label, sampleTitles) {
  const titles = Array.isArray(sampleTitles) ? sampleTitles.filter(Boolean) : [];
  if (titles.length) {
    const theme = inferShopThemeFromTitle(titles[0]);
    const designed = designShopName(theme, 1, 1, titles);
    if (designed.nameEn && !hasChineseChars(designed.nameEn)) return designed.nameEn;
  }
  const key = String(label || 'supply');
  const h = Math.abs(hashStr(key));
  return `${SUPPLIER_SHOP_PREFIXES[h % SUPPLIER_SHOP_PREFIXES.length]} ${SHOP_NAME_SUFFIXES[(h >> 3) % SHOP_NAME_SUFFIXES.length]}`;
}

/** English-ish shop label from supplier name (legacy helper). */
function supplierToShopEnglish(labelZh) {
  if (!labelZh || labelZh === '未标注供应链' || labelZh === '未识别品类') return 'Unsorted Finds';
  if (/^[A-Za-z0-9 .,&'/-]+$/.test(labelZh)) {
    return /shop|studio|store|supply/i.test(labelZh) ? labelZh : `${labelZh} Shop`;
  }
  const map = {
    '圣诞装饰': 'Christmas Decor',
    '万圣节装饰': 'Halloween Decor',
    '项链吊坠': 'Necklace & Pendant',
    '耳环耳钉': 'Earrings',
    '手链戒指': 'Bracelet & Ring',
    '钥匙扣挂件': 'Keychain Charms',
    '墙饰挂画': 'Wall Decor',
    '家纺布艺': 'Home Textiles',
    '餐饮厨具': 'Kitchen & Dining',
    '庭院户外': 'Garden & Outdoor',
    '宠物用品': 'Pet Goods',
    '包袋钱包': 'Bags & Wallets',
    '服装配饰': 'Apparel',
    '手机配件': 'Phone Accessories',
    '办公文具': 'Stationery',
    '派对礼品': 'Party & Gifts',
    '玩具游戏': 'Toys & Games',
    '美妆个护': 'Beauty & Care',
    '汽摩用品': 'Auto Accessories',
    '珠宝手表': 'Jewelry & Watches',
    '家居装饰': 'Home Decor',
  };
  if (map[labelZh]) return map[labelZh];
  // Never surface Chinese factory names as the Etsy English shop title.
  if (hasChineseChars(labelZh)) return englishBrandFromLabel(labelZh);
  const short = labelZh.length > 18 ? `${labelZh.slice(0, 16)}…` : labelZh;
  return `${short} Shop`;
}

/** Public-facing English shop title (storefront / PDF). Respects user-edited names. */
function displayShopNameEn(shop) {
  if (shop && shop.nameCustom && shop.nameEn) {
    const custom = String(shop.nameEn).trim();
    if (custom) return custom;
  }
  const raw = String((shop && (shop.nameEn || shop.themeEn)) || 'Handmade Shop');
  if (!hasChineseChars(raw)) return raw.replace(/\s+Shop\s+(\d+)$/i, ' $1').trim();
  const titles = [];
  try {
    (shop.itemIndexes || []).slice(0, 8).forEach((idx) => {
      const it = parsedItems[idx];
      if (it && it.title) titles.push(it.title);
    });
  } catch (e) { /* ignore */ }
  const base = englishBrandFromLabel(shop.supplier || shop.nameZh || shop.themeZh || raw, titles);
  if (shop.parts > 1 && shop.part) return `${base} ${shop.part}`;
  return base;
}

function shopCustomNameKey(shop) {
  if (!shop) return '';
  if (shop.supplier) return `sup:${shop.supplier}:${shop.part || 1}`;
  if (shop.themeKey) return `theme:${shop.themeKey}:${shop.part || 1}`;
  return `id:${shop.id}`;
}

/** Rename one planned shop; persists across re-plan when the same supplier/theme part remains. */
function renameShop(shopId, newName) {
  const shop = getShopById(shopId);
  if (!shop) return toast('店铺不存在', 'warn');
  let name = String(newName == null ? '' : newName).trim().replace(/\s+/g, ' ');
  if (!name) return toast('店名不能为空', 'warn');
  if (name.length > 60) name = name.slice(0, 60);
  shop.nameEn = name;
  shop.nameCustom = true;
  (shop.itemIndexes || []).forEach((idx) => {
    const it = parsedItems[idx];
    if (it) {
      it.shop_name_en = name;
      it.shop_name = shop.nameZh || name;
    }
  });
  saveShopPlan();
  try { saveItems(true); } catch (e) {}
  renderShopPlanList();
  renderPages();
  toast(`店名已改为「${name}」`, 'ok', 2600);
  return name;
}

function categoryToShopEnglish(labelZh) {
  return supplierToShopEnglish(labelZh);
}

function craftToShopEnglish(craft) {
  return supplierToShopEnglish(craft);
}

function shopSlug(label, part) {
  const raw = String(label || 'theme');
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'theme';
  // Include a short hash so truncated keys cannot collide across themes.
  const h = Math.abs(hashStr(raw)).toString(36).slice(0, 4);
  return `shop-${base}-${h}-${part}`;
}

/**
 * Split catalog by product theme, but never mix supply chains in one shop.
 * Bucket key = theme + supplier.
 */
function groupItemsIntoShopsByTitleTheme(items, maxPerShop) {
  // Always hard-cap at SHOP_MAX_PRODUCTS — never allow a larger shop.
  const max = Math.min(SHOP_MAX_PRODUCTS, Math.max(1, Number(maxPerShop) || SHOP_MAX_PRODUCTS));
  const groups = new Map();
  (items || []).forEach((it, idx) => {
    const theme = shopThemeOfItem(it);
    let sup = '';
    try { sup = supplierOfItem(it); } catch (e) { sup = ''; }
    if (!sup || isJunkSupplierLabel(sup)) sup = '未标注供应链';
    const bucketKey = `${theme.key}@@${sup}`;
    if (!groups.has(bucketKey)) groups.set(bucketKey, { theme, supplier: sup, list: [] });
    groups.get(bucketKey).list.push({ it, idx });
  });

  const keys = [...groups.keys()].sort((a, b) => {
    const ga = groups.get(a);
    const gb = groups.get(b);
    if (ga.theme.key === 'uncategorized' && gb.theme.key !== 'uncategorized') return 1;
    if (gb.theme.key === 'uncategorized' && ga.theme.key !== 'uncategorized') return -1;
    if (ga.supplier === '未标注供应链' && gb.supplier !== '未标注供应链') return 1;
    if (gb.supplier === '未标注供应链' && ga.supplier !== '未标注供应链') return -1;
    return gb.list.length - ga.list.length
      || ga.theme.zh.localeCompare(gb.theme.zh, 'zh')
      || ga.supplier.localeCompare(gb.supplier, 'zh');
  });

  const shops = [];
  keys.forEach((key) => {
    const { theme, supplier: supplierName, list: raw } = groups.get(key);
    const list = raw.slice().sort((a, b) => {
      const ca = `${a.it.categoryL1 || ''}|${a.it.categoryL2 || ''}`;
      const cb = `${b.it.categoryL1 || ''}|${b.it.categoryL2 || ''}`;
      const cCmp = ca.localeCompare(cb, 'zh');
      if (cCmp) return cCmp;
      return num(a.it._seq, a.idx) - num(b.it._seq, b.idx);
    });
    const parts = Math.max(1, Math.ceil(list.length / max));
    const shortSup = supplierName === '未标注供应链'
      ? ''
      : (shortSupplierLabel(supplierName) || supplierName);
    for (let p = 0; p < parts; p += 1) {
      const slice = list.slice(p * max, (p + 1) * max);
      const part = p + 1;
      const designed = designShopName(
        theme,
        part,
        parts,
        slice.map(({ it }) => it && it.title).filter(Boolean),
      );
      // Keep English shop name niche-based; pin supplier on the shop record so UI/PDF never mix chains.
      let nameEn = designed.nameEn;
      let nameZh = designed.nameZh;
      if (shortSup) {
        nameZh = parts > 1
          ? `${shortSup} · ${theme.zh} · ${part}/${parts}`
          : `${shortSup} · ${theme.zh}`;
      }
      shops.push({
        id: shopSlug(`${theme.key || theme.zh}-${supplierName}`, part),
        themeKey: `${theme.key}__${supplierName}`,
        themeZh: theme.zh,
        themeEn: theme.en || supplierToShopEnglish(theme.zh),
        materialKey: theme.materialKey || 'mixed',
        materialZh: theme.materialZh || '',
        materialEn: theme.materialEn || '',
        supplier: supplierName === '未标注供应链' ? '' : supplierName,
        categoryKey: theme.key,
        categoryL1: theme.zh,
        categoryL2: theme.materialZh || theme.zh,
        craft: theme.zh,
        part,
        parts,
        nameEn,
        nameZh,
        count: slice.length,
        itemSeqs: slice.map(({ it, idx }) => (it._seq != null ? it._seq : `idx:${idx}`)),
        itemIndexes: slice.map(({ idx }) => idx),
      });
    }
  });
  return shops;
}

/**
 * Split catalog into Etsy shops by supply-chain / factory name.
 * Same supplier → same shop family; auto-split every SHOP_MAX_PRODUCTS (100).
 */
function groupItemsIntoShopsBySupplier(items, maxPerShop) {
  const max = Math.min(SHOP_MAX_PRODUCTS, Math.max(1, Number(maxPerShop) || SHOP_MAX_PRODUCTS));
  const groups = new Map();
  (items || []).forEach((it, idx) => {
    let s = '';
    try { s = supplierOfItem(it); } catch (e) { s = ''; }
    if (!s || s === '未标注供应链' || isJunkSupplierLabel(s)) s = '未标注供应链';
    if (!groups.has(s)) groups.set(s, []);
    groups.get(s).push({ it, idx });
  });

  const keys = [...groups.keys()].sort((a, b) => {
    if (a === '未标注供应链') return 1;
    if (b === '未标注供应链') return -1;
    return groups.get(b).length - groups.get(a).length
      || a.localeCompare(b, 'zh');
  });

  const shops = [];
  keys.forEach((supplierName) => {
    const raw = groups.get(supplierName) || [];
    const list = raw.slice().sort((a, b) => {
      const ca = `${a.it.categoryL1 || ''}|${a.it.categoryL2 || ''}`;
      const cb = `${b.it.categoryL1 || ''}|${b.it.categoryL2 || ''}`;
      const cCmp = ca.localeCompare(cb, 'zh');
      if (cCmp) return cCmp;
      const ta = String(a.it.title || '');
      const tb = String(b.it.title || '');
      const tCmp = ta.localeCompare(tb, 'zh');
      if (tCmp) return tCmp;
      return num(a.it._seq, a.idx) - num(b.it._seq, b.idx);
    });
    const parts = Math.max(1, Math.ceil(list.length / max));
    const shortZh = supplierName === '未标注供应链'
      ? '未标注供应商'
      : (shortSupplierLabel(supplierName) || supplierName);
    for (let p = 0; p < parts; p += 1) {
      const slice = list.slice(p * max, (p + 1) * max);
      const part = p + 1;
      const sampleTitles = slice.map(({ it }) => it && it.title).filter(Boolean);
      const enBase = supplierName === '未标注供应链'
        ? 'Unsorted Supply'
        : englishBrandFromLabel(shortZh, sampleTitles);
      // Etsy-facing title must be English-only; keep Chinese only in internal nameZh.
      const nameEn = parts > 1 ? `${enBase} ${part}` : enBase;
      const nameZh = parts > 1 ? `${shortZh} · ${part}/${parts}` : shortZh;
      const themeHint = inferShopThemeFromTitle(sampleTitles[0] || '');
      shops.push({
        id: shopSlug(`supplier-${supplierName}`, part),
        themeKey: `supplier__${supplierName}`,
        themeZh: shortZh,
        themeEn: enBase,
        materialKey: themeHint.materialKey || 'mixed',
        materialZh: themeHint.materialZh || '',
        materialEn: themeHint.materialEn || '',
        supplier: supplierName === '未标注供应链' ? '' : supplierName,
        categoryKey: `supplier__${supplierName}`,
        categoryL1: shortZh,
        categoryL2: shortZh,
        craft: shortZh,
        groupBy: 'supplier',
        part,
        parts,
        nameEn,
        nameZh,
        count: slice.length,
        itemSeqs: slice.map(({ it, idx }) => (it._seq != null ? it._seq : `idx:${idx}`)),
        itemIndexes: slice.map(({ idx }) => idx),
      });
    }
  });
  return shops;
}

/** @deprecated alias */
function groupItemsIntoShopsByCategory(items, maxPerShop) {
  return groupItemsIntoShopsByTitleTheme(items, maxPerShop);
}

/** @deprecated alias */
function groupItemsIntoShopsByCraft(items, maxPerShop) {
  return groupItemsIntoShopsByTitleTheme(items, maxPerShop);
}

function shopCategoryOfItem(it) {
  const t = shopThemeOfItem(it);
  return { key: t.key, labelZh: t.zh, l1: t.zh, l2: t.zh };
}

function saveShopPlan() {
  try { localStorage.setItem(LS_SHOP_PLAN, JSON.stringify(shopPlan)); } catch (e) {}
}

function loadShopPlan() {
  try {
    const raw = localStorage.getItem(LS_SHOP_PLAN);
    if (!raw) return;
    const next = JSON.parse(raw);
    if (next && Array.isArray(next.shops)) {
      shopPlan = Object.assign(
        { version: 5, maxPerShop: SHOP_MAX_PRODUCTS, groupBy: 'theme', builtAt: '', shops: [] },
        next,
        { maxPerShop: SHOP_MAX_PRODUCTS },
      );
      if (shopPlan.groupBy !== 'supplier' && shopPlan.groupBy !== 'theme') {
        shopPlan.groupBy = 'theme';
      }
    }
  } catch (e) {}
}

function shopPlanExceedsCap(plan) {
  const max = SHOP_MAX_PRODUCTS;
  const shops = (plan && plan.shops) || [];
  if (!shops.length && parsedItems.length) return true;
  if (Number(plan && plan.maxPerShop) !== max) return true;
  return shops.some((s) => {
    const n = Math.max(
      Number(s.count || 0),
      Array.isArray(s.itemIndexes) ? s.itemIndexes.length : 0,
      Array.isArray(s.itemSeqs) ? s.itemSeqs.length : 0,
    );
    return n > max;
  });
}

function rebuildShopPlan(opts) {
  opts = opts || {};
  enrichCraftFromHubSupply();
  enrichSupplierFromHubSupply();
  normalizeItemCategories();
  const groupBy = opts.groupBy === 'supplier'
    ? 'supplier'
    : (opts.groupBy === 'theme' ? 'theme' : (shopPlan.groupBy === 'supplier' ? 'supplier' : 'theme'));
  // Keep manually edited shop names across re-plans.
  const prevCustom = new Map();
  (shopPlan.shops || []).forEach((s) => {
    if (!s || !s.nameCustom || !s.nameEn) return;
    prevCustom.set(s.id, String(s.nameEn).trim());
    prevCustom.set(shopCustomNameKey(s), String(s.nameEn).trim());
  });
  // Analyze each title into product niche + material (used by theme mode / cover labels).
  parsedItems.forEach((it) => {
    const theme = inferShopThemeFromTitle(it && it.title);
    it.shop_theme_key = theme.key;
    it.shop_theme_zh = theme.zh;
    it.shop_theme_en = theme.en;
    it.shop_theme_shop_en = theme.shopEn || '';
    it.shop_theme_shop_zh = theme.shopZh || '';
    it.shop_material_key = theme.materialKey || 'mixed';
    it.shop_material_zh = theme.materialZh || '';
    it.shop_material_en = theme.materialEn || '';
  });
  const max = SHOP_MAX_PRODUCTS; // fixed 100 / shop
  let shops = groupBy === 'supplier'
    ? groupItemsIntoShopsBySupplier(parsedItems, max)
    : groupItemsIntoShopsByTitleTheme(parsedItems, max);
  // Safety: never persist a shop over the hard cap.
  shops = shops.map((shop) => {
    const idxs = (shop.itemIndexes || []).slice(0, max);
    const custom = prevCustom.get(shop.id) || prevCustom.get(shopCustomNameKey(shop));
    return Object.assign({}, shop, {
      itemIndexes: idxs,
      itemSeqs: idxs.map((idx) => {
        const it = parsedItems[idx];
        return it && it._seq != null ? it._seq : `idx:${idx}`;
      }),
      count: idxs.length,
      groupBy,
      nameEn: custom || shop.nameEn,
      nameCustom: !!custom,
    });
  }).filter((s) => s.count > 0);

  // Persist shop assignment onto items for export stability.
  parsedItems.forEach((it) => {
    delete it.shop_id;
    delete it.shop_name;
    delete it.shop_name_en;
  });
  shops.forEach((shop) => {
    (shop.itemIndexes || []).forEach((idx) => {
      const it = parsedItems[idx];
      if (!it) return;
      it.shop_theme_key = shop.themeKey || it.shop_theme_key;
      it.shop_theme_zh = shop.themeZh || it.shop_theme_zh;
      it.shop_theme_en = shop.themeEn || it.shop_theme_en;
      if (shop.materialKey) it.shop_material_key = shop.materialKey;
      if (shop.materialZh) it.shop_material_zh = shop.materialZh;
      if (shop.materialEn) it.shop_material_en = shop.materialEn;
      it.shop_id = shop.id;
      it.shop_name = shop.nameZh;
      it.shop_name_en = shop.nameEn;
    });
  });
  shopPlan = {
    version: 5,
    maxPerShop: max,
    groupBy,
    builtAt: new Date().toISOString(),
    // Keep itemIndexes so render/PDF can enforce the 100 cap reliably.
    shops: shops.map((shop) => Object.assign({}, shop, {
      itemIndexes: (shop.itemIndexes || []).slice(0, max),
      count: Math.min(max, (shop.itemIndexes || []).length || shop.count || 0),
    })),
  };
  saveShopPlan();
  try { saveItems(true); } catch (e) {}
  return shopPlan;
}

function loadHubSupplyRows() {
  try {
    const raw = localStorage.getItem('csh-static-hub-v1');
    if (!raw) return [];
    const state = JSON.parse(raw);
    return Array.isArray(state.supply) ? state.supply : [];
  } catch (e) {
    return [];
  }
}

/** Pull craft from Hub supply localStorage when Catalog items lack it. */
function enrichCraftFromHubSupply() {
  const supply = loadHubSupplyRows();
  if (!supply.length) return 0;
  const byHub = new Map();
  const byLink = new Map();
  supply.forEach((p) => {
    const craft = normalizeCraftName(p.craft);
    const hubId = String(p.product_id || p.id || '').trim();
    const link = String(p.link1688 || p.product_url || '').trim().toLowerCase();
    if (hubId) byHub.set(hubId, craft);
    if (link) byLink.set(link, craft);
  });
  let n = 0;
  parsedItems.forEach((it) => {
    if (it.craft && normalizeCraftName(it.craft) !== '未标注工艺') return;
    const hubId = String(it.hub_product_id || '').trim();
    const link = String(it.link1688 || '').trim().toLowerCase();
    const craft = (hubId && byHub.get(hubId)) || (link && byLink.get(link)) || '';
    if (craft && craft !== '未标注工艺') {
      it.craft = craft;
      n += 1;
    } else if (!it.craft) {
      it.craft = '未标注工艺';
    }
  });
  return n;
}

/** Pull supplier / supply-chain name from Hub supply when Catalog items lack it. */
function enrichSupplierFromHubSupply() {
  const supply = loadHubSupplyRows();
  if (!supply.length) return 0;
  const byHub = new Map();
  const byLink = new Map();
  supply.forEach((p) => {
    const supplier = normalizeSupplierName(p.shop || p.supplier_name || p.supplier || p.vendor || '');
    const hubId = String(p.product_id || p.id || '').trim();
    const link = String(p.link1688 || p.product_url || '').trim().toLowerCase();
    if (hubId) byHub.set(hubId, supplier);
    if (link) byLink.set(link, supplier);
  });
  let n = 0;
  parsedItems.forEach((it) => {
    const cur = supplierOfItem(it);
    if (cur !== '未标注供应链') return;
    const hubId = String(it.hub_product_id || '').trim();
    const link = String(it.link1688 || '').trim().toLowerCase();
    const supplier = (hubId && byHub.get(hubId)) || (link && byLink.get(link)) || '';
    if (supplier && supplier !== '未标注供应链') {
      it.supplier = supplier;
      n += 1;
    } else if (!it.supplier) {
      it.supplier = '未标注供应链';
    }
  });
  return n;
}

function getShopById(id) {
  return (shopPlan.shops || []).find((s) => s.id === id) || null;
}

function resolveShopItemIndexes(shop) {
  if (!shop) return [];
  if (Array.isArray(shop.itemIndexes) && shop.itemIndexes.length) {
    return shop.itemIndexes
      .map((i) => Number(i))
      .filter((i) => Number.isInteger(i) && i >= 0 && i < parsedItems.length)
      .slice(0, SHOP_MAX_PRODUCTS);
  }
  const set = new Set((shop.itemSeqs || []).map((x) => String(x)));
  const id = shop.id;
  const out = [];
  for (let idx = 0; idx < parsedItems.length; idx += 1) {
    const it = parsedItems[idx];
    if (!it) continue;
    const key = it._seq != null ? String(it._seq) : `idx:${idx}`;
    if (set.has(key) || (id && it.shop_id === id)) {
      out.push(idx);
      if (out.length >= SHOP_MAX_PRODUCTS) break;
    }
  }
  return out;
}

function itemsForShop(shop) {
  return resolveShopItemIndexes(shop).map((i) => parsedItems[i]).filter(Boolean);
}

function setCatalogViewMode(mode) {
  if (mode === 'shops') catalogViewMode = 'shops';
  else if (mode === 'suppliers') catalogViewMode = 'suppliers';
  else if (mode === 'sku') catalogViewMode = 'sku';
  else catalogViewMode = 'category';
  const label = $cpro('sidebarModeLabel');
  const catList = $cpro('categoryList');
  const shopList = $cpro('shopPlanList');
  const supplierList = $cpro('supplierPlanList');
  const skuSide = $cpro('skuSideList');
  const editBtn = $cpro('catEditBtn');
  if (label) {
    label.textContent = catalogViewMode === 'shops'
      ? '🏬 Etsy 店铺规划'
      : (catalogViewMode === 'suppliers'
        ? '🏪 供应商目录'
        : (catalogViewMode === 'sku' ? '📋 SKU 产品表' : '📁 产品类目'));
  }
  if (catList) catList.style.display = catalogViewMode === 'category' ? '' : 'none';
  if (shopList) shopList.style.display = catalogViewMode === 'shops' ? '' : 'none';
  if (supplierList) supplierList.style.display = catalogViewMode === 'suppliers' ? '' : 'none';
  if (skuSide) skuSide.style.display = catalogViewMode === 'sku' ? '' : 'none';
  if (editBtn) editBtn.style.display = catalogViewMode === 'category' ? '' : 'none';
  if (catalogViewMode === 'shops') {
    if (!shopPlan.shops.length || shopPlanExceedsCap(shopPlan)) {
      rebuildShopPlan({ groupBy: shopPlan.groupBy === 'supplier' ? 'supplier' : 'theme' });
    }
    renderShopPlanList();
  } else if (catalogViewMode === 'suppliers') {
    try { scrubJunkImportLabels(parsedItems); } catch (e) {}
    renderSupplierDirectory();
  } else if (catalogViewMode === 'sku') {
    renderSkuSide();
  } else {
    renderCategories();
  }
  renderPages();
  try { $cpro('sidebar').classList.remove('open'); $cpro('drawerMask').classList.remove('show'); } catch (e) {}
}

/** Short label for long address-style factory names (full name stays in title). */
function shortSupplierLabel(name) {
  const s = String(name || '').trim();
  if (!s) return s;
  if (s === '__unlabeled__') return '未标注供应商';
  // "金华市金东区宸赫饰品厂" → take text after the last 省/市/区/县 → "宸赫饰品厂"
  const regionMarks = ['区', '县', '市', '省'];
  let cut = -1;
  for (let i = 0; i < regionMarks.length; i += 1) {
    const at = s.lastIndexOf(regionMarks[i]);
    if (at > cut) cut = at;
  }
  if (cut >= 0 && cut < s.length - 1) {
    const rest = s.slice(cut + 1).trim();
    if (rest.length >= 2 && rest.length < s.length) return rest;
  }
  const factory = s.match(/([\u4e00-\u9fffA-Za-z0-9]{2,8}(?:饰品厂|工艺厂|制品厂|加工厂|工厂))$/);
  if (factory && factory[1] && factory[1].length < s.length) return factory[1];
  if (s.length > 14) return `…${s.slice(-12)}`;
  return s;
}

function openSupplierDirectory() {
  if (!parsedItems.length) return toast('请先导入或同步产品到画册', 'warn');
  const cleaned = scrubJunkImportLabels(parsedItems);
  if (cleaned) {
    try { saveItems(true); saveTree(); } catch (e) {}
  }
  currentSupplier = 'all';
  supplierDirExpanded = false;
  setCatalogViewMode('suppliers');
  const paste = $cpro('pasteZone');
  const preview = $cpro('preview');
  if (paste) paste.style.display = 'none';
  if (preview) preview.style.display = 'block';
  const { rows } = collectSupplierStats();
  toast(rows.length ? `供应商目录：${rows.length} 家供应链（默认收起，点展开查看）` : '暂无有效供应商名（请用供应商厂名命名 Excel 后重新导入）', rows.length ? 'ok' : 'warn', 4200);
}

function toggleSupplierDirectoryRail() {
  supplierDirExpanded = !supplierDirExpanded;
  renderSupplierDirectory();
}

function switchSupplier(name) {
  currentSupplier = name || 'all';
  // Keep the rail collapsed after pick so long factory names stay tucked away.
  supplierDirExpanded = false;
  renderSupplierDirectory();
  renderPages();
  try { $cpro('sidebar').classList.remove('open'); $cpro('drawerMask').classList.remove('show'); } catch (e) {}
}

/** Write the same weightKg onto every SKU of one supplier (or unlabeled). */
function bulkSetSupplierWeight(supplierKey, weightKg, opts) {
  opts = opts || {};
  const kg = num(weightKg, 0);
  if (!(kg > 0)) return toast('请输入大于 0 的重量（kg）', 'warn');
  const key = supplierKey == null || supplierKey === '' ? currentSupplier : supplierKey;
  if (!key || key === 'all') {
    return toast('请先在供应商目录中选择一家供应链', 'warn');
  }
  const matches = [];
  parsedItems.forEach((it) => {
    if (!it) return;
    const s = supplierOfItem(it);
    if (key === '__unlabeled__') {
      if (s && s !== '未标注供应链' && !isJunkSupplierLabel(s)) return;
    } else if (s !== key) {
      return;
    }
    matches.push(it);
  });
  if (!matches.length) return toast('该供应商下没有商品', 'warn');

  pushUndo(`统一重量 ${kg}kg`);
  matches.forEach((it) => {
    it.weightKg = kg;
    if (!(Array.isArray(it.dimsCm) && it.dimsCm.length === 3)) {
      it.volumeCm3 = Math.max(50, kg * 1000 / 0.3);
    } else {
      const d = it.dimsCm;
      it.volumeCm3 = num(d[0]) * num(d[1]) * num(d[2]);
    }
  });

  // Shipping must follow the new weight. Default catalog channels are "fixed"
  // (ignore item.weightKg), so bulk weight would otherwise leave 运费/报价 unchanged.
  try {
    ensureShippingChannels(APP_CFG);
    if (!APP_CFG.supplierWeights || typeof APP_CFG.supplierWeights !== 'object') {
      APP_CFG.supplierWeights = {};
    }
    const channelKey = key === '__unlabeled__' ? '_default' : key;
    if (channelKey !== '_default') {
      APP_CFG.supplierWeights[channelKey] = kg;
    }
    if (!APP_CFG.shippingChannels[channelKey]) {
      const base = cloneShipChannel(APP_CFG.shippingChannels._default);
      base.label = channelKey === '_default'
        ? '默认通道'
        : (shortSupplierLabel(channelKey) || channelKey);
      APP_CFG.shippingChannels[channelKey] = base;
    }
    const ch = APP_CFG.shippingChannels[channelKey];
    ch.defaultWeightKg = kg;
    if (opts.alsoFixed) {
      ch.weightMode = 'fixed';
      ch.forceWeightKg = kg;
    } else {
      // Prefer per-item billing after writing SKU weights, so Dropship/运费重算.
      ch.weightMode = 'item';
      ch.forceWeightKg = kg;
    }
    if (channelKey === '_default') {
      APP_CFG.defaultWeightKg = kg;
      APP_CFG.forceShippingWeightKg = ch.weightMode === 'fixed' ? kg : 0;
    }
    ensureShippingChannels(APP_CFG);
    const cfgOk = saveCfg(false);
    if (!cfgOk) {
      // Still try the compact ship store alone.
      saveShipChannels(false);
    }
  } catch (e) {
    toast('重量通道写入失败，请重试', 'err', 4000);
  }

  saveItems(true);
  renderPages();
  try { renderConfigPanel(); } catch (e) {}
  const modeHint = opts.alsoFixed ? '固定计重' : '按单品重量计运费';
  toast(`已将「${key === '__unlabeled__' ? '未标注供应商' : shortSupplierLabel(key)}」${matches.length} 款统一设为 ${kg} kg，并按${modeHint}重算运费/报价`, 'ok', 4800);
  return matches.length;
}

function applySupplierBulkWeightFromInput(inputId, alsoFixed) {
  const el = $cpro(inputId) || document.getElementById(inputId);
  const kg = el ? parseFloat(el.value) : NaN;
  return bulkSetSupplierWeight(currentSupplier, kg, { alsoFixed: !!alsoFixed });
}

function applyCfgChannelBulkWeight() {
  const el = document.getElementById('cfgBulkWeightKg');
  const kg = el ? parseFloat(el.value) : NaN;
  const ch = getShippingChannel(uiShipChannelKey);
  // Match the open channel's mode: fixed → rewrite force kg; item → write SKU weights.
  const alsoFixed = ch && ch.weightMode !== 'item';
  return bulkSetSupplierWeight(uiShipChannelKey, kg, { alsoFixed });
}

function applyNamedSupplierBulkWeight(supplierKey, inputId, alsoFixed) {
  const el = document.getElementById(inputId);
  const kg = el ? parseFloat(el.value) : NaN;
  return bulkSetSupplierWeight(supplierKey, kg, { alsoFixed: !!alsoFixed });
}

function renderSupplierDirectory() {
  const host = $cpro('supplierPlanList');
  const totalEl = $cpro('totalCount');
  if (!host) return;
  const { rows, unlabeled, total } = collectSupplierStats();
  const currentLabel = currentSupplier === 'all'
    ? '全部供应商'
    : (currentSupplier === '__unlabeled__' ? '未标注供应商' : shortSupplierLabel(currentSupplier));
  const currentTitle = currentSupplier === 'all' || currentSupplier === '__unlabeled__'
    ? currentLabel
    : currentSupplier;

  let html = `<button type="button" class="shop-plan-item supplier-rail-toggle ${supplierDirExpanded ? 'is-open' : ''}" onclick="toggleSupplierDirectoryRail()" title="展开 / 收起供应链列表">
    <span class="shop-plan-name">
      <strong>${supplierDirExpanded ? '▼ 收起供应链' : '▶ 展开供应链'}</strong>
      <small>${rows.length} 家 · ${total} 款</small>
    </span>
  </button>`;
  html += `<button type="button" class="shop-plan-item supplier-rail-current ${currentSupplier !== 'all' ? 'active' : ''}" onclick="switchSupplier('all')" title="${esc(currentTitle)}">
    <span class="shop-plan-name">
      <strong>当前：${esc(currentLabel)}</strong>
      <small>${currentSupplier === 'all' ? '点击展开后可选其它厂' : '点击回到全部'}</small>
    </span>
  </button>`;

  html += `<button type="button" class="shop-plan-rebuild" onclick="planSupplierShops()" title="按供应商拆店，每店最多 ${SHOP_MAX_PRODUCTS} 款">按供应商规划店铺（${SHOP_MAX_PRODUCTS}/店）</button>`;

  if (!supplierDirExpanded) {
    host.innerHTML = html;
    if (totalEl) totalEl.textContent = `${rows.length} 家 · ${total} 款`;
    return;
  }

  html += `<div class="supplier-rail-panel">`;
  if (!rows.length) {
    html += `<div class="shop-plan-hint">还没有可点的供应商。请用「1688采购助手 全店导出_厂名」或直接用厂名命名 Excel 后重新导入（会自动去掉前缀，保留后面的供应商名）。</div>`;
  }
  html += `<button type="button" class="shop-plan-item ${currentSupplier === 'all' ? 'active' : ''}" onclick="switchSupplier('all')">
    <span class="shop-plan-name"><strong>全部供应商</strong><small>${rows.length} 家 · ${total} 款</small></span>
  </button>`;
  html += rows.map((r) => {
    const short = shortSupplierLabel(r.name);
    const showShort = short !== r.name;
    const shopN = Math.max(1, Math.ceil(Number(r.count || 0) / SHOP_MAX_PRODUCTS));
    return `<div class="supplier-rail-row ${currentSupplier === r.name ? 'is-active' : ''}">
      <button type="button" class="shop-plan-item ${currentSupplier === r.name ? 'active' : ''}" onclick="switchSupplier(${A(r.name)})" title="${esc(r.name)}">
        <span class="shop-plan-name">
          <strong>${esc(short)}</strong>
          ${showShort ? `<small class="supplier-full-name">${esc(r.name)}</small>` : ''}
          <small>${r.count} 款 · 约 ${shopN} 店</small>
        </span>
      </button>
      <button type="button" class="supplier-shop-plan-btn" title="为本供应链规划店铺（每店 ${SHOP_MAX_PRODUCTS} 款）"
        onclick="event.stopPropagation(); planOneSupplierShops(${A(r.name)})">店铺规划</button>
    </div>`;
  }).join('');
  if (unlabeled > 0) {
    const shopN = Math.max(1, Math.ceil(Number(unlabeled) / SHOP_MAX_PRODUCTS));
    html += `<div class="supplier-rail-row ${currentSupplier === '__unlabeled__' ? 'is-active' : ''}">
      <button type="button" class="shop-plan-item ${currentSupplier === '__unlabeled__' ? 'active' : ''}" onclick="switchSupplier('__unlabeled__')">
        <span class="shop-plan-name"><strong>未标注供应商</strong><small>${unlabeled} 款 · 约 ${shopN} 店</small></span>
      </button>
      <button type="button" class="supplier-shop-plan-btn" title="为未标注商品规划店铺"
        onclick="event.stopPropagation(); planOneSupplierShops('__unlabeled__')">店铺规划</button>
    </div>`;
  }
  html += `<div class="shop-plan-hint">供应商店铺规划：同一供应链不混店，超过 <strong>${SHOP_MAX_PRODUCTS}</strong> 款自动拆店。</div>
  <button type="button" class="shop-plan-rebuild" onclick="planSupplierShops()">按供应商规划店铺（${SHOP_MAX_PRODUCTS}/店）</button>`;
  html += `</div>`;
  host.innerHTML = html;
  if (totalEl) totalEl.textContent = `${rows.length} 家 · ${total} 款`;
}

function clearShopPlanStorage() {
  try {
    localStorage.removeItem(LS_SHOP_PLAN);
    localStorage.removeItem('b2b_shop_plan_v11');
    localStorage.removeItem('b2b_shop_plan_v10');
    localStorage.removeItem('b2b_shop_plan_v9');
    localStorage.removeItem('b2b_shop_plan_v8');
    localStorage.removeItem('b2b_shop_plan_v7');
    localStorage.removeItem('b2b_shop_plan_v6');
  } catch (e) {}
}

function finishShopPlanAndOpen(plan, toastMsg) {
  const oversized = (plan.shops || []).filter((s) => Number(s.count || 0) > SHOP_MAX_PRODUCTS);
  if (oversized.length) {
    console.error('shop cap failed', oversized);
    return toast(`分店失败：仍有 ${oversized.length} 个店超过 ${SHOP_MAX_PRODUCTS} 款`, 'err', 5000);
  }
  currentShopId = 'all';
  setCatalogViewMode('shops');
  const paste = $cpro('pasteZone');
  const preview = $cpro('preview');
  if (paste) paste.style.display = 'none';
  if (preview) preview.style.display = 'block';
  toast(toastMsg, 'ok', 4500);
}

/** Theme niches, but each shop is locked to one supply chain (no cross-factory mix). */
function planEtsyShops() {
  if (!parsedItems.length) return toast('请先导入或同步产品到画册', 'warn');
  try { scrubJunkImportLabels(parsedItems); } catch (e) {}
  clearShopPlanStorage();
  shopPlan = { version: 5, maxPerShop: SHOP_MAX_PRODUCTS, groupBy: 'theme', builtAt: '', shops: [] };
  const plan = rebuildShopPlan({ maxPerShop: SHOP_MAX_PRODUCTS, groupBy: 'theme' });
  const maxCount = (plan.shops || []).reduce((m, s) => Math.max(m, Number(s.count || 0)), 0);
  const supplierLocked = (plan.shops || []).filter((s) => s.supplier).length;
  finishShopPlanAndOpen(
    plan,
    `已按品类规划 ${plan.shops.length} 店（同店不混供应链 · ${supplierLocked} 店已锁定厂家 · 每店最多 ${SHOP_MAX_PRODUCTS} · 最大 ${maxCount}）`,
  );
}

/** Preview how many shops a supplier-based plan would create (100 / shop). */
function estimateSupplierShopSplits(rows, unlabeled) {
  const max = SHOP_MAX_PRODUCTS;
  let shops = 0;
  let suppliers = 0;
  (rows || []).forEach((r) => {
    const n = Number(r && r.count) || 0;
    if (n <= 0) return;
    suppliers += 1;
    shops += Math.max(1, Math.ceil(n / max));
  });
  if (Number(unlabeled) > 0) {
    suppliers += 1;
    shops += Math.max(1, Math.ceil(Number(unlabeled) / max));
  }
  return { shops, suppliers };
}

/** Supplier-section shop plan: one supply chain per shop family, 100 listings max. */
function planSupplierShops() {
  if (!parsedItems.length) return toast('请先导入或同步产品到画册', 'warn');
  try { scrubJunkImportLabels(parsedItems); } catch (e) {}
  try { enrichSupplierFromHubSupply(); } catch (e) {}
  clearShopPlanStorage();
  shopPlan = { version: 5, maxPerShop: SHOP_MAX_PRODUCTS, groupBy: 'supplier', builtAt: '', shops: [] };
  const plan = rebuildShopPlan({ maxPerShop: SHOP_MAX_PRODUCTS, groupBy: 'supplier' });
  const maxCount = (plan.shops || []).reduce((m, s) => Math.max(m, Number(s.count || 0)), 0);
  const supplierCount = new Set((plan.shops || []).map((s) => s.supplier || s.themeZh)).size;
  finishShopPlanAndOpen(
    plan,
    `已按供应商拆成 ${plan.shops.length} 个店铺（${supplierCount} 家供应链 · 每店最多 ${SHOP_MAX_PRODUCTS} 款 · 最大 ${maxCount} 款）`,
  );
}

function itemsMatchingSupplierKey(supplierKey) {
  const key = supplierKey || '';
  const out = [];
  parsedItems.forEach((it, idx) => {
    if (!it) return;
    const s = supplierOfItem(it);
    if (key === '__unlabeled__') {
      if (s && s !== '未标注供应链' && !isJunkSupplierLabel(s)) return;
    } else if (s !== key) {
      return;
    }
    out.push({ it, idx });
  });
  return out;
}

/** Build 100/shop slices for a single supply chain (absolute parsedItems indexes). */
function buildShopsForOneSupplier(supplierKey, maxPerShop) {
  const max = Math.min(SHOP_MAX_PRODUCTS, Math.max(1, Number(maxPerShop) || SHOP_MAX_PRODUCTS));
  const raw = itemsMatchingSupplierKey(supplierKey);
  if (!raw.length) return [];
  const list = raw.slice().sort((a, b) => {
    const ca = `${a.it.categoryL1 || ''}|${a.it.categoryL2 || ''}`;
    const cb = `${b.it.categoryL1 || ''}|${b.it.categoryL2 || ''}`;
    const cCmp = ca.localeCompare(cb, 'zh');
    if (cCmp) return cCmp;
    const ta = String(a.it.title || '');
    const tb = String(b.it.title || '');
    const tCmp = ta.localeCompare(tb, 'zh');
    if (tCmp) return tCmp;
    return num(a.it._seq, a.idx) - num(b.it._seq, b.idx);
  });
  const supplierName = supplierKey === '__unlabeled__' ? '未标注供应链' : supplierKey;
  const shortZh = supplierName === '未标注供应链'
    ? '未标注供应商'
    : (shortSupplierLabel(supplierName) || supplierName);
  const sampleTitles = list.map(({ it }) => it && it.title).filter(Boolean);
  const enBase = supplierName === '未标注供应链'
    ? 'Unsorted Supply'
    : englishBrandFromLabel(shortZh, sampleTitles);
  const parts = Math.max(1, Math.ceil(list.length / max));
  const shops = [];
  for (let p = 0; p < parts; p += 1) {
    const slice = list.slice(p * max, (p + 1) * max);
    const part = p + 1;
    const nameEn = parts > 1 ? `${enBase} ${part}` : enBase;
    const nameZh = parts > 1 ? `${shortZh} · ${part}/${parts}` : shortZh;
    const themeHint = inferShopThemeFromTitle(sampleTitles[0] || '');
    shops.push({
      id: shopSlug(`supplier-${supplierName}`, part),
      themeKey: `supplier__${supplierName}`,
      themeZh: shortZh,
      themeEn: enBase,
      materialKey: themeHint.materialKey || 'mixed',
      materialZh: themeHint.materialZh || '',
      materialEn: themeHint.materialEn || '',
      supplier: supplierName === '未标注供应链' ? '' : supplierName,
      categoryKey: `supplier__${supplierName}`,
      categoryL1: shortZh,
      categoryL2: shortZh,
      craft: shortZh,
      groupBy: 'supplier',
      part,
      parts,
      nameEn,
      nameZh,
      count: slice.length,
      itemSeqs: slice.map(({ it, idx }) => (it._seq != null ? it._seq : `idx:${idx}`)),
      itemIndexes: slice.map(({ idx }) => idx),
    });
  }
  return shops;
}

function sameSupplierShop(shop, supplierKey) {
  if (!shop) return false;
  if (supplierKey === '__unlabeled__') {
    return !shop.supplier || shop.themeKey === 'supplier__未标注供应链';
  }
  return shop.supplier === supplierKey || shop.themeKey === `supplier__${supplierKey}`;
}

/**
 * Plan shops for ONE supply chain (100/shop), merge into the current supplier plan,
 * and open the first new shop. Keeps other suppliers' shops when already in supplier mode.
 */
function planOneSupplierShops(supplierKey) {
  if (!parsedItems.length) return toast('请先导入或同步产品到画册', 'warn');
  const key = supplierKey || currentSupplier;
  if (!key || key === 'all') return toast('请先选择一家供应链', 'warn');
  try { scrubJunkImportLabels(parsedItems); } catch (e) {}
  try { enrichSupplierFromHubSupply(); } catch (e) {}

  const matches = itemsMatchingSupplierKey(key);
  if (!matches.length) return toast('该供应链下没有商品', 'warn');

  const prevCustom = new Map();
  (shopPlan.shops || []).forEach((s) => {
    if (!s || !s.nameCustom || !s.nameEn) return;
    if (!sameSupplierShop(s, key)) return;
    prevCustom.set(s.id, String(s.nameEn).trim());
    prevCustom.set(shopCustomNameKey(s), String(s.nameEn).trim());
  });

  let newShops = buildShopsForOneSupplier(key, SHOP_MAX_PRODUCTS).map((shop) => {
    const custom = prevCustom.get(shop.id) || prevCustom.get(shopCustomNameKey(shop));
    return Object.assign({}, shop, {
      nameEn: custom || shop.nameEn,
      nameCustom: !!custom,
    });
  });
  if (!newShops.length) return toast('未能生成店铺', 'warn');

  // Start or keep a supplier-mode plan; replace only this supply chain's shops.
  const keepOthers = (shopPlan.groupBy === 'supplier' && Array.isArray(shopPlan.shops))
    ? shopPlan.shops.filter((s) => !sameSupplierShop(s, key))
    : [];
  const merged = keepOthers.concat(newShops);
  shopPlan = {
    version: 5,
    maxPerShop: SHOP_MAX_PRODUCTS,
    groupBy: 'supplier',
    builtAt: new Date().toISOString(),
    shops: merged.map((shop) => Object.assign({}, shop, {
      itemIndexes: (shop.itemIndexes || []).slice(0, SHOP_MAX_PRODUCTS),
      count: Math.min(SHOP_MAX_PRODUCTS, (shop.itemIndexes || []).length || shop.count || 0),
    })),
  };

  // Refresh item shop assignment for this supplier only.
  matches.forEach(({ it }) => {
    delete it.shop_id;
    delete it.shop_name;
    delete it.shop_name_en;
  });
  newShops.forEach((shop) => {
    (shop.itemIndexes || []).forEach((idx) => {
      const it = parsedItems[idx];
      if (!it) return;
      it.shop_id = shop.id;
      it.shop_name = shop.nameZh;
      it.shop_name_en = shop.nameEn;
      it.shop_theme_key = shop.themeKey;
      it.shop_theme_zh = shop.themeZh;
      it.shop_theme_en = shop.themeEn;
    });
  });
  saveShopPlan();
  try { saveItems(true); } catch (e) {}

  currentShopId = newShops[0].id;
  setCatalogViewMode('shops');
  const paste = $cpro('pasteZone');
  const preview = $cpro('preview');
  if (paste) paste.style.display = 'none';
  if (preview) preview.style.display = 'block';
  const label = key === '__unlabeled__' ? '未标注供应商' : shortSupplierLabel(key);
  toast(`「${label}」已规划 ${newShops.length} 个店铺（${matches.length} 款 · 每店最多 ${SHOP_MAX_PRODUCTS}）`, 'ok', 4500);
  return newShops.length;
}

function switchShop(id) {
  currentShopId = id || 'all';
  renderShopPlanList();
  renderPages();
  try { $cpro('sidebar').classList.remove('open'); $cpro('drawerMask').classList.remove('show'); } catch (e) {}
}

function renderShopPlanList() {
  const host = $cpro('shopPlanList');
  const totalEl = $cpro('totalCount');
  if (!host) return;
  const shops = shopPlan.shops || [];
  const total = shops.reduce((n, s) => n + (s.count || 0), 0);
  if (totalEl) totalEl.textContent = `${shops.length} 店 · ${total} 款`;

  let html = `<button type="button" class="shop-plan-item ${currentShopId === 'all' ? 'active' : ''}" onclick="switchShop('all')">
    <strong>全部店铺预览</strong>
    <span>${shops.length} 店</span>
  </button>`;
  html += shops.map((s) => {
    const titleEn = displayShopNameEn(s);
    const sub = hasChineseChars(s.nameZh) ? '' : (s.nameZh || '');
    return `<div class="shop-plan-item ${currentShopId === s.id ? 'active' : ''}" role="button" tabindex="0"
      onclick="switchShop(${A(s.id)})" onkeydown="if(event.key==='Enter')switchShop(${A(s.id)})">
    <div class="shop-plan-item-main">
      <input class="shop-name-input" type="text" value="${esc(titleEn)}"
        title="点击修改店名"
        onclick="event.stopPropagation()"
        onfocus="switchShop(${A(s.id)})"
        onkeydown="if(event.key==='Enter'){event.preventDefault(); this.blur();}"
        onchange="renameShop(${A(s.id)}, this.value)">
      ${sub ? `<span class="shop-plan-zh">${esc(sub)}</span>` : (s.parts > 1 ? `<span class="shop-plan-zh">Part ${s.part}/${s.parts}</span>` : '')}
      ${s.nameCustom ? '<span class="shop-plan-zh">已手动命名</span>' : ''}
    </div>
    <span class="shop-plan-count">${s.count}/${shopPlan.maxPerShop || SHOP_MAX_PRODUCTS}</span>
  </div>`;
  }).join('');
  if (shopPlan.groupBy === 'supplier') {
    html += `<div class="shop-plan-hint">规则：按<strong>供应商 / 供应链</strong>分店，同厂同店；<strong>每店最多 ${SHOP_MAX_PRODUCTS} 款</strong>，超出自动拆分。店名可直接在左侧编辑。</div>
    <button type="button" class="shop-plan-rebuild" onclick="planSupplierShops()">重新按供应商规划</button>
    <button type="button" class="shop-plan-rebuild" onclick="planEtsyShops()" style="margin-top:6px;">改回按标题品类规划</button>`;
  } else {
    html += `<div class="shop-plan-hint">规则：按标题品类分店，且<strong>同一店不混供应链</strong>；<strong>每店最多 ${SHOP_MAX_PRODUCTS} 款</strong>。店名可直接在左侧编辑。</div>
    <button type="button" class="shop-plan-rebuild" onclick="planEtsyShops()">重新按标题分析规划</button>
    <button type="button" class="shop-plan-rebuild" onclick="planSupplierShops()" style="margin-top:6px;">改按供应商规划（${SHOP_MAX_PRODUCTS}/店）</button>`;
  }
  host.innerHTML = html;
}

function buildShopCoverHtml(shop, opts) {
  opts = opts || {};
  const items = opts.items || itemsForShop(shop);
  const thumbs = items.slice(0, 8).map((it) => {
    if (!it || !it.src) return `<div class="shop-cover-thumb empty">No img</div>`;
    return `<div class="shop-cover-thumb"><img src="${esc(it.src)}" loading="lazy" referrerpolicy="no-referrer"></div>`;
  }).join('');
  const brand = esc(SETTINGS.compName || 'JURESO');
  return `<section class="sheet shop-cover">
    <div class="shop-cover-inner">
      <p class="shop-cover-brand">${brand} · Etsy Shop Plan</p>
      <h1 class="shop-cover-title">${esc(displayShopNameEn(shop))}</h1>
      <p class="shop-cover-sub">${esc((shop.themeEn && !hasChineseChars(shop.themeEn) ? shop.themeEn : '') || (shop.parts > 1 ? `Part ${shop.part}/${shop.parts}` : 'Etsy Shop'))}</p>
      <div class="shop-cover-meta">
        <span>Theme：${esc((shop.themeEn && !hasChineseChars(shop.themeEn) ? shop.themeEn : 'Assortment') + (shop.materialEn ? (' · ' + shop.materialEn) : ''))}</span>
        <span>${shop.count} listings</span>
        <span>Cap ${shopPlan.maxPerShop || SHOP_MAX_PRODUCTS}/shop</span>
        ${shop.parts > 1 ? `<span>Part ${shop.part}/${shop.parts}</span>` : ''}
      </div>
      <div class="shop-cover-grid">${thumbs || '<div class="shop-cover-thumb empty">Empty</div>'}</div>
      <p class="shop-cover-foot">${shopPlan.groupBy === 'supplier' ? 'Supplier-grouped assortment' : 'Title-analyzed assortment'} · ready for Etsy-style album PDF</p>
    </div>
  </section>`;
}

function buildShopCatalogHtml(shopsOrId, opts) {
  opts = opts || {};
  const shops = Array.isArray(shopsOrId)
    ? shopsOrId
    : shopsOrId && shopsOrId !== 'all'
      ? [getShopById(shopsOrId)].filter(Boolean)
      : (shopPlan.shops || []);
  if (!shops.length) {
    return buildPaginatedCatalogHtml([], opts);
  }

  const { printRows, printCols, perPage } = getPrintLayout();
  const d = getPrintDensity(printRows);
  const bg = SETTINGS.bgStyle || 'bg-gray';
  const zoom = printImgZoom();
  const brand = esc(SETTINGS.compName || 'JURESO');
  const sections = [];

  shops.forEach((shop) => {
    const items = itemsForShop(shop);
    sections.push(buildShopCoverHtml(shop, { items }));
    for (let i = 0; i < items.length; i += perPage) {
      const chunk = items.slice(i, i + perPage);
      const cards = chunk.map((it) => buildCatalogCardHtml(it, { bg })).join('');
      const pageNo = Math.floor(i / perPage) + 1;
      const pageTotal = Math.ceil(items.length / perPage) || 1;
      sections.push(`<section class="sheet">
        <header class="sheet-head">
          <strong>${esc(displayShopNameEn(shop))}</strong>
          <span>${brand} · ${pageNo}/${pageTotal} · ${esc((shop.themeEn && !hasChineseChars(shop.themeEn) ? shop.themeEn : '') || (shop.materialEn || 'Shop'))}</span>
        </header>
        <div class="catalog-grid">${cards}</div>
      </section>`);
    }
  });

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${brand} — Etsy Shop Catalog</title>
<style>
  :root { --img-zoom: ${zoom}; --cols: ${printCols}; --rows: ${printRows}; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #222;
    font-family: Georgia, "Times New Roman", "Songti SC", "Noto Serif SC", serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { width: 210mm; min-height: 297mm; padding: ${d.sheetPad}; page-break-after: always; break-after: page;
    display: flex; flex-direction: column; }
  .sheet:last-child { page-break-after: auto; break-after: auto; }
  .sheet-head { display: flex; justify-content: space-between; align-items: center;
    margin: ${d.headMargin}; padding: ${d.headPad}; border-bottom: 1px solid #e5e7eb;
    font-size: ${d.headSize}; color: #64748b; flex: 0 0 auto; line-height: 1.1;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .sheet-head strong { font-size: ${d.headStrong}; color: #111; font-weight: 700; }
  ${printCatalogCardCss(d)}
  .card { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .shop-cover { background: linear-gradient(160deg, #f7f3ee 0%, #ffffff 45%, #eef3f8 100%); }
  .shop-cover-inner { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 12mm 8mm; }
  .shop-cover-brand { margin: 0 0 8mm; letter-spacing: 0.18em; text-transform: uppercase; font-size: 11px; color: #7c6a58;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .shop-cover-title { margin: 0; font-size: 34px; line-height: 1.15; color: #1f2937; font-weight: 700; }
  .shop-cover-sub { margin: 4mm 0 8mm; font-size: 14px; color: #64748b;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .shop-cover-meta { display: flex; flex-wrap: wrap; gap: 3mm; margin-bottom: 10mm;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 11px; color: #475569; }
  .shop-cover-meta span { border: 1px solid #dbe2ea; background: rgba(255,255,255,.75); padding: 2mm 3mm; border-radius: 999px; }
  .shop-cover-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; max-width: 170mm; }
  .shop-cover-thumb { aspect-ratio: 1; background: #fff; border: 1px solid #e5e7eb; border-radius: 4px; overflow: hidden;
    display: flex; align-items: center; justify-content: center; }
  .shop-cover-thumb img { width: 100%; height: 100%; object-fit: cover; }
  .shop-cover-thumb.empty { color: #94a3b8; font-size: 10px; }
  .shop-cover-foot { margin-top: 10mm; font-size: 11px; color: #94a3b8;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  @page { size: A4 portrait; margin: 0; }
  @media print {
    html, body { width: 210mm; height: auto; background: #fff; }
    .sheet { width: 210mm; height: 297mm; min-height: 297mm; max-height: 297mm; padding: ${d.sheetPad}; margin: 0;
      overflow: hidden; page-break-inside: avoid; }
    .catalog-grid { height: ${d.gridH}; }
  }
  @media screen {
    body { background: #e8eaed; padding: 16px; }
    .sheet { max-width: 210mm; margin: 0 auto 16px; background: #fff;
      box-shadow: 0 2px 12px rgba(0,0,0,.12); }
  }
</style>
</head>
<body>
${sections.join('\n')}
${opts.autoPrint ? `<script>
  window.addEventListener('load', function () {
    setTimeout(function () { window.focus(); window.print(); }, 250);
  });
<\/script>` : ''}
</body>
</html>`;
}

function openPrintHtml(html, successMsg) {
  try {
    const old = document.getElementById('catalog-print-frame');
    if (old) old.remove();
    const iframe = document.createElement('iframe');
    iframe.id = 'catalog-print-frame';
    iframe.setAttribute('title', 'Catalog Pro Print');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument || iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        if (successMsg) toast(successMsg, 'ok', 3500);
      } catch (err) {
        console.error(err);
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `Shop_Catalog_${new Date().toISOString().slice(0, 10)}.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        toast('已下载店铺画册，请打开后打印/导出 PDF', 'warn', 5000);
      }
    }, 350);
    return true;
  } catch (err) {
    console.error(err);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Shop_Catalog_${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast('已下载店铺画册 HTML', 'ok', 4000);
    return false;
  }
}

function exportShopCatalog() {
  if (!parsedItems.length) return toast('请先导入数据', 'warn');
  if (!shopPlan.shops.length) rebuildShopPlan();
  const target = currentShopId && currentShopId !== 'all' ? currentShopId : 'all';
  const shops = target === 'all' ? shopPlan.shops : [getShopById(target)].filter(Boolean);
  if (!shops.length) return toast('请先点击「店铺规划」', 'warn');
  const html = buildShopCatalogHtml(shops, { autoPrint: false });
  openPrintHtml(html, `店铺画册打印（${shops.length} 店，含封面页）`);
}

/* ============================================================
 *  Logo / watermark scan (client-side heuristics)
 *  - Flag / delete SKUs with corner logos or stamp overlays
 *  - Optional light clean: crop corners (common 1688 watermark placement)
 * ============================================================ */

let logoScanBusy = false;
let logoScanResults = []; // { idx, title, verdict, score, reason, corners }
/** Checked rows in the Chinese / watermark scan panel (parsedItems indexes). */
let selectedScanIdxs = new Set();
/** Checked catalog cards for bulk delete (prefer item._seq, else idx:N). */
let selectedItemKeys = new Set();

function loadImageForScan(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isData = /^data:image\//i.test(src);
    if (!isData) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image_load_failed'));
    img.src = src;
  });
}

function regionStats(data, w, h, x0, y0, x1, y1) {
  const xa = Math.max(0, Math.floor(x0));
  const ya = Math.max(0, Math.floor(y0));
  const xb = Math.min(w, Math.ceil(x1));
  const yb = Math.min(h, Math.ceil(y1));
  const step = 2; // subsample for speed on large catalogs
  let n = 0;
  let sum = 0;
  let sum2 = 0;
  let edge = 0;
  let sat = 0;
  let brightHi = 0;
  let brightLo = 0;
  for (let y = ya; y < yb; y += step) {
    for (let x = xa; x < xb; x += step) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 20) continue;
      const yv = 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      const s = mx === 0 ? 0 : (mx - mn) / mx;
      sum += yv;
      sum2 += yv * yv;
      sat += s;
      if (yv > 220) brightHi += 1;
      if (yv < 40) brightLo += 1;
      n += 1;
      if (x + step < xb && y + step < yb) {
        const j = (y * w + x + step) * 4;
        const k = ((y + step) * w + x) * 4;
        const y2 = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
        const y3 = 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
        if (Math.abs(yv - y2) > 28 || Math.abs(yv - y3) > 28) edge += 1;
      }
    }
  }
  if (!n) return { n: 0, mean: 0, std: 0, edgeRate: 0, satMean: 0, hiRate: 0, loRate: 0 };
  const mean = sum / n;
  const variance = Math.max(0, sum2 / n - mean * mean);
  return {
    n,
    mean,
    std: Math.sqrt(variance),
    edgeRate: edge / n,
    satMean: sat / n,
    hiRate: brightHi / n,
    loRate: brightLo / n,
  };
}

/**
 * Score a corner for watermark/logo — deliberately conservative.
 * Busy product content (jewelry chains, stones on dark cloth) must NOT count as watermarks.
 */
function scoreCornerForLogo(st, center) {
  if (!st.n) return 0;

  // Product texture: colorful + high variance + lots of edges → treat as product, not stamp.
  const productLike =
    (st.satMean > 0.16 && st.std > 42 && st.edgeRate > 0.12)
    || (st.std > 55 && st.edgeRate > 0.18);
  if (productLike) return 0.02;

  // Watermark/text stamp: bright or dark glyphs on a flatter patch, not full product detail.
  const glyphStamp =
    ((st.hiRate > 0.2 || st.loRate > 0.18) && st.edgeRate > 0.09 && st.edgeRate < 0.42 && st.std < 75)
    || (st.edgeRate > 0.12 && st.edgeRate < 0.36 && st.satMean < 0.28 && st.std > 22 && st.std < 68);

  let score = 0;
  if (glyphStamp) score += 0.42;
  if (st.edgeRate > 0.16 && st.edgeRate < 0.38 && st.satMean < 0.25) score += 0.16;

  if (center) {
    const cEdge = center.edgeRate || 0;
    const cSat = center.satMean || 0;
    const cMean = center.mean || 0;
    // Real corner logos are usually sharper / differently lit than the product body.
    if (st.edgeRate > cEdge + 0.14 && st.satMean < 0.3) score += 0.14;
    if (Math.abs(st.mean - cMean) > 48 && st.edgeRate > 0.1 && st.edgeRate < 0.4) score += 0.1;
    // Same colorful texture as center → product extends into corner.
    if (st.satMean > 0.15 && Math.abs(st.satMean - cSat) < 0.07 && st.std > 35) score -= 0.28;
    if (st.edgeRate <= cEdge + 0.04) score -= 0.18;
  }

  if (st.std < 16 && st.edgeRate < 0.05) score -= 0.15; // empty flat bg
  return Math.max(0, Math.min(1, score));
}

/**
 * Detect Chinese marketing text / title panels (common on 1688 composites).
 * Looks for low-sat panels with black+white glyph contrast and stroke edges —
 * not colorful product texture.
 */
function scoreTextOverlayPanel(st) {
  if (!st || !st.n) return 0;
  // Skip vivid product photography.
  if (st.satMean > 0.24 && st.std > 52) return 0;
  const inkOnPaper =
    st.satMean < 0.2
    && st.hiRate > 0.22
    && st.loRate > 0.03
    && st.edgeRate > 0.05
    && st.edgeRate < 0.42
    && st.std > 16
    && st.std < 95;
  const darkTitleOnLight =
    st.satMean < 0.22
    && st.mean > 130
    && st.loRate > 0.025
    && st.edgeRate > 0.07
    && st.edgeRate < 0.4
    && st.std > 20;
  const badgeBox =
    st.satMean < 0.28
    && ((st.loRate > 0.1 && st.hiRate > 0.12) || (st.hiRate > 0.3 && st.edgeRate > 0.08))
    && st.edgeRate > 0.06
    && st.edgeRate < 0.48;

  let score = 0;
  if (inkOnPaper) score += 0.58;
  if (darkTitleOnLight) score += 0.42;
  if (badgeBox) score += 0.26;
  if (st.hiRate > 0.35 && st.loRate > 0.04 && st.satMean < 0.18) score += 0.14;
  return Math.max(0, Math.min(1, score));
}

/**
 * Detect horizontal text-line bands (Chinese titles / specs).
 * Counts low-sat rows with enough stroke edges — typical of CJK overlay copy.
 */
function scoreChineseTextLineDensity(data, w, h, x0, y0, x1, y1) {
  const xa = Math.max(0, Math.floor(x0));
  const ya = Math.max(0, Math.floor(y0));
  const xb = Math.min(w, Math.ceil(x1));
  const yb = Math.min(h, Math.ceil(y1));
  if (xb - xa < 8 || yb - ya < 8) return 0;
  const rowH = Math.max(2, Math.floor((yb - ya) / 14));
  let textRows = 0;
  let rows = 0;
  for (let y = ya; y < yb; y += rowH) {
    rows += 1;
    let n = 0;
    let edge = 0;
    let hi = 0;
    let lo = 0;
    let sat = 0;
    const yEnd = Math.min(yb, y + rowH);
    for (let yy = y; yy < yEnd; yy += 2) {
      for (let x = xa; x < xb; x += 2) {
        const i = (yy * w + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (data[i + 3] < 20) continue;
        const yv = 0.299 * r + 0.587 * g + 0.114 * b;
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        sat += mx === 0 ? 0 : (mx - mn) / mx;
        if (yv > 215) hi += 1;
        if (yv < 55) lo += 1;
        n += 1;
        if (x + 2 < xb) {
          const j = (yy * w + x + 2) * 4;
          const y2 = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
          if (Math.abs(yv - y2) > 32) edge += 1;
        }
      }
    }
    if (!n) continue;
    const edgeRate = edge / n;
    const satMean = sat / n;
    const hiRate = hi / n;
    const loRate = lo / n;
    // A text line: mostly light/paper, some dark ink, moderate edges, low color.
    if (satMean < 0.2 && hiRate > 0.2 && loRate > 0.02 && edgeRate > 0.05 && edgeRate < 0.45) {
      textRows += 1;
    }
  }
  if (!rows) return 0;
  const ratio = textRows / rows;
  if (ratio >= 0.28) return Math.min(1, 0.35 + ratio * 0.9);
  if (ratio >= 0.16) return Math.min(1, 0.2 + ratio * 0.8);
  return 0;
}

/** Analyze one image source; returns verdict clean|suspect|logo|unreadable|empty */
async function analyzeImageLogoWatermark(src) {
  const url = safeSrc(src);
  if (!url) return { verdict: 'empty', score: 0, reason: '无图', corners: {}, zhText: false };
  try {
    const img = await loadImageForScan(url);
    const tw = Math.min(240, img.naturalWidth || img.width || 0);
    const th = Math.min(240, img.naturalHeight || img.height || 0);
    if (tw < 24 || th < 24) return { verdict: 'unreadable', score: 0, reason: '图片过小', corners: {}, zhText: false };
    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, tw, th);
    let data;
    try {
      data = ctx.getImageData(0, 0, tw, th).data;
    } catch (err) {
      return { verdict: 'unreadable', score: 0, reason: '跨域无法读像素', corners: {}, zhText: false };
    }
    // Smaller corners: logos sit in tips; large regions catch product jewelry and false-positive.
    const cw = Math.floor(tw * 0.14);
    const ch = Math.floor(th * 0.14);
    const corners = {
      tl: regionStats(data, tw, th, 0, 0, cw, ch),
      tr: regionStats(data, tw, th, tw - cw, 0, tw, ch),
      bl: regionStats(data, tw, th, 0, th - ch, cw, th),
      br: regionStats(data, tw, th, tw - cw, th - ch, tw, th),
    };
    const center = regionStats(data, tw, th, tw * 0.28, th * 0.28, tw * 0.72, th * 0.72);
    // Chinese title / spec copy often sits on a light right strip or upper-right panel.
    const textRegions = {
      rightBand: regionStats(data, tw, th, tw * 0.55, th * 0.03, tw * 0.99, th * 0.62),
      topRight: regionStats(data, tw, th, tw * 0.45, th * 0.02, tw * 0.99, th * 0.36),
      topBand: regionStats(data, tw, th, tw * 0.06, th * 0.02, tw * 0.94, th * 0.2),
      midRight: regionStats(data, tw, th, tw * 0.62, th * 0.2, tw * 0.99, th * 0.75),
    };
    const textScores = {
      rightBand: scoreTextOverlayPanel(textRegions.rightBand),
      topRight: scoreTextOverlayPanel(textRegions.topRight),
      topBand: scoreTextOverlayPanel(textRegions.topBand),
      midRight: scoreTextOverlayPanel(textRegions.midRight),
    };
    const lineDensity = Math.max(
      scoreChineseTextLineDensity(data, tw, th, tw * 0.52, th * 0.04, tw * 0.98, th * 0.55),
      scoreChineseTextLineDensity(data, tw, th, tw * 0.08, th * 0.02, tw * 0.92, th * 0.22),
    );
    const bestTextKey = Object.entries(textScores).sort((a, b) => b[1] - a[1])[0];
    let textScore = bestTextKey ? bestTextKey[1] : 0;
    if (lineDensity > 0) textScore = Math.max(textScore, Math.min(1, textScore * 0.55 + lineDensity * 0.75));

    const cornerScores = {
      tl: scoreCornerForLogo(corners.tl, center),
      tr: scoreCornerForLogo(corners.tr, center),
      bl: scoreCornerForLogo(corners.bl, center),
      br: scoreCornerForLogo(corners.br, center),
    };
    const ranked = Object.entries(cornerScores).sort((a, b) => b[1] - a[1]);
    const bestKey = ranked[0][0];
    const best = ranked[0][1];
    const second = ranked[1][1];
    const bestEdge = (corners[bestKey] && corners[bestKey].edgeRate) || 0;
    const centerEdge = center.edgeRate || 0;
    const hotCorners = ranked.filter(([, s]) => s >= 0.45).length;
    const zhText = textScore >= 0.42 || lineDensity >= 0.28;

    // Strong Chinese / marketing text panel wins even when corners look like product.
    if (textScore >= 0.55 || lineDensity >= 0.36) {
      return {
        verdict: 'logo',
        score: Math.max(textScore, lineDensity),
        reason: `图面中文/文案叠加（${bestTextKey[0]} ${Math.round(Math.max(textScore, lineDensity) * 100)}%）`,
        corners: cornerScores,
        textScores,
        lineDensity,
        zhText: true,
      };
    }
    if (textScore >= 0.4 || lineDensity >= 0.22) {
      return {
        verdict: 'suspect',
        score: Math.max(textScore, lineDensity),
        reason: `可能有中文文案（${bestTextKey[0]} ${Math.round(Math.max(textScore, lineDensity) * 100)}%）`,
        corners: cornerScores,
        textScores,
        lineDensity,
        zhText: true,
      };
    }

    // Product fills the frame → many corners look "busy"; that is not a watermark.
    if (hotCorners >= 3) {
      return { verdict: 'clean', score: best, reason: '四角均为产品细节（非水印）', corners: cornerScores, textScores, lineDensity, zhText: false };
    }

    let score = best;
    if (bestEdge > centerEdge + 0.12) score += 0.05;
    if (second >= 0.55 && second + 0.08 < best) score += 0.04; // second genuine stamp corner
    score = Math.max(0, Math.min(1, score));

    let verdict = 'clean';
    let reason = '四角干净';
    // Higher bars to cut false positives on jewelry / dark-cloth product shots.
    // Require the winning corner to be meaningfully busier than the product center.
    if (score >= 0.72 && bestEdge > centerEdge + 0.1) {
      verdict = 'logo';
      reason = `疑似角标/Logo（${bestKey.toUpperCase()} ${(score * 100).toFixed(0)}%）`;
    } else if (score >= 0.58 && bestEdge > centerEdge + 0.12) {
      verdict = 'suspect';
      reason = `可能有水印（${bestKey.toUpperCase()} ${(score * 100).toFixed(0)}%）`;
    }
    return { verdict, score, reason, corners: cornerScores, textScores, lineDensity, zhText };
  } catch (err) {
    return { verdict: 'unreadable', score: 0, reason: '无法加载图片', corners: {}, zhText: false };
  }
}

function closeLogoScanPanel() {
  const panel = $cpro('logoScanPanel');
  if (panel) panel.hidden = true;
}

function openLogoScanPanel() {
  const panel = $cpro('logoScanPanel');
  if (panel) panel.hidden = false;
}

function itemHasChineseFlag(it) {
  if (!it) return false;
  if (it.zh_text) return true;
  if (it.logo_reason && /中文/.test(String(it.logo_reason))) return true;
  return false;
}

function itemSelectKey(it, idx) {
  if (it && it._seq != null && it._seq !== '') return String(it._seq);
  return `idx:${idx}`;
}

function isItemSelected(it, idx) {
  return selectedItemKeys.has(itemSelectKey(it, idx));
}

function toggleScanSelect(idx, checked) {
  const n = Number(idx);
  if (!Number.isFinite(n)) return;
  if (checked) selectedScanIdxs.add(n);
  else selectedScanIdxs.delete(n);
  const countEl = $cpro('logoScanSelectedCount');
  if (countEl) countEl.textContent = `已勾选 ${selectedScanIdxs.size} 款`;
}

function selectAllChineseScan(on) {
  const want = on !== false;
  selectedScanIdxs = new Set();
  if (want) {
    const zhIdxs = logoScanResults
      .filter((r) => r && (r.zhText || itemHasChineseFlag(parsedItems[r.idx])))
      .map((r) => r.idx);
    if (zhIdxs.length) {
      selectedScanIdxs = new Set(zhIdxs);
    } else {
      logoScanResults.forEach((r) => {
        if (r && (r.verdict === 'logo' || r.verdict === 'suspect')) selectedScanIdxs.add(r.idx);
      });
    }
  }
  renderLogoScanPanel();
  toast(want ? `已勾选 ${selectedScanIdxs.size} 款中文/标记商品` : '已取消勾选', 'ok', 2200);
}

function deleteSelectedScanItems() {
  const idxs = [...selectedScanIdxs]
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n >= 0 && n < parsedItems.length)
    .sort((a, b) => b - a);
  if (!idxs.length) return toast('请先勾选要删除的中文/水印款', 'warn');
  if (!confirm(`确认删除已勾选的 ${idxs.length} 款？`)) return;
  pushUndo(`删除勾选 ${idxs.length} 款`);
  const removed = new Set(idxs);
  idxs.forEach((idx) => {
    if (idx >= 0 && idx < parsedItems.length) parsedItems.splice(idx, 1);
  });
  selectedScanIdxs = new Set();
  selectedItemKeys = new Set();
  logoScanResults = logoScanResults
    .filter((r) => r && !removed.has(r.idx))
    .map((r) => {
      // Indexes after splice are stale — rebuild from remaining items by title/src match is hard;
      // clear and rely on flags on items instead.
      return r;
    });
  // Rebuild scan result indexes against current parsedItems.
  logoScanResults = [];
  parsedItems.forEach((it, idx) => {
    if (!it) return;
    if (!(it.zh_text || it.logo_flag === 'logo' || it.logo_flag === 'suspect')) return;
    logoScanResults.push({
      idx,
      title: displayProductTitle(it) || `Item ${idx + 1}`,
      verdict: it.logo_flag || (it.zh_text ? 'suspect' : 'clean'),
      score: num(it.logo_score, 0),
      reason: it.logo_reason || (it.zh_text ? '含中文文案' : ''),
      corners: {},
      zhText: !!it.zh_text,
    });
  });
  saveItems(true);
  renderLogoScanPanel();
  renderCategories();
  renderPages();
  toast(`已删除勾选的 ${idxs.length} 款`, 'ok', 3200);
}

function toggleItemSelect(idx, checked, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  const it = parsedItems[idx];
  if (!it) return;
  const key = itemSelectKey(it, idx);
  if (checked) selectedItemKeys.add(key);
  else selectedItemKeys.delete(key);
  renderBulkSelectBar();
}

function selectAllVisibleChinese(on) {
  const want = on !== false;
  if (!want) {
    selectedItemKeys = new Set();
    renderPages();
    toast('已取消勾选', 'ok', 1800);
    return;
  }
  let n = 0;
  parsedItems.forEach((it, idx) => {
    if (!itemHasChineseFlag(it) && it.logo_flag !== 'logo' && it.logo_flag !== 'suspect') return;
    if (!itemHasChineseFlag(it)) return;
    selectedItemKeys.add(itemSelectKey(it, idx));
    n += 1;
  });
  renderPages();
  toast(n ? `已勾选全部 ${n} 款含中文文案商品` : '当前没有标记为含中文的商品（请先扫中文/水印）', n ? 'ok' : 'warn', 3200);
}

function deleteSelectedItems() {
  const keys = selectedItemKeys;
  if (!keys.size) return toast('请先勾选要删除的商品', 'warn');
  const idxs = [];
  parsedItems.forEach((it, idx) => {
    if (keys.has(itemSelectKey(it, idx))) idxs.push(idx);
  });
  if (!idxs.length) {
    selectedItemKeys = new Set();
    renderBulkSelectBar();
    return toast('勾选项已失效，请重新勾选', 'warn');
  }
  if (!confirm(`确认删除已勾选的 ${idxs.length} 款？`)) return;
  pushUndo(`删除勾选 ${idxs.length} 款`);
  idxs.sort((a, b) => b - a).forEach((idx) => parsedItems.splice(idx, 1));
  selectedItemKeys = new Set();
  selectedScanIdxs = new Set();
  logoScanResults = [];
  parsedItems.forEach((it, idx) => {
    if (!it) return;
    if (!(it.zh_text || it.logo_flag === 'logo' || it.logo_flag === 'suspect')) return;
    logoScanResults.push({
      idx,
      title: displayProductTitle(it) || `Item ${idx + 1}`,
      verdict: it.logo_flag || (it.zh_text ? 'suspect' : 'clean'),
      score: num(it.logo_score, 0),
      reason: it.logo_reason || (it.zh_text ? '含中文文案' : ''),
      corners: {},
      zhText: !!it.zh_text,
    });
  });
  saveItems(true);
  try { renderLogoScanPanel(); } catch (e) {}
  renderCategories();
  renderPages();
  toast(`已删除勾选的 ${idxs.length} 款`, 'ok', 3200);
}

function renderBulkSelectBar() {
  let bar = document.getElementById('bulkSelectBar');
  const host = document.getElementById('catalog-pro-root') || document.body;
  if (!selectedItemKeys.size) {
    if (bar) bar.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'bulkSelectBar';
    bar.className = 'bulk-select-bar';
    host.appendChild(bar);
  }
  bar.innerHTML = `<span>已勾选 <strong>${selectedItemKeys.size}</strong> 款</span>
    <button type="button" class="ghost" onclick="selectAllVisibleChinese(true)">全选含中文</button>
    <button type="button" class="ghost" onclick="selectAllVisibleChinese(false)">取消勾选</button>
    <button type="button" class="danger" onclick="deleteSelectedItems()">删除已勾选</button>`;
}

function renderLogoScanPanel() {
  const summary = $cpro('logoScanSummary');
  const list = $cpro('logoScanList');
  if (!summary || !list) return;
  const logo = logoScanResults.filter((r) => r.verdict === 'logo').length;
  const suspect = logoScanResults.filter((r) => r.verdict === 'suspect').length;
  const zh = logoScanResults.filter((r) => r.zhText || itemHasChineseFlag(parsedItems[r.idx])).length;
  const clean = logoScanResults.filter((r) => r.verdict === 'clean').length;
  const unread = logoScanResults.filter((r) => r.verdict === 'unreadable' || r.verdict === 'empty').length;
  summary.innerHTML = `扫描 ${logoScanResults.length} 款：中文文案 ${zh} · 含水印/Logo ${logo} · 可疑 ${suspect} · 干净 ${clean} · 无法检测 ${unread}`
    + ` · <span id="logoScanSelectedCount">已勾选 ${selectedScanIdxs.size} 款</span>`;
  const flagged = logoScanResults
    .filter((r) => r.verdict === 'logo' || r.verdict === 'suspect' || r.zhText || itemHasChineseFlag(parsedItems[r.idx]))
    .sort((a, b) => (Number(b.zhText) - Number(a.zhText)) || b.score - a.score);
  list.innerHTML = flagged.length
    ? flagged
        .slice(0, 200)
        .map((r) => {
          const checked = selectedScanIdxs.has(r.idx) ? 'checked' : '';
          const badge = (r.zhText || itemHasChineseFlag(parsedItems[r.idx]))
            ? '中文'
            : (r.verdict === 'logo' ? 'Logo' : '可疑');
          return `<label class="logo-scan-row ${r.verdict}${(r.zhText || itemHasChineseFlag(parsedItems[r.idx])) ? ' zh-text' : ''}${checked ? ' is-checked' : ''}">
        <input type="checkbox" class="logo-scan-check" ${checked}
          onchange="toggleScanSelect(${r.idx}, this.checked)">
        <button type="button" class="ghost small" onclick="event.preventDefault(); openModal(${r.idx})">看图</button>
        <span class="logo-scan-badge">${badge}</span>
        <span class="logo-scan-title">${esc(r.title)}</span>
        <span class="logo-scan-reason">${esc(r.reason)}</span>
      </label>`;
        })
        .join('')
    : `<p class="muted">没有需要处理的中文文案 / 水印款（或全部无法检测）。</p>`;
  openLogoScanPanel();
}

/**
 * Background scan for watermarks + Chinese text overlays.
 * opts.auto — quieter toasts (used after import)
 * opts.onlyFresh — only items without logo_flag yet
 * opts.items — optional subset array (must be references in parsedItems)
 */
async function scanLogoWatermarks(opts) {
  opts = opts || {};
  if (logoScanBusy) {
    if (!opts.auto) toast('正在后台扫描，请稍候…', 'warn');
    return;
  }
  if (!parsedItems.length) {
    if (!opts.auto) toast('请先导入画册产品', 'warn');
    return;
  }

  const targets = [];
  parsedItems.forEach((it, idx) => {
    if (opts.onlyFresh && it.logo_flag && it.logo_flag !== 'empty' && it.logo_flag !== 'unreadable') return;
    if (Array.isArray(opts.items) && opts.items.length && opts.items.indexOf(it) === -1) return;
    targets.push({ it, idx });
  });
  if (!targets.length) {
    if (!opts.auto) toast('没有需要扫描的新品', 'ok');
    return;
  }

  logoScanBusy = true;
  showBgJob('scan', {
    title: opts.auto ? '自动检索中文主图 / 水印' : '后台扫描水印 / 中文文案',
    detail: `0 / ${targets.length}`,
    pct: 0,
  });
  if (!opts.auto) {
    pushUndo('扫描水印/中文文案');
    toast('中文主图 / 水印扫描已在后台运行', 'ok', 2800);
  } else {
    toast(`正在自动检索 ${targets.length} 张主图是否含中文…`, 'ok', 2600);
  }

  const resultsByIdx = new Map(logoScanResults.map((r) => [r.idx, r]));
  const total = targets.length;
  let done = 0;
  const CONCURRENCY = 16;
  try {
    await mapPool(targets, CONCURRENCY, async (row) => {
      const { it, idx } = row;
      const analysis = await analyzeImageLogoWatermark(it.src);
      it.logo_flag = analysis.verdict;
      it.logo_score = Number((analysis.score || 0).toFixed(3));
      it.logo_reason = analysis.reason;
      it.zh_text = !!analysis.zhText;
      resultsByIdx.set(idx, {
        idx,
        title: displayProductTitle(it) || `Item ${idx + 1}`,
        verdict: analysis.verdict,
        score: analysis.score,
        reason: analysis.reason,
        corners: analysis.corners,
        zhText: !!analysis.zhText,
      });
      done += 1;
      if (done % 10 === 0 || done === total) {
        showBgJob('scan', {
          title: opts.auto ? '自动检索中文主图 / 水印' : '后台扫描水印 / 中文文案',
          detail: `${done} / ${total}`,
          pct: Math.round((done / total) * 100),
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    });
    logoScanResults = [...resultsByIdx.values()].sort((a, b) => a.idx - b.idx);
    // Pre-check Chinese rows so user can review then bulk-delete.
    selectedScanIdxs = new Set(
      logoScanResults
        .filter((r) => r && (r.zhText || itemHasChineseFlag(parsedItems[r.idx])))
        .map((r) => r.idx),
    );
    if (!selectedScanIdxs.size) {
      logoScanResults.forEach((r) => {
        if (r && (r.verdict === 'logo' || r.verdict === 'suspect')) selectedScanIdxs.add(r.idx);
      });
    }
    saveItems(true);
    renderLogoScanPanel();
    renderPages();
    const zhN = logoScanResults.filter((r) => r.zhText && (r.verdict === 'logo' || r.verdict === 'suspect')).length;
    const flagged = logoScanResults.filter((r) => r.verdict === 'logo' || r.verdict === 'suspect').length;
    toast(
      zhN
        ? `检索完成：发现 ${zhN} 款中文文案主图（已勾选，可点「删除已勾选」）`
        : `扫描完成：${flagged} 款疑似水印/文案（已勾选可批量删除）`,
      flagged ? 'warn' : 'ok',
      4500,
    );
  } catch (err) {
    console.error(err);
    if (!opts.auto) toast('扫描失败', 'err');
  } finally {
    logoScanBusy = false;
    hideBgJob('scan');
  }
}

/** After import: auto-scan only newly added items for Chinese text overlays. */
function autoScanChineseTextImages(freshItems) {
  const items = Array.isArray(freshItems) ? freshItems.filter(Boolean) : [];
  if (!items.length) return;
  setTimeout(() => {
    scanLogoWatermarks({ auto: true, onlyFresh: true, items }).catch(() => {});
  }, 400);
}

function deleteLogoFlaggedItems() {
  const idxs = logoScanResults
    .filter((r) => r.verdict === 'logo' || r.verdict === 'suspect' || r.zhText || itemHasChineseFlag(parsedItems[r.idx]))
    .map((r) => r.idx)
    .sort((a, b) => b - a);
  if (!idxs.length) return toast('没有可删除的标记款', 'warn');
  if (!confirm(`确认删除 ${idxs.length} 个疑似含水印/中文文案的产品？`)) return;
  pushUndo('删除含水印/中文款');
  idxs.forEach((idx) => {
    if (idx >= 0 && idx < parsedItems.length) parsedItems.splice(idx, 1);
  });
  logoScanResults = [];
  selectedScanIdxs = new Set();
  selectedItemKeys = new Set();
  saveItems(true);
  closeLogoScanPanel();
  renderCategories();
  renderPages();
  toast(`已删除 ${idxs.length} 款`, 'ok');
}

function cropImageCornersDataUrl(src, cropRatio) {
  return new Promise(async (resolve, reject) => {
    try {
      const img = await loadImageForScan(src);
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const ratio = Math.min(0.18, Math.max(0.04, Number(cropRatio) || 0.08));
      const cutX = Math.floor(w * ratio);
      const cutY = Math.floor(h * ratio);
      const nw = Math.max(8, w - cutX * 2);
      const nh = Math.max(8, h - cutY * 2);
      const canvas = document.createElement('canvas');
      canvas.width = nw;
      canvas.height = nh;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, cutX, cutY, nw, nh, 0, 0, nw, nh);
      resolve(canvas.toDataURL('image/jpeg', 0.92));
    } catch (err) {
      reject(err);
    }
  });
}

async function cropLogoFlaggedCorners() {
  const targets = logoScanResults.filter((r) => r.verdict === 'logo' || r.verdict === 'suspect');
  if (!targets.length) return toast('没有可处理的标记款', 'warn');
  if (!confirm(`对 ${targets.length} 款做四角裁切去水印？适合角标型水印；中心大 logo 请改用删除。`)) return;
  pushUndo('四角裁切去水印');
  let ok = 0;
  let fail = 0;
  for (const r of targets) {
    const it = parsedItems[r.idx];
    if (!it || !it.src) {
      fail += 1;
      continue;
    }
    try {
      const next = await cropImageCornersDataUrl(it.src, 0.09);
      it.src = next;
      it.logo_flag = 'cropped';
      it.logo_reason = '已四角裁切';
      it.logo_score = 0;
      ok += 1;
    } catch (err) {
      fail += 1;
    }
    if (ok % 8 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  saveItems(true);
  // Refresh scan list statuses
  logoScanResults = logoScanResults.map((r) => {
    if (r.verdict !== 'logo' && r.verdict !== 'suspect') return r;
    const it = parsedItems[r.idx];
    if (it && it.logo_flag === 'cropped') {
      return { ...r, verdict: 'clean', score: 0, reason: '已四角裁切' };
    }
    return r;
  });
  renderLogoScanPanel();
  renderPages();
  toast(`裁切完成：成功 ${ok}，失败 ${fail}（多为跨域外链）`, ok ? 'ok' : 'warn', 4500);
}

function clearLogoFlags() {
  parsedItems.forEach((it) => {
    delete it.logo_flag;
    delete it.logo_score;
    delete it.logo_reason;
    delete it.zh_text;
  });
  logoScanResults = [];
  selectedScanIdxs = new Set();
  selectedItemKeys = new Set();
  saveItems(true);
  closeLogoScanPanel();
  renderPages();
  toast('已清除水印标记', 'ok');
}

/** 安全图片 URL：只允许 http/https/data:image/blob */
function safeSrc(src) {
  const s = String(src || '').trim();
  if (!s) return '';
  if (/^blob:/i.test(s)) return s;
  if (/^data:image\//i.test(s)) return s;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('//')) return 'https:' + s;
  return '';
}

/** Persistable image only: keep remote URLs; drop session blob/data URLs (too heavy for localStorage). */
function persistableSrc(src) {
  const s = String(src || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('//')) return 'https:' + s;
  if (/^data:image\//i.test(s) && s.length <= 2048) return s;
  return '';
}

function lightItemsForStorage(list) {
  return (list || []).map((it) => {
    const kept = persistableSrc(it.src);
    if (kept === (it.src || '')) return it;
    return Object.assign({}, it, { src: kept, srcStripped: !kept && !!it.src });
  });
}

/* ---------- 类目树 ---------- */
const DEFAULT_CATEGORY_TREE = {
  "节庆主题": ["美国节日","重要节日","人生礼赞","季节礼选","深情怀念"],
  "兴趣主题": ["体育运动","居家生活","户外娱乐","爱宠人士"],
  "人物主题": ["送她礼物","送他礼物"],
  "文创主题": ["收纳整理","家居装饰","餐饮用具","家用纺织","餐桌装饰","节庆派对","家清个护","户外园林","宠物用品","手机配件","服装配饰","珠宝手表","钱包箱包","汽摩用品","玩具游戏","美容健康","办公文具"]
};
function cloneTree(t) { return JSON.parse(JSON.stringify(t)); }

const keywordMap = [
  { l1:"节庆主题", l2:"美国节日", kw:/独立日|劳动节|母亲节|父亲节|退伍军人节|感恩节|万圣节|圣诞节|复活节|Christmas|Halloween/i },
  { l1:"节庆主题", l2:"重要节日", kw:/春节|情人节|妇女节|护士节|教师节|Valentine/i },
  { l1:"节庆主题", l2:"人生礼赞", kw:/新生儿|生日|周年|毕业|订婚|乔迁|退休|Birthday|Anniversary|Wedding/i },
  { l1:"节庆主题", l2:"季节礼选", kw:/婚礼季|度假季|毕业季|返校季|网络星期一|黑色星期五|Black Friday/i },
  { l1:"节庆主题", l2:"深情怀念", kw:/宠物纪念|悼念亲人|Memorial/i },
  { l1:"兴趣主题", l2:"体育运动", kw:/高尔夫|曲棍球|羽毛球|乒乓球|足球|垒球|棒球|篮球|排球|网球|橄榄球|Sport/i },
  { l1:"兴趣主题", l2:"居家生活", kw:/园艺|健身|游泳|阅读|缝纫|瑜伽|音乐|烘焙|烧烤|Yoga|Fitness/i },
  { l1:"兴趣主题", l2:"户外娱乐", kw:/野营|钓鱼|狩猎|旅行|徒步|划船|骑行|卡车|Camping|Fishing/i },
  { l1:"兴趣主题", l2:"爱宠人士", kw:/爱猫人士|爱狗人士|其它宠物|Pet|Dog|Cat|Puppy/i },
  { l1:"人物主题", l2:"送她礼物", kw:/奶奶|妈妈|妻子|女朋友|姐妹|闺蜜|女儿|孙女|Gift for Her|Mom|Wife/i },
  { l1:"人物主题", l2:"送他礼物", kw:/爷爷|爸爸|丈夫|男朋友|兄弟|朋友|儿子|孙子|Gift for Him|Dad|Husband/i },
  { l1:"文创主题", l2:"收纳整理", kw:/首饰盒|眼镜盒|收纳包|帆布袋|手提袋|沙滩包|收纳篮|储物盒/i },
  { l1:"文创主题", l2:"家居装饰", kw:/贴纸|挂画|工艺品|时钟|照片|墙贴|花盆|花瓶|捕光器|门牌|窗帘|抱枕|相框/i },
  { l1:"文创主题", l2:"餐饮用具", kw:/玻璃杯|马克杯|杯垫|水杯|酒杯|保温杯|开瓶器|酒壶|饭盒|隔热垫|切菜板/i },
  { l1:"文创主题", l2:"家用纺织", kw:/沙滩巾|干发帽|浴巾|毛巾|浴帘|地毯|地垫|抱枕套|被套|枕套/i },
  { l1:"文创主题", l2:"餐桌装饰", kw:/椅套|烛台|桌布|纸巾盒|餐巾|餐垫|桌旗/i },
  { l1:"文创主题", l2:"节庆派对", kw:/礼品盒|礼品袋|海报|横幅|气球|邀请函/i },
  { l1:"文创主题", l2:"家清个护", kw:/衣架|洗手|袖套|围裙|洗碗巾|手帕巾/i },
  { l1:"文创主题", l2:"户外园林", kw:/花园旗|花园桩|园艺摆件|风铃|门铃|雨伞/i },
  { l1:"文创主题", l2:"珠宝手表", kw:/项链|戒指|耳环|手链|手表|Jewelry|Necklace|Ring/i },
  { l1:"文创主题", l2:"服装配饰", kw:/衣服|T恤|卫衣|帽子|围巾|Shirt|Hoodie|Clothing/i }
];

function autoCategorize(title, rawCat) {
  rawCat = String(rawCat || '').trim();
  if (rawCat) {
    if (categoryTree[rawCat]) return { l1: rawCat, l2: (categoryTree[rawCat] && categoryTree[rawCat][0]) || '默认' };
    for (const l1 in categoryTree) if ((categoryTree[l1]||[]).includes(rawCat)) return { l1, l2: rawCat };
    const m = rawCat.match(/^(.*?)[\/>\-|](.*)$/);
    if (m) {
      const l1 = m[1].trim() || '未分类';
      const l2 = m[2].trim() || '默认';
      if (!categoryTree[l1]) categoryTree[l1] = [];
      if (!categoryTree[l1].includes(l2)) categoryTree[l1].push(l2);
      return { l1, l2 };
    }
    if (!categoryTree[rawCat]) categoryTree[rawCat] = ['默认'];
    return { l1: rawCat, l2: '默认' };
  }
  const text = String(title || '');
  for (const r of keywordMap) if (r.kw.test(text)) return { l1: r.l1, l2: r.l2 };
  const f = Object.keys(categoryTree)[0];
  return { l1: f || '未分类', l2: (categoryTree[f] && categoryTree[f][0]) || '未分类' };
}

function ensureUncategorized() {
  if (!parsedItems.some(i => i.categoryL1 === '未分类')) return;
  if (!categoryTree['未分类']) categoryTree['未分类'] = ['未分类'];
  else if (!categoryTree['未分类'].includes('未分类')) categoryTree['未分类'].push('未分类');
}
function normalizeItemCategories() {
  let treeChanged = false;
  parsedItems.forEach((it) => {
    if (!it) return;
    const l1 = String(it.categoryL1 || '').trim();
    const l2 = String(it.categoryL2 || '').trim() || '默认';
    if (!l1) {
      it.categoryL1 = '未分类';
      it.categoryL2 = '未分类';
      return;
    }
    // Keep import/auto categories across refresh — extend the tree instead of wiping to 未分类.
    if (!categoryTree[l1]) {
      categoryTree[l1] = [l2];
      treeChanged = true;
    } else if (!categoryTree[l1].includes(l2)) {
      categoryTree[l1].push(l2);
      treeChanged = true;
    }
    it.categoryL1 = l1;
    it.categoryL2 = l2;
  });
  ensureUncategorized();
  if (treeChanged) {
    try { saveTree(); } catch (e) {}
  }
}

/* ============================================================
 *  PART 3 — 持久化（带配额保护 + 图片剥离降级）
 * ============================================================ */

const LS_ITEMS = 'b2b_catalog_items_v6';
const LS_TREE  = 'b2b_category_tree_v6';
const LS_CFG   = 'b2b_pricing_config_v6';
/** Compact dedicated store for per-supplier shipping/weight — survives item quota pressure. */
const LS_SHIP  = 'b2b_ship_channels_v1';

function saveShipChannels(silent) {
  try {
    const payload = {
      version: 1,
      savedAt: new Date().toISOString(),
      shippingChannels: APP_CFG.shippingChannels || {},
      supplierWeights: APP_CFG.supplierWeights || {},
      defaultWeightKg: APP_CFG.defaultWeightKg,
      forceShippingWeightKg: APP_CFG.forceShippingWeightKg,
      shipCountry: APP_CFG.shipCountry,
      shipMonth: APP_CFG.shipMonth,
    };
    localStorage.setItem(LS_SHIP, JSON.stringify(payload));
    return true;
  } catch (e) {
    if (!silent) {
      toast('供应链重量/物流设置保存失败（本地存储可能已满）。请导出存档或清理后再改重量。', 'err', 6500);
    }
    return false;
  }
}

function loadShipChannelsIntoCfg() {
  try {
    const raw = localStorage.getItem(LS_SHIP);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return false;
    if (data.shippingChannels && typeof data.shippingChannels === 'object') {
      APP_CFG.shippingChannels = data.shippingChannels;
    }
    if (data.supplierWeights && typeof data.supplierWeights === 'object') {
      APP_CFG.supplierWeights = data.supplierWeights;
    } else if (!APP_CFG.supplierWeights) {
      APP_CFG.supplierWeights = {};
    }
    if (num(data.defaultWeightKg, 0) > 0) APP_CFG.defaultWeightKg = num(data.defaultWeightKg);
    if (data.forceShippingWeightKg != null) APP_CFG.forceShippingWeightKg = data.forceShippingWeightKg;
    if (data.shipCountry) APP_CFG.shipCountry = data.shipCountry;
    if (data.shipMonth) APP_CFG.shipMonth = data.shipMonth;
    ensureShippingChannels(APP_CFG);
    return true;
  } catch (e) {
    return false;
  }
}

/** Restore SKU weights from saved per-supplier weight map / channels after refresh. */
function reapplySupplierWeightsToItems() {
  if (!APP_CFG.supplierWeights || typeof APP_CFG.supplierWeights !== 'object') {
    APP_CFG.supplierWeights = {};
  }
  const map = APP_CFG.supplierWeights;
  Object.keys(APP_CFG.shippingChannels || {}).forEach((k) => {
    if (!k || k === '_default') return;
    const ch = APP_CFG.shippingChannels[k];
    if (!ch) return;
    const kg = ch.weightMode === 'fixed'
      ? num(ch.forceWeightKg, 0)
      : num(ch.defaultWeightKg, num(ch.forceWeightKg, 0));
    if (kg > 0 && !(num(map[k], 0) > 0)) map[k] = kg;
  });
  let n = 0;
  parsedItems.forEach((it) => {
    if (!it) return;
    let s = '';
    try { s = supplierOfItem(it); } catch (e) { s = ''; }
    if (!s || s === '未标注供应链') return;
    let kg = num(map[s], 0);
    if (!(kg > 0)) {
      const ck = findShippingChannelKeyForSupplier(s);
      if (ck) kg = num(map[ck], 0);
    }
    if (!(kg > 0)) return;
    if (Math.abs(num(it.weightKg, 0) - kg) > 1e-9) {
      it.weightKg = kg;
      n += 1;
    }
  });
  return n;
}

function loadState() {
  // 类目树
  try {
    const s = localStorage.getItem(LS_TREE);
    const t = s ? JSON.parse(s) : null;
    categoryTree = (t && typeof t === 'object' && Object.keys(t).length) ? t : cloneTree(DEFAULT_CATEGORY_TREE);
  } catch (e) { categoryTree = cloneTree(DEFAULT_CATEGORY_TREE); }

  // 配置
  try {
    const s = localStorage.getItem(LS_CFG);
    if (s) APP_CFG = deepMerge(JSON.parse(JSON.stringify(DEFAULT_PRICING_CONFIG)), JSON.parse(s));
  } catch (e) { APP_CFG = JSON.parse(JSON.stringify(DEFAULT_PRICING_CONFIG)); }
  if (!APP_CFG.supplierWeights || typeof APP_CFG.supplierWeights !== 'object') {
    APP_CFG.supplierWeights = {};
  }

  // Dedicated ship/weight store wins over (possibly truncated) pricing cfg.
  const hadShipStore = loadShipChannelsIntoCfg();

  // Migrate / seed editable shipping channels (per supply-chain formulas).
  let cfgDirty = false;
  if (!APP_CFG.shippingChannels || !APP_CFG.shippingChannels._default) {
    ensureShippingChannels(APP_CFG);
    cfgDirty = true;
  } else {
    ensureShippingChannels(APP_CFG);
  }
  // Migrate: no team commission; dropship = 70% of retail.
  if (num(APP_CFG.commissionPct, -1) !== 0 || Math.abs(num(APP_CFG.dropRate, 0) - 0.7) > 1e-9) {
    APP_CFG.commissionPct = 0;
    APP_CFG.dropRate = 0.7;
    cfgDirty = true;
  }
  // Migrate: remove misc fee and order handling fee from catalog costing.
  if (num(APP_CFG.miscFeeRmb, -1) !== 0) {
    APP_CFG.miscFeeRmb = 0;
    cfgDirty = true;
  }
  if (!APP_CFG.warehouse || typeof APP_CFG.warehouse !== 'object') APP_CFG.warehouse = {};
  if (num(APP_CFG.warehouse.orderHandlingFeeRmb, -1) !== 0) {
    APP_CFG.warehouse.orderHandlingFeeRmb = 0;
    cfgDirty = true;
  }
  if (cfgDirty) {
    try { saveCfg(true); } catch (e) {}
  } else if (!hadShipStore) {
    // First run after upgrade: snapshot channels into dedicated key.
    try { saveShipChannels(true); } catch (e) {}
  }

  // 汇率：优先用上次取到的（含手动），否则用内置基准值
  const fx = loadFxMeta();
  if (fx && num(fx.rate, 0) > 0) APP_CFG.exchangeRate = fx.rate;
  else APP_CFG.exchangeRate = num(APP_CFG.exchangeRate, 6.69) || 6.69;

  // 商品
  try {
    const s = localStorage.getItem(LS_ITEMS);
    if (s) { parsedItems = JSON.parse(s) || []; normalizeItemCategories(); }
    try { enrichSupplierFromHubSupply(); } catch (e) {}
    try { scrubJunkImportLabels(parsedItems); } catch (e) {}
    try { backfillSupplierFromSourceFile(parsedItems); } catch (e) {}
    try {
      const bad = scrubBadTranslationTitles();
      if (bad > 0) {
        try { saveItems(true, { allowChinese: true }); } catch (e2) {}
      }
    } catch (e) {}
    // Re-apply supplier bulk weights so refresh never drops them.
    try {
      const fixed = reapplySupplierWeightsToItems();
      if (fixed > 0) {
        try { saveItems(true, { allowChinese: true }); } catch (e2) {}
      }
    } catch (e) {}
  } catch (e) { parsedItems = []; }
  try { loadSkuTable(); } catch (e) {}
}

function deepMerge(base, patch) {
  if (!patch || typeof patch !== 'object') return base;
  for (const k of Object.keys(patch)) {
    if (patch[k] && typeof patch[k] === 'object' && !Array.isArray(patch[k])) {
      base[k] = deepMerge(base[k] && typeof base[k] === 'object' ? base[k] : {}, patch[k]);
    } else if (patch[k] !== undefined) {
      base[k] = patch[k];
    }
  }
  return base;
}

/** 保存商品：默认不把 blob/大图 dataURL 写入 localStorage，避免导入后卡死。 */
function saveItems(silent, opts) {
  opts = opts || {};
  // Hard rule: never persist Chinese product titles (unless mid-translation).
  if (!opts.allowChinese && !translateBusy) {
    parsedItems.forEach((it, idx) => {
      if (it && titleHasChinese(it.title)) forceEnglishTitle(it, idx);
    });
  }
  const light = lightItemsForStorage(parsedItems);
  try {
    localStorage.setItem(LS_ITEMS, JSON.stringify(light));
    const stripped = light.filter((i) => i.srcStripped).length;
    if (!silent && stripped) {
      toast(`已加速保存：${stripped} 张内嵌大图仅保留在当前页（刷新后需重新导入图片）`, 'warn', 4500);
    }
    return true;
  } catch (e) {
    try {
      const lighter = light.map((it) => Object.assign({}, it, {
        src: /^https?:\/\//i.test(String(it.src || '')) ? it.src : '',
        desc: String(it.desc || '').slice(0, 200),
        srcStripped: true,
      }));
      localStorage.setItem(LS_ITEMS, JSON.stringify(lighter));
      if (!silent) toast('存储空间不足，已去掉内嵌图片后保存（原图仍在当前页面）', 'warn', 5000);
      return true;
    } catch (e2) {
      if (!silent) toast('本地存储失败！请立即「导出存档」备份数据', 'err', 6000);
      return false;
    }
  }
}
function saveTree() { try { localStorage.setItem(LS_TREE, JSON.stringify(categoryTree)); } catch (e) { toast('类目保存失败','err'); } }
function saveCfg(silent) {
  let ok = true;
  try {
    localStorage.setItem(LS_CFG, JSON.stringify(APP_CFG));
  } catch (e) {
    ok = false;
    if (!silent) toast('参数保存失败（本地存储可能已满）', 'err', 5000);
  }
  // Always mirror shipping/weight into the compact dedicated key.
  if (!saveShipChannels(silent) && ok && !silent) {
    /* saveShipChannels already toasted */
  }
  return ok;
}

/* ---------- 撤销栈 ---------- */
function pushUndo(label) {
  // Keep undo snapshots light — never clone megabyte data URLs.
  undoStack.push({
    label,
    items: JSON.stringify(lightItemsForStorage(parsedItems)),
    tree: JSON.stringify(categoryTree),
  });
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  const btn = $cpro('undoBtn');
  if (btn) { btn.disabled = false; btn.title = '撤销：' + label + ' (Ctrl+Z)'; }
}
function undo() {
  if (!undoStack.length) return toast('没有可撤销的操作', 'warn');
  const s = undoStack.pop();
  parsedItems = JSON.parse(s.items);
  categoryTree = JSON.parse(s.tree);
  normalizeItemCategories();
  saveItems(true); saveTree();
  renderCategories(); renderPages();
  toast('已撤销：' + s.label, 'ok');
  const btn = $cpro('undoBtn');
  if (btn) {
    btn.disabled = undoStack.length === 0;
    if (undoStack.length) btn.title = '撤销：' + undoStack[undoStack.length-1].label + ' (Ctrl+Z)';
  }
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
    e.preventDefault(); undo();
  }
});

/* ============================================================
 *  PART 4 — 设置面板（动态渲染）
 * ============================================================ */

/* ---------- 实时汇率 ---------- */
const FX_LS = 'b2b_fx_v6';
const FX_ENDPOINTS = [
  'https://open.er-api.com/v6/latest/USD',
  'https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY'
];

function loadFxMeta() {
  try {
    const s = JSON.parse(localStorage.getItem(FX_LS) || 'null');
    if (s && num(s.rate, 0) > 0) return s;
  } catch (e) {}
  return null;
}
function saveFxMeta(meta) {
  try { localStorage.setItem(FX_LS, JSON.stringify(meta)); } catch (e) {}
}
function fxStatusText() {
  const m = loadFxMeta();
  if (!m) return '当前为手动汇率';
  const src = m.manual ? '手动' : '实时';
  return `${src} · 更新于 ${m.date || '—'}`;
}
function setFxManual(v) {
  const r = parseFloat(v);
  if (!Number.isFinite(r) || r <= 0) return;
  APP_CFG.exchangeRate = r;
  saveCfg();
  saveFxMeta({ rate: r, date: new Date().toISOString().slice(0, 10), manual: true });
  renderPages();
  const el = $cpro('fxStatus');
  if (el) el.textContent = fxStatusText();
  toast(`汇率已手动设为 1 USD = ${r} CNY`, 'ok');
}

/**
 * 拉取实时汇率（USD→CNY）。
 * @param {boolean} notify 是否弹提示
 * @returns {Promise<number|null>} 成功返回汇率，失败返回 null
 */
async function fetchLiveRate(notify) {
  const btn = $cpro('fxBtn');
  const status = $cpro('fxStatus');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ 获取中…'; }
  if (status) status.textContent = '正在连接汇率服务…';

  let rate = null, date = '';

  for (const url of FX_ENDPOINTS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!res.ok) continue;
      const d = await res.json();

      // open.er-api.com: { result, time_last_update_utc, rates:{CNY} }
      // frankfurter:     { date, rates:{CNY} }
      const r = d && d.rates && num(d.rates.CNY, 0);
      if (r > 0 && r < 20) {
        rate = Math.round(r * 10000) / 10000;
        date = (d.time_last_update_utc ? new Date(d.time_last_update_utc) : new Date(d.date || Date.now()))
          .toISOString().slice(0, 10);
        break;
      }
    } catch (e) { /* 换下一个源 */ }
  }

  if (btn) { btn.disabled = false; btn.textContent = '🔄 获取实时汇率'; }

  if (rate === null) {
    const cached = loadFxMeta();
    if (status) status.textContent = cached ? `获取失败 · 沿用 ${cached.rate}（${cached.date}）` : '获取失败 · 沿用当前汇率';
    if (notify) toast('实时汇率获取失败（可能离线），已沿用上次汇率', 'warn', 5000);
    return null;
  }

  APP_CFG.exchangeRate = rate;
  saveCfg();
  saveFxMeta({ rate, date, manual: false });
  renderPages();
  if (status) status.textContent = fxStatusText();
  const inp = $cpro('fxInput');
  if (inp) inp.value = rate;
  if (notify) toast(`汇率已更新：1 USD = ${rate} CNY（${date}）`, 'ok', 4000);
  return rate;
}

/** 启动时按需刷新：开启自动刷新且当天尚未更新过才请求 */
async function maybeRefreshFx() {
  if (APP_CFG.fxAutoRefresh === false) return;
  const meta = loadFxMeta();
  const today = new Date().toISOString().slice(0, 10);
  if (meta && !meta.manual && meta.date === today) {
    APP_CFG.exchangeRate = meta.rate;
    return;
  }
  await fetchLiveRate(false);
}


function selectShipChannel(key) {
  uiShipChannelKey = key || '_default';
  if (!APP_CFG.shippingChannels[uiShipChannelKey] && uiShipChannelKey !== '_default') {
    ensureShippingChannels(APP_CFG);
  }
  renderConfigPanel();
}

function upsertShipChannelForSupplier(supplierName) {
  ensureShippingChannels(APP_CFG);
  const name = normalizeSupplierName(supplierName);
  if (!name || name === '未标注供应链') return toast('请先选择有效供应商', 'warn');
  if (!APP_CFG.shippingChannels[name]) {
    const base = cloneShipChannel(APP_CFG.shippingChannels._default);
    base.label = shortSupplierLabel(name) || name;
    APP_CFG.shippingChannels[name] = base;
  }
  uiShipChannelKey = name;
  saveCfg();
  renderConfigPanel();
  toast(`已打开物流通道：${name}`, 'ok', 2600);
}

function deleteShipChannel(key) {
  if (!key || key === '_default') return toast('默认通道不能删除', 'warn');
  if (!APP_CFG.shippingChannels || !APP_CFG.shippingChannels[key]) return;
  if (!confirm(`删除供应链「${key}」的物流公式通道？将回退到默认通道。`)) return;
  delete APP_CFG.shippingChannels[key];
  if (uiShipChannelKey === key) uiShipChannelKey = '_default';
  saveCfg();
  renderConfigPanel();
  renderPages();
  toast('已删除通道', 'ok');
}

function updateActiveShipChannel(patch) {
  ensureShippingChannels(APP_CFG);
  const key = uiShipChannelKey || '_default';
  if (!APP_CFG.shippingChannels[key]) {
    APP_CFG.shippingChannels[key] = cloneShipChannel(APP_CFG.shippingChannels._default);
  }
  Object.assign(APP_CFG.shippingChannels[key], patch || {});
  ensureShippingChannels(APP_CFG);
  saveCfg();
  renderConfigPanel();
  renderPages();
}

function setShipChannelCountry(cc) {
  const months = listMonths(cc);
  updateActiveShipChannel({ shipCountry: cc, shipMonth: months[months.length - 1] || APP_CFG.shipMonth });
}

function setShipChannelWeightMode(mode) {
  updateActiveShipChannel({ weightMode: mode === 'item' ? 'item' : 'fixed' });
}

function setShipChannelForceKg(v) {
  const kg = Math.max(0.01, num(v, 0.1));
  updateActiveShipChannel({ forceWeightKg: kg, weightMode: 'fixed' });
}

function setShipChannelDefaultKg(v) {
  updateActiveShipChannel({ defaultWeightKg: Math.max(0.01, num(v, 0.1)) });
}

function copyBuiltinTiersToChannel() {
  ensureShippingChannels(APP_CFG);
  const ch = getShippingChannel(uiShipChannelKey);
  const tiers = getTiers(ch.shipCountry || 'US', ch.shipMonth).map((t) => ({
    max: num(t.max), ratePerKg: num(t.ratePerKg), handling: num(t.handling),
  }));
  updateActiveShipChannel({ customTiers: tiers });
  toast('已载入内置档位，可直接改数字', 'ok', 2600);
}

function clearShipChannelCustomTiers() {
  updateActiveShipChannel({ customTiers: null });
  toast('已恢复使用内置线路价表', 'ok', 2200);
}

function setShipChannelTierFromText(text) {
  const lines = String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const tiers = [];
  for (const line of lines) {
    // max,ratePerKg,handling  or  max kg | rate | handling
    const m = line.match(/(\d+(?:\.\d+)?)\s*[,|，\t ]\s*(\d+(?:\.\d+)?)\s*[,|，\t ]\s*(\d+(?:\.\d+)?)/);
    if (!m) continue;
    tiers.push({ max: num(m[1]), ratePerKg: num(m[2]), handling: num(m[3]) });
  }
  if (!tiers.length) return toast('格式：每行「上限kg, 单价¥/kg, 操作费¥」', 'warn', 4000);
  tiers.sort((a, b) => a.max - b.max);
  updateActiveShipChannel({ customTiers: tiers });
  toast(`已保存 ${tiers.length} 档物流公式`, 'ok', 2600);
}

function shipChannelTierText(channel) {
  const tiers = getChannelTiers(channel);
  return tiers.map((t) => `${t.max},${t.ratePerKg},${t.handling}`).join('\n');
}

function renderConfigPanel() {
  const wrap = $cpro('configWrap');
  if (!wrap) return;
  ensureShippingChannels(APP_CFG);
  const c = APP_CFG, e = c.etsy, w = c.warehouse;
  const channelKeys = listShippingChannelKeys(c);
  if (!channelKeys.includes(uiShipChannelKey)) uiShipChannelKey = '_default';
  const ch = getShippingChannel(uiShipChannelKey, c);
  const months = listMonths(ch.shipCountry || c.shipCountry);
  const countryOpts = Object.keys(SHIPPING_ZONES).map(k =>
    `<option value="${k}" ${k===(ch.shipCountry||c.shipCountry)?'selected':''}>${SHIPPING_ZONES[k].nameCn} (${k})</option>`).join('');
  const monthOpts = months.map(m => `<option value="${m}" ${m===(ch.shipMonth||c.shipMonth)?'selected':''}>${m}</option>`).join('');
  const channelOpts = channelKeys.map((k) => {
    const row = c.shippingChannels[k] || {};
    const label = k === '_default' ? '默认通道' : (row.label || shortSupplierLabel(k) || k);
    return `<option value="${esc(k)}" ${k===uiShipChannelKey?'selected':''}>${esc(label)}${k==='_default'?'':` · ${esc(k)}`}</option>`;
  }).join('');
  const supplierOptions = (() => {
    const seen = new Set();
    (parsedItems || []).forEach((it) => {
      const s = supplierOfItem(it);
      if (s && s !== '未标注供应链') seen.add(s);
    });
    return Array.from(seen).sort((a, b) => a.localeCompare(b, 'zh'));
  })();
  const addSupplierOpts = supplierOptions
    .filter((s) => !c.shippingChannels[s])
    .map((s) => `<option value="${esc(s)}">${esc(shortSupplierLabel(s))} · ${esc(s)}</option>`)
    .join('');
  const bgOpts = [['bg-white','纯白'],['bg-gray','浅灰'],['bg-blue','莫兰迪灰蓝'],['bg-beige','暖米色'],['bg-gradient','高级渐变']]
    .map(([v,t]) => `<option value="${v}" ${v===SETTINGS.bgStyle?'selected':''}>${t}</option>`).join('');
  const tiersText = shipChannelTierText(ch);
  const demoItem = {
    rawPrice: 30,
    weightKg: ch.weightMode === 'item' ? 0.3 : num(ch.forceWeightKg, 0.1),
    volumeCm3: 2000,
    dimsCm: [20, 12, 8],
    skuIndex: 1,
    supplier: uiShipChannelKey === '_default' ? '' : uiShipChannelKey,
  };
  const demo = calcPricing(demoItem, c);

  wrap.innerHTML = `
  <div class="config-section">
    <h4>🏷️ 品牌与版式</h4>
    <div class="config-item"><label>公司名（水印）</label>
      <input type="text" value="${esc(SETTINGS.compName)}" oninput="SETTINGS.compName=this.value;saveSettings()"></div>
    <div class="config-item"><label>图片背景</label>
      <select onchange="SETTINGS.bgStyle=this.value;saveSettings();renderPages()">${bgOpts}</select></div>
    <div class="config-item"><label>图片缩放 <span class="val">${num(SETTINGS.imgZoom,1).toFixed(2)}×</span></label>
      <input type="range" min="1" max="1.5" step="0.05" value="${num(SETTINGS.imgZoom,1)}"
        oninput="SETTINGS.imgZoom=this.value;document.documentElement.style.setProperty('--img-zoom',this.value);this.previousElementSibling.querySelector('.val').textContent=parseFloat(this.value).toFixed(2)+'×'"
        onchange="saveSettings()"></div>
    <div class="config-item"><label>打印版式（行 × 列）</label>
      <div class="layout-row">
        <input type="number" min="1" max="6" value="${num(SETTINGS.printRows,4)}" onchange="SETTINGS.printRows=this.value;saveSettings();renderPages()">
        <span>行 ×</span>
        <input type="number" min="1" max="6" value="${num(SETTINGS.printCols,4)}" onchange="SETTINGS.printCols=this.value;saveSettings();renderPages()">
        <span>列</span>
      </div></div>
  </div>

  <div class="config-section">
    <h4>💱 汇率与杂费</h4>
    <div class="inline-2">
      <div class="config-item"><label>汇率 (¥/$)</label>
        <input type="number" id="fxInput" step="0.0001" value="${num(c.exchangeRate,6.69)}" onchange="setFxManual(this.value)"></div>
      <div class="config-item"><label>杂费 (¥/件)</label>
        <input type="number" step="0.5" min="0" value="${num(c.miscFeeRmb,0)}" onchange="APP_CFG.miscFeeRmb=parseFloat(this.value)||0;saveCfg();renderPages()"></div>
    </div>
    <div class="fx-row">
      <button class="fx-btn" id="fxBtn" onclick="fetchLiveRate(true)">🔄 获取实时汇率</button>
      <span class="fx-status" id="fxStatus">${esc(fxStatusText())}</span>
    </div>
    <div class="config-item" style="margin-top:8px;"><label>汇率自动刷新</label>
      <select onchange="APP_CFG.fxAutoRefresh=(this.value==='1');saveCfg()">
        <option value="1" ${c.fxAutoRefresh!==false?'selected':''}>每天自动刷新</option>
        <option value="0" ${c.fxAutoRefresh===false?'selected':''}>仅手动</option></select></div>
    <div style="font-size:11px;color:#94a3b8;line-height:1.5;margin-top:2px;">
      实时汇率来自 open.er-api.com（每日更新），离线时自动沿用上次取到的值。
    </div>
  </div>

  <div class="config-section">
    <h4>✈️ 物流价格通道</h4>
    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:9px 10px;font-size:11.5px;line-height:1.55;color:#1e40af;margin-bottom:8px;">
      可为<strong>不同供应链</strong>建独立运费公式（计重方式 + 档位）。未单独配置的供应商走「默认通道」。
    </div>
    <div class="config-item"><label>当前编辑通道</label>
      <select onchange="selectShipChannel(this.value)">${channelOpts}</select></div>
    <div class="inline-2">
      <div class="config-item"><label>新增供应链通道</label>
        <select onchange="if(this.value){upsertShipChannelForSupplier(this.value);this.value='';}">
          <option value="">选择供应商…</option>
          ${addSupplierOpts || '<option value="" disabled>暂无新的供应商</option>'}
        </select></div>
      <div class="config-item"><label>操作</label>
        <button type="button" class="fx-btn" ${uiShipChannelKey==='_default'?'disabled':''}
          onclick="deleteShipChannel(${A(uiShipChannelKey)})">删除此通道</button></div>
    </div>
    <div class="inline-2">
      <div class="config-item"><label>目的国</label>
        <select onchange="setShipChannelCountry(this.value)">${countryOpts}</select></div>
      <div class="config-item"><label>价格月份</label>
        <select onchange="updateActiveShipChannel({shipMonth:this.value})">${monthOpts}</select></div>
    </div>
    <div class="config-item"><label>计重方式</label>
      <select onchange="setShipChannelWeightMode(this.value)">
        <option value="fixed" ${ch.weightMode!=='item'?'selected':''}>统一固定重量（适合轻小件）</option>
        <option value="item" ${ch.weightMode==='item'?'selected':''}>按单品重量（缺省用下方默认重量）</option>
      </select></div>
    <div class="inline-2">
      <div class="config-item"><label>固定计重 kg</label>
        <input type="number" min="0.01" step="0.01" value="${num(ch.forceWeightKg,0.1)}"
          ${ch.weightMode==='item'?'disabled':''}
          onchange="setShipChannelForceKg(this.value)"></div>
      <div class="config-item"><label>缺省重量 kg</label>
        <input type="number" min="0.01" step="0.01" value="${num(ch.defaultWeightKg,0.1)}"
          onchange="setShipChannelDefaultKg(this.value)"></div>
    </div>
    ${uiShipChannelKey !== '_default' ? `
    <div class="config-item"><label>批量写入商品重量并重算运费</label>
      <div class="ship-tier-actions">
        <input id="cfgBulkWeightKg" type="number" min="0.01" step="0.01" value="${num(ch.weightMode==='item'?ch.defaultWeightKg:ch.forceWeightKg,0.1)}" style="width:6.5rem">
        <button type="button" class="fx-btn" onclick="applyCfgChannelBulkWeight()">写入全部商品并重算运费</button>
      </div>
      <div style="font-size:11px;color:#94a3b8;line-height:1.5;margin-top:4px;">同步改写该供应链全部 SKU 重量，并按当前通道计重方式更新运费 / Dropship。</div>
    </div>` : ''}
    <div class="config-item"><label>运费档位公式（可编辑）</label>
      <textarea class="ship-tier-editor" rows="7" spellcheck="false"
        placeholder="每行：上限kg,单价¥/kg,操作费¥">${esc(tiersText)}</textarea>
      <div class="ship-tier-actions">
        <button type="button" class="fx-btn" onclick="setShipChannelTierFromText(this.parentNode.previousElementSibling.value)">💾 保存档位</button>
        <button type="button" class="fx-btn" onclick="copyBuiltinTiersToChannel()">载入内置价表</button>
        <button type="button" class="fx-btn" onclick="clearShipChannelCustomTiers()">恢复内置</button>
      </div>
      <div style="font-size:11px;color:#94a3b8;line-height:1.5;margin-top:4px;">
        公式：<b>运费 ¥ = 单价×计重kg + 操作费</b>。当前通道
        ${ch.customTiers && ch.customTiers.length ? '使用<strong>自定义档位</strong>' : '使用<strong>内置线路价表</strong>'}。
        ${SHIPPING_ZONES[ch.shipCountry] ? `<br>${SHIPPING_ZONES[ch.shipCountry].nameCn} · 时效 ${SHIPPING_ZONES[ch.shipCountry].eta} 工作日` : ''}
        ${SHIPPING_ZONES[ch.shipCountry] && SHIPPING_ZONES[ch.shipCountry].note ? `<br>⚠️ ${esc(SHIPPING_ZONES[ch.shipCountry].note)}` : ''}
      </div>
    </div>
  </div>

  <div class="config-section">
    <h4>🏬 仓储与订单处理（小秘云仓）</h4>
    <div class="config-item"><label>启用仓储成本</label>
      <select onchange="APP_CFG.warehouse.enabled=(this.value==='1');saveCfg();renderPages()">
        <option value="1" ${w.enabled?'selected':''}>启用</option>
        <option value="0" ${!w.enabled?'selected':''}>不启用</option></select></div>
    <div class="inline-2">
      <div class="config-item"><label>默认库位</label>
        <select onchange="APP_CFG.warehouse.defaultBin=this.value;saveCfg();renderPages()">
          ${BIN_TIERS.map(t=>`<option value="${t.name}" ${t.name===w.defaultBin?'selected':''}>${t.name} ¥${t.priceMonth}/月</option>`).join('')}
        </select></div>
      <div class="config-item"><label>每库位件数</label>
        <input type="number" min="1" step="1" value="${num(w.itemsPerBin,1)}" onchange="APP_CFG.warehouse.itemsPerBin=parseInt(this.value)||1;saveCfg();renderPages()"></div>
    </div>
    <div class="inline-2">
      <div class="config-item"><label>平均在仓天数</label>
        <input type="number" min="0" value="${num(w.turnoverDays,45)}" onchange="APP_CFG.warehouse.turnoverDays=parseInt(this.value)||0;saveCfg();renderPages()"></div>
      <div class="config-item"><label>订单处理费 (¥/票)</label>
        <input type="number" step="0.5" min="0" value="${num(w.orderHandlingFeeRmb,0)}" onchange="APP_CFG.warehouse.orderHandlingFeeRmb=parseFloat(this.value)||0;saveCfg();renderPages()"></div>
    </div>
    <div class="inline-2">
      <div class="config-item"><label>免租(前50 SKU)</label>
        <input type="number" min="0" value="${num(w.freeDaysFirst50,60)}" onchange="APP_CFG.warehouse.freeDaysFirst50=parseInt(this.value)||0;saveCfg();renderPages()"></div>
      <div class="config-item"><label>免租(第51起)</label>
        <input type="number" min="0" value="${num(w.freeDaysAfter50,7)}" onchange="APP_CFG.warehouse.freeDaysAfter50=parseInt(this.value)||0;saveCfg();renderPages()"></div>
    </div>
  </div>

  <div class="config-section">
    <h4>🛒 Etsy 平台费率</h4>
    <div class="inline-2">
      <div class="config-item"><label>交易费 %</label>
        <input type="number" step="0.1" value="${num(e.transactionPct,6.5)}" onchange="APP_CFG.etsy.transactionPct=parseFloat(this.value)||0;saveCfg();renderPages()"></div>
      <div class="config-item"><label>支付处理费 %</label>
        <input type="number" step="0.1" value="${num(e.paymentPct,3)}" onchange="APP_CFG.etsy.paymentPct=parseFloat(this.value)||0;saveCfg();renderPages()"></div>
    </div>
    <div class="inline-2">
      <div class="config-item"><label>支付固定费 $</label>
        <input type="number" step="0.05" value="${num(e.paymentFixedUsd,0.25)}" onchange="APP_CFG.etsy.paymentFixedUsd=parseFloat(this.value)||0;saveCfg();renderPages()"></div>
      <div class="config-item"><label>上架费 $</label>
        <input type="number" step="0.05" value="${num(e.listingFeeUsd,0.2)}" onchange="APP_CFG.etsy.listingFeeUsd=parseFloat(this.value)||0;saveCfg();renderPages()"></div>
    </div>
    <div class="config-item"><label>站内广告费 %</label>
      <input type="number" step="0.5" min="0" value="${num(e.adsPct,0)}" onchange="APP_CFG.etsy.adsPct=parseFloat(this.value)||0;saveCfg();renderPages()"></div>
  </div>

  <div class="config-section">
    <h4>💰 定价策略</h4>
    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:9px 10px;font-size:11.5px;line-height:1.6;color:#1e40af;margin-bottom:8px;">
      <b>核心规则</b>：零售价 $ = 总成本 ¥ × 倍数<br>
      倍数 1.0 表示「人民币数字直接当美金」（拿货 ¥100 → 零售 $100 级别）。
    </div>
    <div class="config-item">
      <label>定价倍数（零售 $ = 成本 ¥ × 倍数）<span class="val">${num(c.retailMultiplier,1).toFixed(2)}×</span></label>
      <input type="range" min="0.6" max="2" step="0.05" value="${num(c.retailMultiplier,1)}"
        oninput="APP_CFG.retailMultiplier=parseFloat(this.value);this.previousElementSibling.querySelector('.val').textContent=parseFloat(this.value).toFixed(2)+'×';saveCfg();renderPages()">
    </div>
    <div class="config-item">
      <label>代发折扣（代发价 ÷ 零售价）<span class="val">${Math.round(num(c.dropRate,0.70)*100)}%</span></label>
      <input type="range" min="50" max="95" step="1" value="${Math.round(num(c.dropRate,0.70)*100)}"
        oninput="APP_CFG.dropRate=parseFloat(this.value)/100;this.previousElementSibling.querySelector('.val').textContent=this.value+'%';saveCfg();renderPages()">
    </div>
    <div class="config-item">
      <label>团队佣金（按实收代发价）<span class="val">${num(c.commissionPct,0)}%</span></label>
      <input type="range" min="0" max="15" step="0.5" value="${num(c.commissionPct,0)}"
        oninput="APP_CFG.commissionPct=parseFloat(this.value);this.previousElementSibling.querySelector('.val').textContent=this.value+'%';saveCfg();renderPages()">
    </div>
    <div style="font-size:11px;color:#94a3b8;line-height:1.5;margin-top:2px;">当前默认：代发 = 零售 × 70%，团队佣金 0%。</div>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;font-size:11.5px;line-height:1.7;color:#475569;margin-top:6px;">
      <b>样例试算</b>（拿货 ¥30 · 当前通道计重）：<br>
      总成本 ¥${demo.totalCostRmb} × ${num(c.retailMultiplier,1).toFixed(2)} → 零售 $${demo.retail} · 代发 $${demo.drop}<br>
      <span style="color:${demo.myProfit>=0?'#059669':'#dc2626'};font-weight:700;">我的净利 $${demo.myProfit}（${demo.myMarginPct}%）</span>
      · 店主毛利 $${demo.resellerProfit}（${demo.resellerMarginPct}%）
    </div>
  </div>`;
}

let SETTINGS = { compName:'JURESO', bgStyle:'bg-gray', imgZoom:1.05, printRows:4, printCols:4 };

function saveSettings() {
  try { localStorage.setItem('b2b_settings_v6', JSON.stringify(SETTINGS)); } catch (e) {}
}
function loadSettings() {
  try {
    const s = localStorage.getItem('b2b_settings_v6');
    if (s) SETTINGS = Object.assign(SETTINGS, JSON.parse(s));
  } catch (e) {}
  // Auto-upgrade legacy 3-row print layout to 4 rows so A4 PDF fills denser.
  if (Number(SETTINGS.printRows) === 3) {
    SETTINGS.printRows = 4;
    try { saveSettings(); } catch (e) {}
  }
  if (!SETTINGS.printRows) SETTINGS.printRows = 4;
  if (!SETTINGS.printCols) SETTINGS.printCols = 4;
  // Brand default: replace placeholder company name with JURESO once.
  const legacyNames = ['YOUR COMPANY', 'Your Company', 'ChinaSupply Hub', 'ChinaSupply', ''];
  if (legacyNames.includes(String(SETTINGS.compName || '').trim())) {
    SETTINGS.compName = 'JURESO';
    try { saveSettings(); } catch (e) {}
  }
  // Soft-reset over-zoomed print defaults from the prior 1.28× bump.
  if (num(SETTINGS.imgZoom, 1) >= 1.25) {
    SETTINGS.imgZoom = 1.05;
    try { saveSettings(); } catch (e) {}
  }
  document.documentElement.style.setProperty('--img-zoom', num(SETTINGS.imgZoom, 1.05));
}

/* ============================================================
 *  PART 5 — 类目渲染与编辑
 * ============================================================ */

function toggleDrawer() {
  $cpro('sidebar').classList.toggle('open');
  $cpro('drawerMask').classList.toggle('show');
}

function toggleCatEdit() {
  catEditMode = !catEditMode;
  $cpro('catEditBtn').classList.toggle('active', catEditMode);
  $cpro('catEditBtn').textContent = catEditMode ? '✔ 完成' : '✏️ 编辑';
  if (!catEditMode) { clearDropIndicator(); dragState = null; }
  renderCategories();
}

function addMainCategory() {
  const n = prompt('新建一级类目名称：', '');
  if (!n || !n.trim()) return;
  if (categoryTree[n.trim()]) return toast('该类目已存在', 'warn');
  pushUndo('新建类目');
  categoryTree[n.trim()] = [];
  saveTree(); openCategory = n.trim(); renderCategories();
}
function addSubCategory(m) {
  const n = prompt(`在「${m}」下新建子类目：`, '');
  if (!n || !n.trim()) return;
  if ((categoryTree[m]||[]).includes(n.trim())) return toast('该子类已存在', 'warn');
  pushUndo('新建子类目');
  if (!categoryTree[m]) categoryTree[m] = [];
  categoryTree[m].push(n.trim());
  openCategory = m; saveTree(); renderCategories();
}
function renameMainCategory(o) {
  const n = prompt('重命名：', o);
  if (!n || !n.trim() || n.trim() === o) return;
  if (categoryTree[n.trim()]) return toast('该名称已存在', 'warn');
  pushUndo('重命名类目');
  const t = {};
  Object.keys(categoryTree).forEach(k => t[k === o ? n.trim() : k] = categoryTree[k]);
  categoryTree = t;
  parsedItems.forEach(i => { if (i.categoryL1 === o) i.categoryL1 = n.trim(); });
  if (currentCategory === o) currentCategory = n.trim();
  if (openCategory === o) openCategory = n.trim();
  saveTree(); saveItems(true); renderCategories(); renderPages();
}
function renameSubCategory(m, o) {
  const n = prompt('重命名：', o);
  if (!n || !n.trim() || n.trim() === o) return;
  if ((categoryTree[m]||[]).includes(n.trim())) return toast('该名称已存在', 'warn');
  pushUndo('重命名子类目');
  const a = categoryTree[m], i = a.indexOf(o);
  if (i > -1) a[i] = n.trim();
  parsedItems.forEach(it => { if (it.categoryL1 === m && it.categoryL2 === o) it.categoryL2 = n.trim(); });
  if (currentCategory === m && currentSubCategory === o) currentSubCategory = n.trim();
  saveTree(); saveItems(true); renderCategories(); renderPages();
}
function deleteMainCategory(m) {
  if (!confirm(`删除「${m}」？该分类下商品将移至「未分类」。`)) return;
  pushUndo('删除类目');
  delete categoryTree[m];
  parsedItems.forEach(i => { if (i.categoryL1 === m) { i.categoryL1 = '未分类'; i.categoryL2 = '未分类'; } });
  ensureUncategorized();
  if (currentCategory === m) { currentCategory = 'All'; currentSubCategory = 'All'; }
  if (openCategory === m) openCategory = null;
  saveTree(); saveItems(true); renderCategories(); renderPages();
}
function deleteSubCategory(m, s) {
  if (!confirm(`删除「${s}」？商品将移至该一级类目下其他子类。`)) return;
  pushUndo('删除子类目');
  const a = categoryTree[m] || [], i = a.indexOf(s);
  if (i > -1) a.splice(i, 1);
  const f = a.length ? a[0] : null;
  parsedItems.forEach(it => {
    if (it.categoryL1 === m && it.categoryL2 === s) {
      if (f) it.categoryL2 = f; else { it.categoryL1 = '未分类'; it.categoryL2 = '未分类'; }
    }
  });
  ensureUncategorized();
  if (currentCategory === m && currentSubCategory === s) currentSubCategory = 'All';
  saveTree(); saveItems(true); renderCategories(); renderPages();
}
function resetCategoryTree() {
  if (!confirm('恢复默认类目库？商品会按标题重新归类。')) return;
  pushUndo('恢复默认类目');
  categoryTree = cloneTree(DEFAULT_CATEGORY_TREE);
  parsedItems.forEach(it => { const r = autoCategorize(it.title, ''); it.categoryL1 = r.l1; it.categoryL2 = r.l2; });
  currentCategory = 'All'; currentSubCategory = 'All'; openCategory = null;
  saveTree(); saveItems(true); renderCategories(); renderPages();
}

function clearDropIndicator() {
  if (dropIndicator.el) dropIndicator.el.classList.remove('drop-before','drop-after','drop-inside');
  dropIndicator = { el:null, pos:null };
}
function setDropIndicator(el, pos) {
  if (dropIndicator.el === el && dropIndicator.pos === pos) return;
  clearDropIndicator(); if (!el) return;
  dropIndicator = { el, pos };
  el.classList.add(pos === 'before' ? 'drop-before' : pos === 'after' ? 'drop-after' : 'drop-inside');
}
function toggleCategory(m) {
  if (isDraggingCategory) return;
  if (openCategory === m) openCategory = null;
  else { openCategory = m; currentCategory = m; currentSubCategory = 'All'; }
  renderCategories(); renderPages();
}
function switchCategory(m, s) {
  if (isDraggingCategory) return;
  currentCategory = m; currentSubCategory = s; openCategory = m;
  renderCategories(); renderPages();
  $cpro('sidebar').classList.remove('open');
  $cpro('drawerMask').classList.remove('show');
}

/* ---------- 拖拽 ---------- */
(function initCategoryDrag() {
  const el = $cpro('categoryList');
  if (!el) return;
  el.addEventListener('dragstart', e => {
    if (!catEditMode) return;
    const handle = e.target.closest ? e.target.closest('.drag-handle') : null;
    if (!handle) return;
    dragState = { type: handle.dataset.dragType, main: handle.dataset.main, sub: handle.dataset.sub || null };
    isDraggingCategory = true;
    try { e.dataTransfer.setData('text/plain','cat-move'); e.dataTransfer.effectAllowed = 'move'; } catch (err) {}
    const itemEl = handle.closest('.cat-item, .sub-cat-item');
    if (itemEl) { itemEl.classList.add('dragging'); try { e.dataTransfer.setDragImage(itemEl,16,16); } catch (err) {} }
  });
  el.addEventListener('dragend', () => {
    isDraggingCategory = false; dragState = null; clearDropIndicator();
    document.querySelectorAll('#categoryList .dragging').forEach(x => x.classList.remove('dragging'));
  });
  el.addEventListener('dragover', e => {
    if (!catEditMode || !dragState) return;
    e.preventDefault();
    const tSub = e.target.closest ? e.target.closest('.sub-cat-item[data-main]') : null;
    const tMain = e.target.closest ? e.target.closest('.cat-item[data-main]') : null;
    if (dragState.type === 'main') {
      if (!tMain) return clearDropIndicator();
      if (!tMain.dataset.main || tMain.dataset.main === dragState.main) return clearDropIndicator();
      const r = tMain.getBoundingClientRect();
      setDropIndicator(tMain, e.clientY < r.top + r.height/2 ? 'before' : 'after');
      e.dataTransfer.dropEffect = 'move'; return;
    }
    if (dragState.type === 'sub') {
      if (tSub) {
        if (tSub.dataset.main === dragState.main && tSub.dataset.sub === dragState.sub) return clearDropIndicator();
        const r = tSub.getBoundingClientRect();
        setDropIndicator(tSub, e.clientY < r.top + r.height/2 ? 'before' : 'after');
        e.dataTransfer.dropEffect = 'move'; return;
      }
      if (tMain) { setDropIndicator(tMain,'inside'); e.dataTransfer.dropEffect = 'move'; return; }
      clearDropIndicator();
    }
  });
  el.addEventListener('dragleave', e => {
    if (!dragState) return;
    if (!e.relatedTarget || !e.currentTarget.contains(e.relatedTarget)) clearDropIndicator();
  });
  el.addEventListener('drop', e => {
    if (!catEditMode || !dragState) return;
    e.preventDefault();
    const ind = dropIndicator; clearDropIndicator();
    if (!ind.el) return;
    pushUndo('调整类目顺序');
    if (dragState.type === 'main') {
      if (!ind.el.classList.contains('cat-item')) return;
      const to = ind.el.dataset.main;
      if (!to || to === dragState.main) return;
      moveMainCategory(dragState.main, to, ind.pos);
    } else if (dragState.type === 'sub') {
      if (ind.el.classList.contains('sub-cat-item')) moveSubCategory(dragState.main, dragState.sub, ind.el.dataset.main, ind.el.dataset.sub, ind.pos);
      else if (ind.el.classList.contains('cat-item')) moveSubCategory(dragState.main, dragState.sub, ind.el.dataset.main, null, 'inside');
    }
    dragState = null; isDraggingCategory = false;
  });
})();

function moveMainCategory(from, to, position) {
  if (from === to) return;
  const keys = Object.keys(categoryTree);
  const fi = keys.indexOf(from); if (fi === -1) return;
  keys.splice(fi, 1);
  let ti = keys.indexOf(to); if (ti === -1) return;
  if (position === 'after') ti += 1;
  keys.splice(ti, 0, from);
  const nt = {}; keys.forEach(k => nt[k] = categoryTree[k]);
  categoryTree = nt; saveTree(); renderCategories();
}
function moveSubCategory(fromMain, fromSub, targetMain, targetSub, position) {
  if (!categoryTree[fromMain] || !categoryTree[fromMain].includes(fromSub)) return;
  if (fromMain === targetMain) {
    if (!targetSub || fromSub === targetSub) return;
    const arr = categoryTree[fromMain], fi = arr.indexOf(fromSub); if (fi === -1) return;
    arr.splice(fi,1);
    let ti = arr.indexOf(targetSub);
    if (ti === -1) arr.push(fromSub);
    else { if (position === 'after') ti += 1; arr.splice(ti,0,fromSub); }
    openCategory = fromMain; saveTree(); renderCategories(); return;
  }
  if (!categoryTree[targetMain]) return;
  if ((categoryTree[targetMain]||[]).includes(fromSub)) {
    if (!confirm('目标类目下已存在同名子类，是否合并？')) return;
    parsedItems.forEach(it => { if (it.categoryL1 === fromMain && it.categoryL2 === fromSub) it.categoryL1 = targetMain; });
    const src = categoryTree[fromMain], fi = src.indexOf(fromSub);
    if (fi > -1) src.splice(fi,1);
    if (currentCategory === fromMain && currentSubCategory === fromSub) currentCategory = targetMain;
    openCategory = targetMain; saveTree(); saveItems(true); renderCategories(); renderPages(); return;
  }
  const src = categoryTree[fromMain], fi = src.indexOf(fromSub); if (fi === -1) return;
  src.splice(fi,1);
  const dest = categoryTree[targetMain] = categoryTree[targetMain] || [];
  if (targetSub && dest.includes(targetSub)) {
    let ti = dest.indexOf(targetSub);
    if (position === 'after') ti += 1;
    dest.splice(ti,0,fromSub);
  } else dest.push(fromSub);
  parsedItems.forEach(it => { if (it.categoryL1 === fromMain && it.categoryL2 === fromSub) it.categoryL1 = targetMain; });
  if (currentCategory === fromMain && currentSubCategory === fromSub) currentCategory = targetMain;
  openCategory = targetMain; saveTree(); saveItems(true); renderCategories(); renderPages();
}

function renderCategories() {
  const list = $cpro('categoryList');
  const counts = {};
  parsedItems.forEach(i => { const k = i.categoryL1 + '|' + i.categoryL2; counts[k] = (counts[k]||0) + 1; });
  let html = '';
  if (catEditMode) {
    html += `<div class="cat-edit-bar">
      <button onclick="addMainCategory()">➕ 新建一级类目</button>
      <button onclick="resetCategoryTree()">↺ 恢复默认</button>
      <div class="cat-edit-hint">💡 拖拽 ⠿ 手柄调整顺序，子类可拖到其他一级类目下。</div>
    </div>`;
  }
  html += `<div class="cat-item ${currentCategory==='All'?'active':''}" style="font-weight:bold;" onclick="switchCategory('All','All')">
    <div class="cat-left"><span class="cat-name">全部商品</span></div>
    <span class="cat-count">${parsedItems.length}</span></div>`;

  Object.keys(categoryTree).forEach(m => {
    const subs = categoryTree[m] || [], isOpen = openCategory === m, act = currentCategory === m;
    let cnt = 0; subs.forEach(s => cnt += counts[m+'|'+s] || 0);
    const ops = catEditMode ? `<span class="cat-ops">
      <button onclick="event.stopPropagation();addSubCategory(${A(m)})" title="添加子类">＋</button>
      <button onclick="event.stopPropagation();renameMainCategory(${A(m)})" title="重命名">✎</button>
      <button class="del" onclick="event.stopPropagation();deleteMainCategory(${A(m)})" title="删除">×</button></span>` : '';
    html += `<div class="cat-group">
      <div class="cat-item ${act?'active':''} ${isOpen?'open':''}" data-main="${esc(m)}" onclick="toggleCategory(${A(m)})">
        <div class="cat-left">
          ${catEditMode?`<span class="drag-handle" draggable="true" data-drag-type="main" data-main="${esc(m)}" onclick="event.stopPropagation()">⠿</span>`:''}
          <span class="arrow">▶</span><span class="cat-name">${esc(m)}</span>
        </div>
        <div class="cat-right"><span class="cat-count">${cnt}</span>${ops}</div>
      </div>
      <div class="sub-cats ${isOpen?'open':''}">`;
    if (!subs.length && catEditMode) html += `<div class="sub-cat-item empty" onclick="event.stopPropagation();addSubCategory(${A(m)})">＋ 添加子类目</div>`;
    subs.forEach(s => {
      const sAct = currentCategory === m && currentSubCategory === s;
      const sCnt = counts[m+'|'+s] || 0;
      const sOps = catEditMode ? `<span class="cat-ops">
        <button onclick="event.stopPropagation();renameSubCategory(${A(m)},${A(s)})">✎</button>
        <button class="del" onclick="event.stopPropagation();deleteSubCategory(${A(m)},${A(s)})">×</button></span>` : '';
      html += `<div class="sub-cat-item ${sAct?'active':''}" data-main="${esc(m)}" data-sub="${esc(s)}" onclick="switchCategory(${A(m)},${A(s)})">
        <span class="sub-left">
          ${catEditMode?`<span class="drag-handle" draggable="true" data-drag-type="sub" data-main="${esc(m)}" data-sub="${esc(s)}" onclick="event.stopPropagation()">⠿</span>`:''}
          <span class="sub-name">${esc(s)}</span>
        </span>
        <span class="sub-right"><span class="cat-count">${sCnt}</span>${sOps}</span>
      </div>`;
    });
    html += `</div></div>`;
  });
  list.innerHTML = html;
  $cpro('totalCount').textContent = parsedItems.length + ' 款';
}

/* ============================================================
 *  PART 6 — 解析（统一列识别 + 价格安全解析）
 * ============================================================ */

/** 从各种脏格式里安全提取价格：支持 1,299 / ¥12.5 / $12.50-18.00 / 12.5元 */
function parsePrice(raw) {
  if (raw == null || raw === '') return 0;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  let s = String(raw).trim();
  // 去掉货币符号与千分位
  s = s.replace(/[¥$￥,，\s]/g, '');
  // 取第一个数字（含小数）
  const m = s.match(/\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
}

/** 从字符串里提取图片 URL */
function extractImg(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  const m = s.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp|gif|avif|bmp)(?:\?[^\s"'<>]*)?/i);
  if (m) return m[0];
  const m2 = s.match(/https?:\/\/[^\s"'<>]+/i);
  if (m2) return m2[0];
  return '';
}

/** 统一表头识别，返回列索引映射 */
function detectColumns(headers) {
  const find = (...res) => {
    for (const re of res) {
      const i = headers.findIndex(h => re.test(String(h || '')));
      if (i !== -1) return i;
    }
    return -1;
  };
  const findNot = (re, reject) => headers.findIndex((h) => {
    const s = String(h || '');
    return re.test(s) && !(reject && reject.test(s));
  });
  return {
    titleIdx: find(/商品标题|产品标题|标题|品名|名称|Title|Product\s*Name/i, /Name/i),
    priceIdx: findNot(/代发价|拿货价|成本价|进价|价格|售价|单价|Price|Cost/i, /SKU价|变体价|规格价|属性价/),
    imgIdx: find(/图片地址|图片链接|主图|图片|Image|Pic|Photo/i),
    catIdx: find(/一级类目|二级类目|类目|分类|Category/i),
    link1688Idx: find(/宝贝链接|1688链接|采购链接|货源链接|商品链接|详情链接|Product\s*URL|URL|链接/i),
    weightIdx: find(/重量|毛重|净重|Weight/i),
    volumeIdx: find(/体积|容量|Volume/i),
    sizeIdx: find(/尺寸|长宽高|包装尺寸|Size|Dimension/i),
    specIdx: findNot(/规格|SKU信息|SKU规格|颜色分类|颜色|尺码|变体/i, /价格|价$|尺寸|体积|重量/),
    skuIdx: findNot(/货号|SKU编码|商品编码|商家编码|规格编码|宝贝\s*ID|商品\s*ID|offer\s*id|^SKU$/i, /价|金额|价格|名称|标题/),
    skuPriceIdx: find(/SKU价|变体价|规格价|属性价|SKU价格/i),
    craftIdx: find(/工艺|制作工艺|Craft|Technique|Process/i),
    supplierIdx: find(/供应商名称|供应商|厂家|工厂|店铺名|店铺|货源|供应链|Seller|Vendor|Supplier|Shop\s*Name|Store/i),
  };
}

/** 从尺寸字符串解析 cm 三边：支持 30x20x10 / 30*20*10cm / 300*200*100mm */
function parseDims(raw) {
  if (!raw) return null;
  const s = String(raw);
  const m = s.match(/(\d+(?:\.\d+)?)\s*[*x×X]\s*(\d+(?:\.\d+)?)\s*[*x×X]\s*(\d+(?:\.\d+)?)\s*(mm|cm|m)?/i);
  if (!m) return null;
  let d = [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
  const unit = (m[4] || 'cm').toLowerCase();
  if (unit === 'mm') d = d.map(x => x / 10);
  if (unit === 'm') d = d.map(x => x * 100);
  return d;
}

/** 重量统一转 kg：支持 300g / 0.3kg / 300克 */
function parseWeight(raw) {
  if (raw == null || raw === '') return 0;
  if (typeof raw === 'number') return raw > 50 ? raw / 1000 : raw; // 数字>50 认为是克
  const s = String(raw).trim().toLowerCase();
  const m = s.match(/(\d+(?:\.\d+)?)/);
  if (!m) return 0;
  const v = parseFloat(m[1]);
  if (/g(?!\w)|克/.test(s) && !/kg|千克/.test(s)) return v / 1000;
  return v > 50 ? v / 1000 : v;
}

/** 行 → item */
function buildItem(row, cols, fallbackCat, meta) {
  const title = String(row[cols.titleIdx] ?? '').trim();
  if (!title) return null;

  const mainPriceIdx = cols.priceIdx !== -1 ? cols.priceIdx : cols.skuPriceIdx;
  const price = parsePrice(mainPriceIdx !== -1 ? row[mainPriceIdx] : '');
  const priceRawCell = mainPriceIdx !== -1 ? row[mainPriceIdx] : '';
  const skuPriceCell = cols.skuPriceIdx !== -1 ? row[cols.skuPriceIdx] : '';

  let src = '';
  if (cols.imgIdx !== -1) src = extractImg(row[cols.imgIdx]);

  let link1688 = cols.link1688Idx !== -1 ? String(row[cols.link1688Idx] ?? '').trim() : '';
  if (link1688.startsWith('//')) link1688 = 'https:' + link1688;

  const catRaw = cols.catIdx !== -1 ? row[cols.catIdx] : fallbackCat;
  const { l1, l2 } = autoCategorize(title, String(catRaw || ''));

  // 重量 / 尺寸
  let weightKg = 0, dimsCm = null, volumeCm3 = 0;
  if (cols.weightIdx !== -1) weightKg = parseWeight(row[cols.weightIdx]);
  if (cols.sizeIdx !== -1) dimsCm = parseDims(row[cols.sizeIdx]);
  let specText = '';
  if (cols.specIdx !== -1) {
    const rawSpec = row[cols.specIdx];
    if (!dimsCm) {
      const parsedDim = parseDims(rawSpec);
      if (parsedDim) dimsCm = parsedDim;
    }
    if (!parseDims(rawSpec)) specText = String(rawSpec ?? '').trim();
  }
  if (cols.volumeIdx !== -1) volumeCm3 = num(row[cols.volumeIdx], 0);
  if (!volumeCm3 && dimsCm) volumeCm3 = dimsCm[0] * dimsCm[1] * dimsCm[2];
  // 无尺寸但有重量 → 粗估体积（按常见密度 ~0.3 g/cm³ 的泡货估算）
  if (!volumeCm3 && weightKg > 0) volumeCm3 = Math.max(50, weightKg * 1000 / 0.3);

  const craftRaw = cols.craftIdx !== -1 ? String(row[cols.craftIdx] ?? '').trim() : '';
  const supplierRaw = cols.supplierIdx !== -1 ? String(row[cols.supplierIdx] ?? '').trim() : '';
  const skuCode = cols.skuIdx !== -1 ? String(row[cols.skuIdx] ?? '').trim() : '';
  const item = {
    title,
    categoryL1: l1, categoryL2: l2,
    rawPrice: price,
    src: safeSrc(src),
    link1688,
    weightKg, dimsCm, volumeCm3,
    customPrices: {},
    desc: '',
    craft: normalizeCraftName(craftRaw),
    supplier: normalizeSupplierName(supplierRaw),
    titleZh: titleHasChinese(title) ? title : '',
    skuCode,
    _seq: meta.seq
  };
  const offerRaw = String(skuPriceCell ?? '').trim() ? skuPriceCell : priceRawCell;
  if (typeof CatalogSku !== 'undefined' && CatalogSku.annotateCatalogItem) {
    CatalogSku.annotateCatalogItem(item, { priceRaw: offerRaw, specText, skuCode });
    if (String(skuPriceCell ?? '').trim() && priceRawCell && String(priceRawCell) !== String(skuPriceCell)) {
      const mainParsed = CatalogSku.parsePriceCell(priceRawCell);
      if (mainParsed.range && !(item.skuOffers && item.skuOffers.length >= 2)) {
        item.priceDetail = 'range';
        item.priceRange = mainParsed.range;
        item.priceRaw = String(priceRawCell).trim().slice(0, 500);
      }
    }
  } else {
    item.priceRaw = String(offerRaw ?? '');
    item.specText = specText;
  }
  return item;
}

function normalizeTitleKey(title) {
  return String(title || '')
    .trim()
    .toLowerCase()
    .replace(/[\s\u3000]+/g, ' ')
    .replace(/[“”"']/g, '')
    .slice(0, 80);
}

function titleHasChinese(title) {
  return /[\u4e00-\u9fa5]/.test(String(title || ''));
}

function priceKey(it) {
  return String(Math.round(num(it && it.rawPrice, 0) * 100) / 100);
}

function supplierKeyShort(it) {
  return String(normalizeSupplierName(
    (it && (it.supplier || it.supplier_name || it.shop || '')) || '',
  )).slice(0, 40);
}

/** Image+price key — ignores title language so 中文/英文双胞胎 can merge. */
function mediaFingerprint(it) {
  const price = priceKey(it);
  const img = String((it && it.src) || '');
  if (/^https?:\/\//i.test(img) || img.startsWith('//')) {
    const u = img
      .replace(/^\/\//, 'https://')
      .split('?')[0]
      .replace(/\/+$/, '')
      .slice(0, 200);
    if (u) return 'I|' + u + '|' + price;
  }
  if (/^data:image\//i.test(img) && img.length > 64) {
    return 'D|' + img.length + '|' + img.slice(0, 56) + '|' + img.slice(-28) + '|' + price;
  }
  return '';
}

/** Chinese original title key — survives after title is translated to English. */
function titleZhMatchKey(zhTitle, it, withSupplier) {
  const zh = normalizeTitleKey(zhTitle);
  if (!zh || !titleHasChinese(zhTitle)) return '';
  const base = 'Z|' + zh.slice(0, 80) + '|' + priceKey(it);
  if (withSupplier === false) return 'Z0|' + zh.slice(0, 80) + '|' + priceKey(it);
  return base + '|' + supplierKeyShort(it);
}

/**
 * All keys that can identify the same product across re-imports / ZH↔EN titles.
 * Includes supplier-agnostic keys — supplier label drift was leaving exact twins.
 */
function collectMatchKeys(it) {
  if (!it) return [];
  const keys = [];
  const link = String(it.link1688 || it.offer_id || it.product_id || it.item_id || '')
    .trim()
    .toLowerCase()
    .replace(/[?#].*$/, '');
  if (link) keys.push('L|' + link.slice(0, 180));

  // Image+price only — never image-alone (shared CDN thumbs caused false skips).
  const media = mediaFingerprint(it);
  if (media) keys.push(media);

  const zhStored = String(it.titleZh || '').trim();
  if (zhStored) {
    const zk = titleZhMatchKey(zhStored, it, true);
    const zk0 = titleZhMatchKey(zhStored, it, false);
    if (zk) keys.push(zk);
    if (zk0) keys.push(zk0);
  }

  const title = String(it.title || '').trim();
  if (titleHasChinese(title)) {
    const zk = titleZhMatchKey(title, it, true);
    const zk0 = titleZhMatchKey(title, it, false);
    if (zk) keys.push(zk);
    if (zk0) keys.push(zk0);
  } else if (title) {
    const en = normalizeTitleKey(title);
    keys.push('E|' + en + '|' + priceKey(it) + '|' + supplierKeyShort(it));
    keys.push('E0|' + en + '|' + priceKey(it));
  }
  // Exact current title + price (catches two identical Chinese rows even if supplier differs)
  if (title) {
    keys.push('X0|' + normalizeTitleKey(title).slice(0, 80) + '|' + priceKey(it));
  }
  // Pre-translated English (from prepareItemsForDedupe) matches already-English catalog rows.
  if (it._matchEn) {
    const en = normalizeTitleKey(it._matchEn);
    keys.push('E|' + en + '|' + priceKey(it) + '|' + supplierKeyShort(it));
    keys.push('E0|' + en + '|' + priceKey(it));
  }

  return Array.from(new Set(keys.filter(Boolean)));
}

/**
 * Before dedupe: remember titleZh and pre-translate Chinese → English match key
 * so re-importing an untranslated Excel hits the existing English product.
 */
async function prepareItemsForDedupe(items) {
  const list = Array.isArray(items) ? items : [];
  const need = list.filter((it) => it && titleHasChinese(it.title));
  need.forEach((it) => {
    if (!it.titleZh) it.titleZh = String(it.title || '').trim();
  });
  if (!need.length) return list;
  try {
    await fetchTranslationBatch(need.map((it) => String(it.title || '').trim()));
  } catch (e) {}
  need.forEach((it) => {
    const zh = String(it.title || '').trim();
    const en = acceptTranslation(zh, translateCache.get(zh));
    if (en) it._matchEn = en;
  });
  return list;
}

/**
 * Primary dedupe key. Prefer 1688 link, then image+price, then titleZh, then title.
 * Never use blob: URLs — they change every import.
 */
function fingerprint(it) {
  const keys = collectMatchKeys(it);
  if (keys.length) return keys[0];
  return 'T|' + normalizeTitleKey(it && it.title) + '|' + priceKey(it) + '|' + supplierKeyShort(it);
}

function findIndexedItem(it, keyToIdx) {
  const keys = collectMatchKeys(it);
  if (!keys.length) {
    const fp = fingerprint(it);
    return keyToIdx.has(fp) ? keyToIdx.get(fp) : -1;
  }
  for (let i = 0; i < keys.length; i += 1) {
    if (keyToIdx.has(keys[i])) return keyToIdx.get(keys[i]);
  }
  return -1;
}

function indexItemMatchKeys(it, idx, keyToIdx) {
  const keys = collectMatchKeys(it);
  if (!keys.length) {
    keyToIdx.set(fingerprint(it), idx);
    return;
  }
  keys.forEach((k) => {
    if (!keyToIdx.has(k)) keyToIdx.set(k, idx);
  });
}

/** Keep the better of two duplicate rows (prefer English title, http image, 1688 link). */
function mergeDuplicateItems(a, b) {
  if (!a) return b;
  if (!b) return a;
  let keep = a;
  let other = b;
  const aZh = titleHasChinese(a.title);
  const bZh = titleHasChinese(b.title);
  if (aZh && !bZh) {
    keep = b;
    other = a;
  } else if (!aZh && bZh) {
    keep = a;
    other = b;
  } else if (!String(a.link1688 || '') && String(b.link1688 || '')) {
    keep = b;
    other = a;
  } else if (!/^https?:\/\//i.test(String(a.src || '')) && /^https?:\/\//i.test(String(b.src || ''))) {
    keep = b;
    other = a;
  }
  // Remember Chinese original so later re-imports of the ZH Excel still match.
  const zhCand = [keep.titleZh, other.titleZh, aZh ? a.title : '', bZh ? b.title : '']
    .map((x) => String(x || '').trim())
    .find((x) => x && titleHasChinese(x));
  if (zhCand) keep.titleZh = zhCand;

  if (!keep.link1688 && other.link1688) keep.link1688 = other.link1688;
  if ((!keep.src || keep.src.startsWith('blob:')) && other.src && !String(other.src).startsWith('blob:')) {
    keep.src = other.src;
  }
  // Never replace an English title with Chinese on re-import.
  if (titleHasChinese(keep.title) && !titleHasChinese(other.title) && other.title) {
    keep.title = other.title;
  }
  const keepSup = supplierOfItem(keep);
  const otherSup = supplierOfItem(other);
  if (keepSup === '未标注供应链' && otherSup !== '未标注供应链') {
    keep.supplier = other.supplier || other.supplier_name || other.shop || otherSup;
    keep.supplier_name = keep.supplier;
    keep.shop = keep.supplier;
  }
  if (!keep.source_file && other.source_file) keep.source_file = other.source_file;
  // Keep the larger known weight so re-import / refresh never drops supplier bulk weights.
  const wKeep = num(keep.weightKg, 0);
  const wOther = num(other.weightKg, 0);
  if (wOther > wKeep) keep.weightKg = wOther;
  if (typeof CatalogSku !== 'undefined' && CatalogSku.mergeSkuMeta) {
    CatalogSku.mergeSkuMeta(keep, other);
  }
  try { delete keep._matchEn; } catch (e) { keep._matchEn = undefined; }
  return keep;
}

function catalogCapacityCheck(extraCount) {
  const next = parsedItems.length + Math.max(0, Number(extraCount) || 0);
  if (next > CATALOG_ABSOLUTE_MAX) {
    return {
      ok: false,
      level: 'block',
      msg: `画册已达上限约 ${CATALOG_ABSOLUTE_MAX} 款（浏览器本地存储）。请先「去重」或「清空」后再导入。当前 ${parsedItems.length} 款。`,
    };
  }
  if (next > CATALOG_HARD_LIMIT) {
    return {
      ok: true,
      level: 'hard',
      msg: `提示：将超过 ${CATALOG_HARD_LIMIT} 款，页面容易卡顿。建议控制在 ${CATALOG_SOFT_LIMIT}–${CATALOG_HARD_LIMIT} 款，或分供应链分批做画册。`,
    };
  }
  if (next > CATALOG_SOFT_LIMIT) {
    return {
      ok: true,
      level: 'soft',
      msg: `提示：超过 ${CATALOG_SOFT_LIMIT} 款后预览/店铺规划会变慢。当前将到 ${next} 款。`,
    };
  }
  return { ok: true, level: 'ok', msg: '' };
}

function dedupeAndAppend(newItems) {
  const list = Array.isArray(newItems) ? newItems : [];
  const cap = catalogCapacityCheck(list.length);
  if (!cap.ok) {
    toast(cap.msg, 'err', 6000);
    return { added: 0, skipped: list.length, updated: 0, blocked: true };
  }
  const byKey = new Map();
  parsedItems.forEach((it, idx) => { indexItemMatchKeys(it, idx, byKey); });
  let added = 0;
  let skipped = 0;
  let updated = 0;
  for (let i = 0; i < list.length; i += 1) {
    if (parsedItems.length >= CATALOG_ABSOLUTE_MAX) {
      skipped += list.length - i;
      toast(`已达 ${CATALOG_ABSOLUTE_MAX} 款上限，剩余未导入`, 'warn', 5000);
      break;
    }
    const it = list[i];
    // Preserve Chinese original on the incoming row for future re-imports.
    if (titleHasChinese(it.title) && !it.titleZh) it.titleZh = String(it.title).trim();
    const existingIdx = findIndexedItem(it, byKey);
    if (existingIdx >= 0) {
      const before = parsedItems[existingIdx];
      const merged = mergeDuplicateItems(before, it);
      parsedItems[existingIdx] = merged;
      indexItemMatchKeys(merged, existingIdx, byKey);
      const changed = merged.title !== before.title
        || merged.src !== before.src
        || merged.link1688 !== before.link1688
        || merged.titleZh !== before.titleZh
        || supplierOfItem(merged) !== supplierOfItem(before);
      if (changed) updated += 1;
      else skipped += 1;
      continue;
    }
    const idx = parsedItems.length;
    parsedItems.push(it);
    indexItemMatchKeys(it, idx, byKey);
    added += 1;
  }
  if (cap.level === 'hard' || cap.level === 'soft') toast(cap.msg, 'warn', 5200);
  return { added, skipped, updated, blocked: false };
}

/** Sync collapse using current match keys (no network). */
function collapseDuplicatesByKeys() {
  const byKey = new Map();
  const keep = [];
  parsedItems.forEach((it) => {
    if (!it) return;
    if (titleHasChinese(it.title) && !it.titleZh) it.titleZh = String(it.title).trim();
    const hit = findIndexedItem(it, byKey);
    if (hit >= 0) {
      keep[hit] = mergeDuplicateItems(keep[hit], it);
      indexItemMatchKeys(keep[hit], hit, byKey);
      return;
    }
    const idx = keep.length;
    keep.push(it);
    indexItemMatchKeys(it, idx, byKey);
  });
  keep.forEach((it) => { try { delete it._matchEn; } catch (e) {} });
  return keep;
}

function applyCollapsedCatalog(keep, removed) {
  parsedItems = keep;
  shopPlan = { version: 5, maxPerShop: SHOP_MAX_PRODUCTS, groupBy: shopPlan.groupBy || 'theme', builtAt: '', shops: [] };
  try { saveShopPlan(); } catch (e) {}
  logoScanResults = [];
  selectedScanIdxs = new Set();
  selectedItemKeys = new Set();
  saveItems(true);
  renderCategories();
  renderPages();
  try { renderSupplierDirectory(); } catch (e) {}
  try { renderShopPlanList(); } catch (e) {}
  return removed;
}

/**
 * Collapse duplicates in place.
 * Pre-translates Chinese titles so ZH/EN twins merge even without titleZh history.
 * @param {{ silent?: boolean }} opts silent=true skips confirm (used after translate / boot).
 * @returns {Promise<number>} removed count
 */
async function dedupeCatalogInPlace(opts) {
  opts = opts || {};
  if (!parsedItems.length) {
    if (!opts.silent) toast('没有商品可去重', 'warn');
    return 0;
  }
  if (!opts.silent) toast('正在识别重复（对齐中英文标题）…', 'ok', 2200);
  try {
    await prepareItemsForDedupe(parsedItems);
  } catch (e) {}

  const before = parsedItems.length;
  const keep = collapseDuplicatesByKeys();
  const removed = before - keep.length;
  if (!removed) {
    if (!opts.silent) toast('未发现可合并重复。若仍看到双胞胎，请再点一次或检查是否不同价格。', 'ok', 4500);
    return 0;
  }
  if (!opts.silent && !confirm(`发现 ${removed} 款重复（含同图/同标题/中英双胞胎），确认合并并保留 ${keep.length} 款？`)) {
    parsedItems.forEach((it) => { try { delete it._matchEn; } catch (e) {} });
    return 0;
  }
  if (!opts.silent) pushUndo('去除重复商品');
  applyCollapsedCatalog(keep, removed);
  if (!opts.silent) {
    toast(`已去重：合并删除 ${removed} 款，剩余 ${keep.length} 款。请重新点店铺规划。`, 'ok', 5000);
  }
  return removed;
}

/* ---------- 粘贴解析 ---------- */

/* ---------- Excel 解析（含图片锚点匹配） ---------- */
async function parseExcelFile(file) {
  const buf = await file.arrayBuffer();
  // SheetJS parse is sync — yield once so the loading UI can paint.
  await new Promise((r) => setTimeout(r, 0));
  const wb = XLSX.read(buf, { type: 'array' });

  let imgs = [];
  const anchorMap = {}; // { sheetIndex: { rowIndex: objectURL } }

  // One JSZip pass: media as Blob objectURLs (much faster than base64 strings).
  try {
    const zip = await JSZip.loadAsync(buf);
    const mediaTasks = [];
    zip.forEach((p, entry) => {
      if (p.startsWith('xl/media/') && !entry.dir && /\.(png|jpe?g|webp|gif|bmp)$/i.test(p)) {
        mediaTasks.push(
          entry.async('blob').then((blob) => {
            const ext = p.split('.').pop().toLowerCase();
            const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
            const typed = blob.type ? blob : new Blob([blob], { type: mime });
            return { path: p, data: URL.createObjectURL(typed) };
          }),
        );
      }
    });
    imgs = await Promise.all(mediaTasks);

    const wbXml = (await zip.file('xl/workbook.xml')?.async('string')) || '';
    const relXml = (await zip.file('xl/_rels/workbook.xml.rels')?.async('string')) || '';
    const rels = {};
    (relXml.match(/<Relationship[^>]*>/g) || []).forEach((r) => {
      const id = (r.match(/Id="([^"]+)"/) || [])[1];
      const tgt = (r.match(/Target="([^"]+)"/) || [])[1];
      if (id && tgt) rels[id] = tgt.replace(/^\/?(xl\/)?/, '');
    });
    const sheetEntries = [];
    (wbXml.match(/<sheet[^>]*>/g) || []).forEach((s, idx) => {
      const rid = (s.match(/r:id="([^"]+)"/) || [])[1];
      if (rid && rels[rid]) sheetEntries.push({ idx, path: 'xl/' + rels[rid] });
    });

    let imgCursor = 0;
    for (const se of sheetEntries) {
      const sheetPath = se.path.replace('xl/', '');
      const sheetXml = (await zip.file('xl/' + sheetPath)?.async('string')) || '';
      const drawRid = (sheetXml.match(/<drawing[^>]*r:id="([^"]+)"/) || [])[1];
      if (!drawRid) continue;
      const sheetRelsPath = 'xl/worksheets/_rels/' + sheetPath.split('/').pop() + '.rels';
      const sheetRels = (await zip.file(sheetRelsPath)?.async('string')) || '';
      const drawTarget = (sheetRels.match(new RegExp(`Id="${drawRid}"[^>]*Target="([^"]+)"`)) || [])[1]
        || (sheetRels.match(new RegExp(`Target="([^"]+)"[^>]*Id="${drawRid}"`)) || [])[1];
      if (!drawTarget) continue;
      const drawPath = 'xl/' + drawTarget.replace(/^\/?(xl\/)?/, '').replace(/^\.\.\//, '');
      const drawXml = (await zip.file(drawPath)?.async('string')) || '';
      const anchors = drawXml.match(/<(?:twoCellAnchor|oneCellAnchor|absoluteAnchor)[\s\S]*?<\/(?:twoCellAnchor|oneCellAnchor|absoluteAnchor)>/g) || [];
      anchorMap[se.idx] = anchorMap[se.idx] || {};
      anchors.forEach((a) => {
        const rowM = a.match(/<xdr:from>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>/);
        if (!rowM) { imgCursor += 1; return; }
        const rowIdx = parseInt(rowM[1], 10);
        if (imgs[imgCursor]) {
          anchorMap[se.idx][rowIdx] = imgs[imgCursor].data;
          imgCursor += 1;
        }
      });
    }
  } catch (e) {
    console.warn('读取内嵌图片失败', e);
  }

  const items = [];
  let seq = 0;
  wb.SheetNames.forEach((sn, sheetIdx) => {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' });
    if (rows.length < 2) return;
    const headers = rows[0].map((x) => String(x).trim());
    const cols = detectColumns(headers);
    if (cols.titleIdx === -1) return;

    for (let i = 1; i < rows.length; i += 1) {
      const r = rows[i];
      if (!r || !r.length) continue;
      const it = buildItem(r, cols, '', { seq: ++seq });
      if (!it) continue;
      // Prefer remote URL already on the row; else anchored embedded image.
      if (!it.src || !/^https?:\/\//i.test(it.src)) {
        const anchored = anchorMap[sheetIdx] && anchorMap[sheetIdx][i];
        if (anchored) it.src = anchored;
      }
      items.push(it);
    }
  });

  const hasAnchor = Object.keys(anchorMap).some((k) => Object.keys(anchorMap[k] || {}).length);
  if (!hasAnchor && imgs.length) {
    let k = 0;
    items.forEach((it) => {
      if (!it.src && k < imgs.length) it.src = imgs[k++].data;
    });
  }

  // File name only fills unlabeled rows; Excel「供应商」column wins when present.
  applySupplierFromImportFile(items, file && file.name);
  return items;
}

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) || 1 }, async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

/* ---------- 批量导入 Excel ---------- */

/* ---------- JSON 存档导入（合并类目，不覆盖） ---------- */



/* ============================================================
 *  PART 7 — 渲染卡片
 * ============================================================ */

function fmt(n) { return (Math.round((num(n) + Number.EPSILON) * 100) / 100).toFixed(2); }

function supplierLabel(item) {
  const s = supplierOfItem(item);
  return s && s !== '未标注供应链' ? s : '';
}

function supplierLabelShort(item) {
  const full = supplierLabel(item);
  return full ? shortSupplierLabel(full) : '';
}

function renderItemCardHtml(item, idx, bg) {
  // Customer-facing cards/PDF must NOT show internal margin ("我的净利").
  const p = calcPricing(item, APP_CFG);
  const imgHtml = (!item.src)
    ? `<div class="no-img">暂无图片</div>`
    : `<img src="${esc(item.src)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.innerHTML='<div class=&quot;no-img&quot;>图片失效</div>'">`;
  // Supplier / craft stay inside modal「产品信息」fold — not on the card face.
  const isZh = itemHasChineseFlag(item);
  const flag = isZh
    ? `<div class="card-flag"><span class="logo-flag zh">含中文文案</span></div>`
    : (item.logo_flag === 'logo' || item.logo_flag === 'suspect'
      ? `<div class="card-flag"><span class="logo-flag">${item.logo_flag === 'logo' ? '含水印/Logo' : '可疑水印'}</span></div>`
      : '');
  const canSelect = isZh || item.logo_flag === 'logo' || item.logo_flag === 'suspect';
  const checked = canSelect && isItemSelected(item, idx);
  const checkHtml = canSelect
    ? `<label class="card-select" onclick="event.stopPropagation()">
        <input type="checkbox" ${checked ? 'checked' : ''}
          onchange="toggleItemSelect(${idx}, this.checked, event)"
          title="勾选后可批量删除">
      </label>`
    : '';
  return `
        <div class="card ${checked ? 'is-selected' : ''}" data-item-idx="${idx}" onclick="openModal(${idx})">
          ${checkHtml}
          <div class="delete-btn" onclick="deleteItem(event, ${idx})">×</div>
          <div class="img-box ${bg}">${imgHtml}</div>
          <h3>${esc(displayProductTitle(item)) || '&nbsp;'}</h3>
          ${flag}
          <div class="price-list">
            <div class="price-line dropship"><span class="price-label">Dropship</span><strong>$${fmt(p.drop)}</strong></div>
            <div class="price-line etsy"><span class="price-label">Etsy Retail</span><strong>$${fmt(p.retail)}</strong></div>
            <div class="price-line msrp"><span class="price-label">MSRP</span><strong>$${fmt(p.msrp)}</strong></div>
          </div>
        </div>`;
}

/** Etsy storefront listing card: square photo, retail + MSRP, plus dropship cost. */
function renderEtsyListingCardHtml(item, idx, ord) {
  const p = calcPricing(item, APP_CFG);
  const retail = num(p.retail, 0);
  const drop = num(p.drop, 0);
  const sale = retail > 0 ? retail : drop;
  const was = num(p.msrp, 0) > sale ? num(p.msrp) : 0;
  const offPct = was > 0 ? Math.max(1, Math.round((1 - sale / was) * 100)) : 0;
  const seqNo = num(ord, 0) > 0 ? Math.floor(num(ord)) : (num(item && item._seq, 0) > 0 ? Math.floor(num(item._seq)) : (idx + 1));
  const img = item.src
    ? `<img src="${esc(item.src)}" loading="lazy" referrerpolicy="no-referrer" alt="" onerror="this.parentNode.classList.add('is-empty')">`
    : '';
  return `<article class="etsy-listing" onclick="openModal(${idx})" role="button" tabindex="0">
    <div class="etsy-listing-media ${item.src ? '' : 'is-empty'}">
      ${img || '<span class="etsy-listing-empty">No image</span>'}
      <span class="etsy-seq" aria-label="序号 ${seqNo}">${seqNo}</span>
      <button type="button" class="etsy-listing-del" onclick="deleteItem(event, ${idx})" aria-label="Delete">×</button>
    </div>
    <h3 class="etsy-listing-title">${esc(displayProductTitle(item)) || 'Untitled'}</h3>
    <div class="etsy-listing-price">
      <span class="etsy-sale">$${fmt(sale)}</span>
      ${was ? `<span class="etsy-was">$${fmt(was)}</span>` : ''}
      ${offPct ? `<span class="etsy-off">(${offPct}% off)</span>` : ''}
    </div>
    <div class="etsy-drop-cost">Dropship cost <strong>$${fmt(drop)}</strong></div>
  </article>`;
}

function shopInitials(name) {
  const parts = String(name || 'Shop').trim().split(/[\s_-]+/).filter(Boolean);
  const a = (parts[0] || 'S').charAt(0);
  const b = (parts[1] || parts[0] || 'H').charAt(0);
  return (a + b).toUpperCase();
}

function renderEtsyShopStorefront(shop, pairs) {
  const count = pairs.length;
  const sales = Math.max(120, count * 7);
  const admirers = Math.max(40, Math.round(count * 2.4));
  const reviews = Math.max(20, Math.round(count * 1.8));
  const cats = new Map();
  pairs.forEach(({ item }) => {
    const key = item.categoryL2 || item.categoryL1 || 'All items';
    cats.set(key, (cats.get(key) || 0) + 1);
  });
  const catRows = [`<button type="button" class="etsy-cat is-active"><span>All</span><em>${count}</em></button>`]
    .concat(
      Array.from(cats.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 14)
        .map(([name, n]) => `<button type="button" class="etsy-cat"><span>${esc(name)}</span><em>${n}</em></button>`),
    )
    .join('');

  const listings = pairs.map(({ item, idx }, i) => renderEtsyListingCardHtml(item, idx, i + 1)).join('')
    || `<p class="etsy-empty">This shop has no listings yet.</p>`;

  const shopTitleEn = displayShopNameEn(shop);
  const metaBits = [];
  if (shop.parts > 1 && shop.part) metaBits.push(`Part ${shop.part}/${shop.parts}`);
  if (shop.themeEn && !hasChineseChars(shop.themeEn)) metaBits.push(shop.themeEn);
  else if (shop.materialEn) metaBits.push(shop.materialEn);
  else metaBits.push('Handmade');
  return `<section class="etsy-shop" data-shop-id="${esc(shop.id)}">
    <header class="etsy-shop-header">
      <div class="etsy-shop-identity">
        <div class="etsy-shop-avatar" aria-hidden="true">${esc(shopInitials(shopTitleEn))}</div>
        <div class="etsy-shop-id-text">
          <h2 class="etsy-shop-name">
            <input class="etsy-shop-name-input" type="text" value="${esc(shopTitleEn)}"
              title="编辑店名"
              onclick="event.stopPropagation()"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); this.blur();}"
              onchange="renameShop(${A(shop.id)}, this.value)">
          </h2>
          <p class="etsy-shop-meta">
            <span>${esc(metaBits.join(' · '))}</span>
            <span class="etsy-dot">·</span>
            <span>★ 4.9 (${reviews})</span>
            <span class="etsy-dot">·</span>
            <span>${sales >= 1000 ? (sales / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : sales} sales</span>
            <span class="etsy-dot">·</span>
            <span>2 years on Etsy</span>
          </p>
        </div>
      </div>
      <div class="etsy-shop-actions">
        <button type="button" class="etsy-outline-btn" onclick="event.preventDefault()">Contact</button>
        <button type="button" class="etsy-outline-btn" onclick="event.preventDefault()">Follow</button>
      </div>
    </header>
    <nav class="etsy-shop-tabs" aria-label="Shop sections">
      <button type="button" class="is-active">Items</button>
      <button type="button" disabled>Reviews</button>
      <button type="button" disabled>About</button>
      <button type="button" disabled>Shop Policies</button>
      <label class="etsy-shop-search">
        <span class="sr-only">Search</span>
        <input type="search" placeholder="Search all ${count} items" value="${esc(($cpro('searchInput')?.value || '').trim())}"
          onkeydown="if(event.key==='Enter'){const s=$cpro('searchInput'); if(s){s.value=this.value; renderPages();}}">
      </label>
    </nav>
    <div class="etsy-shop-body">
      <aside class="etsy-shop-aside">
        <div class="etsy-cat-list">${catRows}</div>
        <button type="button" class="etsy-contact-owner" onclick="event.preventDefault()">Contact shop owner</button>
        <p class="etsy-aside-stats">${sales} Sales · ${admirers} Admirers</p>
      </aside>
      <div class="etsy-shop-main">
        <div class="etsy-shop-main-head">
          <h3>All items</h3>
          <div class="etsy-shop-filters">
            <span>Price: Any price</span>
            <span>Sort: Relevance</span>
          </div>
        </div>
        <div class="etsy-listing-grid">${listings}</div>
      </div>
    </div>
  </section>`;
}

function renderPages() {
  const bg = SETTINGS.bgStyle || 'bg-gray';
  const search = ($cpro('searchInput')?.value || '').trim().toLowerCase();

  let printRows = parseInt(SETTINGS.printRows, 10) || 4;
  let printCols = parseInt(SETTINGS.printCols, 10) || 4;
  printRows = Math.min(Math.max(printRows, 1), 6);
  printCols = Math.min(Math.max(printCols, 1), 6);

  const previewEl = $cpro('preview');
  if (!previewEl) return;
  if (catalogViewMode === 'sku') {
    renderSkuBoard();
    return;
  }
  previewEl.style.setProperty('--cols', printCols);

  const PER_PAGE = printRows * printCols;

  // Shop-plan preview: Etsy-style storefront (header + sidebar cats + listing grid).
  if (catalogViewMode === 'shops') {
    if (!shopPlan.shops.length || shopPlanExceedsCap(shopPlan)) {
      rebuildShopPlan({ groupBy: shopPlan.groupBy === 'supplier' ? 'supplier' : 'theme' });
    }
    const shops = currentShopId === 'all'
      ? shopPlan.shops.slice(0, 1) // overview: show first shop storefront; pick others from left rail
      : [getShopById(currentShopId)].filter(Boolean);
    let html = '';
    if (!shopPlan.shops.length) {
      html = `<div class="page"><div style="text-align:center;padding:50px;color:#888;">还没有店铺规划，请点「店铺规划」</div></div>`;
    } else if (!shops.length) {
      html = `<div class="page"><div style="text-align:center;padding:50px;color:#888;">请选择左侧店铺</div></div>`;
    } else {
      if (currentShopId === 'all' && shopPlan.shops.length > 1) {
        html += `<p class="etsy-all-hint">共 ${shopPlan.shops.length} 个店铺 · 当前预览第 1 店（每店最多 ${SHOP_MAX_PRODUCTS} 款），点左侧切换</p>`;
      }
      shops.forEach((shop) => {
        // Always resolve through the capped index helper — never dump the whole catalog.
        let pairs = resolveShopItemIndexes(shop)
          .slice(0, SHOP_MAX_PRODUCTS)
          .map((idx) => ({ item: parsedItems[idx], idx }))
          .filter((x) => x.item);
        if (search) {
          pairs = pairs.filter(({ item }) => {
            const hay = [item.title, item.categoryL1, item.categoryL2, item.desc, item.craft, item.supplier, item.supplier_name, item.shop, item.shop_name_en, item.shop_name]
              .join(' ').toLowerCase();
            return hay.includes(search);
          });
        }
        html += renderEtsyShopStorefront(shop, pairs);
      });
    }
    previewEl.innerHTML = html;
    renderBulkSelectBar();
    return;
  }

  // Supplier directory: filter catalog by supply-chain / file-name supplier.
  if (catalogViewMode === 'suppliers') {
    const filtered = [];
    parsedItems.forEach((item, idx) => {
      const s = supplierOfItem(item);
      if (currentSupplier === '__unlabeled__') {
        if (s && s !== '未标注供应链' && !isJunkSupplierLabel(s)) return;
      } else if (currentSupplier !== 'all') {
        if (s !== currentSupplier) return;
      }
      if (search) {
        const hay = [item.title, item.categoryL1, item.categoryL2, item.desc, item.craft, item.supplier, item.supplier_name, item.shop]
          .join(' ').toLowerCase();
        if (!hay.includes(search)) return;
      }
      filtered.push({ item, idx });
    });
    let html = '';
    const head = currentSupplier === 'all'
      ? '全部供应商'
      : (currentSupplier === '__unlabeled__' ? '未标注供应商' : currentSupplier);
    html += `<p class="etsy-all-hint">供应商目录 · ${esc(head)} · ${filtered.length} 款</p>`;
    if (currentSupplier === 'all') {
      const { rows, unlabeled } = collectSupplierStats();
      const defaultKg = num(APP_CFG.defaultWeightKg, 0.1) || 0.1;
      const weightMap = APP_CFG.supplierWeights || {};
      let rowsHtml = rows.map((r, i) => {
        const id = `bulkW_${i}`;
        const sample = parsedItems.find((it) => supplierOfItem(it) === r.name);
        const mapped = num(weightMap[r.name], 0);
        const w = mapped > 0
          ? mapped
          : (sample && num(sample.weightKg, 0) > 0 ? num(sample.weightKg) : defaultKg);
        return `<div class="supplier-bulk-weight-line">
          <span class="supplier-bulk-weight-name" title="${esc(r.name)}">${esc(shortSupplierLabel(r.name))}<small>${r.count} 款</small></span>
          <input id="${id}" type="number" min="0.01" step="0.01" value="${w}">
          <button type="button" class="fx-btn" onclick="applyNamedSupplierBulkWeight(${A(r.name)}, '${id}', false)">统一重量</button>
          <button type="button" class="fx-btn supplier-line-plan-btn" onclick="planOneSupplierShops(${A(r.name)})">店铺规划</button>
        </div>`;
      }).join('');
      if (unlabeled > 0) {
        rowsHtml += `<div class="supplier-bulk-weight-line">
          <span class="supplier-bulk-weight-name">未标注供应商<small>${unlabeled} 款</small></span>
          <input id="bulkW_unlabeled" type="number" min="0.01" step="0.01" value="${defaultKg}">
          <button type="button" class="fx-btn" onclick="applyNamedSupplierBulkWeight('__unlabeled__', 'bulkW_unlabeled', false)">统一重量</button>
          <button type="button" class="fx-btn supplier-line-plan-btn" onclick="planOneSupplierShops('__unlabeled__')">店铺规划</button>
        </div>`;
      }
      const shopPreview = estimateSupplierShopSplits(rows, unlabeled);
      html += `<div class="supplier-shop-plan-panel">
        <div class="supplier-bulk-weight-title">供应商店铺规划</div>
        <p class="supplier-bulk-weight-hint">同一供应链不混店；超过 ${SHOP_MAX_PRODUCTS} 款自动拆成多店。预估 <strong>${shopPreview.shops}</strong> 个店铺（${shopPreview.suppliers} 家供应链）。</p>
        <div class="supplier-bulk-weight-row">
          <button type="button" class="fx-btn" onclick="planSupplierShops()">按供应商规划店铺（${SHOP_MAX_PRODUCTS}/店）</button>
        </div>
      </div>`;
      html += `<div class="supplier-bulk-weight">
        <div class="supplier-bulk-weight-title">按供应商统一修改全部商品重量</div>
        <div class="supplier-bulk-weight-list">${rowsHtml || '<p class="supplier-bulk-weight-hint">暂无供应商</p>'}</div>
        <p class="supplier-bulk-weight-hint">会写入该供应链全部 SKU 重量，并把物流通道切到「按单品重量」，运费与 Dropship 会一起重算。</p>
      </div>`;
    } else if (currentSupplier) {
      const mappedW = num((APP_CFG.supplierWeights || {})[currentSupplier], 0);
      const sampleW = mappedW > 0
        ? mappedW
        : (filtered[0] && num(filtered[0].item.weightKg, 0) > 0
          ? num(filtered[0].item.weightKg)
          : 0.1);
      html += `<div class="supplier-bulk-weight">
        <div class="supplier-bulk-weight-title">统一修改本供应链全部商品重量</div>
        <div class="supplier-bulk-weight-row">
          <label>重量 kg
            <input id="bulkSupplierWeightInput" type="number" min="0.01" step="0.01" value="${sampleW}">
          </label>
          <button type="button" class="fx-btn" onclick="applySupplierBulkWeightFromInput('bulkSupplierWeightInput', false)">应用到 ${filtered.length} 款并重算运费</button>
          <button type="button" class="fx-btn" onclick="applySupplierBulkWeightFromInput('bulkSupplierWeightInput', true)">应用为通道固定计重</button>
        </div>
        <p class="supplier-bulk-weight-hint">默认按单品重量计运费；若选「固定计重」，该供应链全部款共用同一运费重量。</p>
      </div>`;
      const parts = Math.max(1, Math.ceil(filtered.length / SHOP_MAX_PRODUCTS));
      html += `<div class="supplier-shop-plan-panel">
        <div class="supplier-bulk-weight-title">本供应链店铺规划</div>
        <p class="supplier-bulk-weight-hint">${filtered.length} 款 → 预估拆成 <strong>${parts}</strong> 店（每店最多 ${SHOP_MAX_PRODUCTS} 款）。</p>
        <div class="supplier-bulk-weight-row">
          <button type="button" class="fx-btn" onclick="planOneSupplierShops(${A(currentSupplier)})">为本供应链规划店铺</button>
          <button type="button" class="fx-btn" onclick="planSupplierShops()">规划全部供应商店铺</button>
        </div>
      </div>`;
    }
    if (!filtered.length) {
      html += `<div class="page"><div style="text-align:center;padding:50px;color:#888;">该供应链下没有商品</div></div>`;
    } else {
      for (let i = 0; i < filtered.length; i += PER_PAGE) {
        const chunk = filtered.slice(i, i + PER_PAGE);
        html += `<div class="page"><div class="catalog-grid">`;
        chunk.forEach(({ item, idx }) => { html += renderItemCardHtml(item, idx, bg); });
        html += `</div></div>`;
      }
    }
    previewEl.innerHTML = html;
    renderBulkSelectBar();
    return;
  }

  const filtered = [];
  parsedItems.forEach((item, idx) => {
    if (currentCategory !== 'All' && item.categoryL1 !== currentCategory) return;
    if (currentSubCategory !== 'All' && item.categoryL2 !== currentSubCategory) return;
    if (search) {
      const hay = [item.title, item.categoryL1, item.categoryL2, item.desc, item.craft, item.supplier, item.supplier_name, item.shop].join(' ').toLowerCase();
      if (!hay.includes(search)) return;
    }
    filtered.push({ item, idx });
  });

  let html = '';

  if (filtered.length === 0) {
    if (search) html = `<div class="page"><div style="text-align:center;padding:50px;color:#888;">没有找到包含 "${esc(search)}" 的产品</div></div>`;
    else html = `<div class="page"></div>`;
  } else {
    for (let i = 0; i < filtered.length; i += PER_PAGE) {
      const chunk = filtered.slice(i, i + PER_PAGE);
      html += `<div class="page"><div class="catalog-grid">`;
      chunk.forEach(({ item, idx }) => { html += renderItemCardHtml(item, idx, bg); });
      html += `</div></div>`;
    }
  }

  previewEl.innerHTML = html;
  renderBulkSelectBar();
}

/* ============================================================
 *  PART 8 — 详情弹窗
 * ============================================================ */

function openModal(idx) {
  currentModalIndex = idx;
  const item = parsedItems[idx];
  if (!item) return;

  const imgHtml = (!item.src)
    ? `<div class="no-img" style="font-size:18px;padding:40px;">暂无图片</div>`
    : `<img src="${esc(item.src)}" referrerpolicy="no-referrer" onerror="this.parentNode.innerHTML='<div class=&quot;no-img&quot;>图片失效</div>'">`;
  const imgBox = $cpro('modalImgBox');
  imgBox.innerHTML = imgHtml;
  imgBox.className = 'modal-img-box ' + (SETTINGS.bgStyle || 'bg-gray');

  $cpro('modalTitle').textContent = displayProductTitle(item);
  $cpro('modalDesc').textContent = item.desc || '';
  const fold = $cpro('productInfoFold');
  if (fold) fold.open = false; // keep 产品信息 collapsed until expanded
  const supplierInput = $cpro('modalSupplier');
  if (supplierInput) {
    const s = supplierLabel(item);
    supplierInput.value = s || item.supplier || item.supplier_name || item.shop || '';
  }
  const craftInput = $cpro('modalCraft');
  if (craftInput) {
    const c = craftOfItem(item);
    craftInput.value = c && c !== '未标注工艺' ? c : (item.craft || '');
  }

  const l1 = $cpro('editCatL1');
  l1.innerHTML = '';
  Object.keys(categoryTree).forEach(k => {
    const o = document.createElement('option');
    o.value = k; o.textContent = k;
    if (k === item.categoryL1) o.selected = true;
    l1.appendChild(o);
  });
  updateSubCatOptions();
  if (item.categoryL2) {
    const l2 = $cpro('editCatL2');
    if (Array.from(l2.options).some(o => o.value === item.categoryL2)) l2.value = item.categoryL2;
  }

  $cpro('modal1688Link').value = item.link1688 || '';
  update1688Btn(item.link1688);
  const cpv = item.customPrices || {};
  $cpro('modalDropPrice').value = num(cpv.dropship, 0) > 0 ? cpv.dropship : '';
  $cpro('modalRetailPrice').value = num(cpv.etsy, 0) > 0 ? cpv.etsy : '';

  $cpro('modalWeight').value = item.weightKg ? item.weightKg : '';
  const d = Array.isArray(item.dimsCm) ? item.dimsCm : [];
  $cpro('modalLen').value = d[0] || '';
  $cpro('modalWid').value = d[1] || '';
  $cpro('modalHgt').value = d[2] || '';

  renderModalPrice(item);
  $cpro('detailModal').classList.add('show');
}

function renderModalPrice(item) {
  const p = calcPricing(item, APP_CFG);
  const box = $cpro('modalPriceBox');

  const weightLabel = p.shippingWeightMode === 'item'
    ? `单品计重 ${p.weightKg}kg`
    : `通道固定 ${p.weightKg}kg`;
  const shipSub = p.shippingTier
    ? `${p.shippingChannelLabel || '默认通道'} · ${p.shippingZoneName} ${p.shippingMonth} · ${weightLabel} · ¥${p.shippingTier.ratePerKg}/kg×${p.weightKg}kg + ¥${p.shippingTier.handling}${p.shippingUsesCustomTiers ? ' · 自定义档' : ''}`
    : `${p.shippingChannelLabel || '默认通道'} · ${p.shippingZoneName} · ${weightLabel}`;

  const attrHint = $cpro('attrHint');
  if (attrHint) {
    const parts = [`计重 ${p.weightKg}kg`, `通道 ${p.shippingChannelLabel || '默认'}`];
    if (p.storageBin) parts.push(`库位 ${p.storageBin.name}`);
    if (p.shippingTier) parts.push(`物流档 ≤${p.shippingTier.max}kg`);
    if (p.storageNotes.length) parts.push(p.storageNotes.join('；'));
    attrHint.textContent = parts.join(' · ');
  }

  const hasCustom = Object.keys(item.customPrices || {}).length > 0;

  box.innerHTML = `
    <div class="price-group-title">成本明细</div>
    <div class="modal-price-row"><span class="k">拿货价</span><span class="v">¥${fmt(p.rawPrice)}</span></div>
    <div class="modal-price-row"><span class="k">物流费<span class="sub">${esc(shipSub)}</span></span><span class="v">¥${fmt(p.shippingFee)}</span></div>
    <div class="modal-price-row"><span class="k">仓储费<span class="sub">${esc(p.storageNotes.join('；') || '按库位日价分摊')}</span></span><span class="v">¥${fmt(p.storageFee)}</span></div>
    <div class="modal-price-row"><span class="k">订单处理费<span class="sub">每票拣货打包</span></span><span class="v">¥${fmt(p.orderHandlingFee)}</span></div>
    <div class="modal-price-row"><span class="k">杂费<span class="sub">包材等</span></span><span class="v">¥${fmt(p.misc)}</span></div>
    <div class="modal-price-row" style="border-bottom:none;border-top:2px solid #e5e7eb;margin-top:2px;">
      <span class="k" style="font-weight:700;color:#111;">总成本</span>
      <span class="v" style="color:#111;">¥${fmt(p.totalCostRmb)} <span style="font-size:11px;color:#888;font-weight:500;">= $${fmt(p.totalCostUsd)}</span></span>
    </div>
    <div class="price-group-title">售价</div>
    <div class="modal-price-row"><span class="k">定价倍数<span class="sub">零售 $ = 总成本 ¥ × ${num(p.retailMultiplier,1).toFixed(2)}</span></span><span class="v">×${num(p.retailMultiplier,1).toFixed(2)}</span></div>
    <div class="modal-price-row etsy"><span class="k">Etsy 零售价<span class="sub">¥${fmt(p.totalCostRmb)} × ${num(p.retailMultiplier,1).toFixed(2)} → 直接作为美金</span></span><span class="v">$${fmt(p.retail)}</span></div>
    <div class="modal-price-row dropship"><span class="k">Dropship（实收代发价）<span class="sub">零售 × ${Math.round(num(p.dropRate,0.70)*100)}%</span></span><span class="v">$${fmt(p.drop)}</span></div>
    <div class="modal-price-row msrp"><span class="k">MSRP 划线价</span><span class="v">$${fmt(p.msrp)}</span></div>
    <div class="price-group-title">佣金与平台费</div>
    <div class="modal-price-row"><span class="k">团队佣金（${p.commissionPct}%，店主承担）</span><span class="v">$${fmt(p.commission)}</span></div>
    <div class="modal-price-row"><span class="k">Etsy 平台费（店主支出）</span><span class="v">$${fmt(p.etsyFeeTotal)}</span></div>
    ${hasCustom ? `<div class="modal-price-row"><span class="k" style="color:#d97706;font-weight:700;">✏️ 已手工改价</span><span class="v" style="color:#d97706;">以手填价为准</span></div>` : ''}
    <div class="price-group-title">内部利润（仅自己可见，不会进 PDF / 店铺画册）</div>
    <div class="profit-box">
      <div class="profit-card ${p.isLoss ? 'loss' : 'mine'}">
        <div class="t">💰 我的净利</div>
        <div class="n">$${fmt(p.myProfit)}</div>
        <div class="s">约 ¥${fmt(p.myProfitRmb)} · ${p.myMarginPct}% of 代发</div>
      </div>
      <div class="profit-card reseller">
        <div class="t">🛍️ 店主毛利</div>
        <div class="n">$${fmt(p.resellerProfit)}</div>
        <div class="s">约 ¥${fmt(p.resellerProfitRmb)} · ${p.resellerMarginPct}% of 零售</div>
      </div>
    </div>
    ${p.isLoss ? `<div style="margin-top:10px;padding:9px 11px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;font-size:12px;color:#991b1b;font-weight:600;">⚠️ 此商品在当前参数下亏损，建议调高售价或换更轻的货源</div>` : ''}
  `;
}

function updateSubCatOptions() {
  const l1 = $cpro('editCatL1').value;
  const l2 = $cpro('editCatL2');
  l2.innerHTML = '';
  (categoryTree[l1] || []).forEach(s => {
    const o = document.createElement('option');
    o.value = s; o.textContent = s;
    l2.appendChild(o);
  });
}

function saveCategoryChange() {
  if (currentModalIndex === -1) return;
  const n1 = $cpro('editCatL1').value;
  const n2 = $cpro('editCatL2').value;
  if (!n1 || !n2) return toast('请选择完整类目', 'warn');
  pushUndo('修改分类');
  parsedItems[currentModalIndex].categoryL1 = n1;
  parsedItems[currentModalIndex].categoryL2 = n2;
  saveItems(true); renderCategories(); renderPages();
  toast('分类已更新', 'ok');
}

function saveItemAttr() {
  if (currentModalIndex === -1) return;
  const it = parsedItems[currentModalIndex];
  const w = parseFloat($cpro('modalWeight').value);
  const L = parseFloat($cpro('modalLen').value);
  const W = parseFloat($cpro('modalWid').value);
  const H = parseFloat($cpro('modalHgt').value);

  it.weightKg = Number.isFinite(w) && w > 0 ? w : 0;
  if (Number.isFinite(L) && Number.isFinite(W) && Number.isFinite(H) && L > 0 && W > 0 && H > 0) {
    it.dimsCm = [L, W, H];
    it.volumeCm3 = L * W * H;
  } else {
    it.dimsCm = null;
    it.volumeCm3 = it.weightKg > 0 ? Math.max(50, it.weightKg * 1000 / 0.3) : 0;
  }

  saveItems(true);
  renderModalPrice(it);
  renderPages();
}

function closeModal(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  $cpro('detailModal').classList.remove('show');
  currentModalIndex = -1;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

function saveSupplier() {
  if (currentModalIndex === -1) return;
  const el = $cpro('modalSupplier');
  if (!el) return;
  const v = normalizeSupplierName(el.value);
  const it = parsedItems[currentModalIndex];
  if (!it) return;
  it.supplier = v === '未标注供应链' ? '' : v;
  if (it.supplier) {
    it.supplier_name = it.supplier;
    it.shop = it.supplier;
  } else {
    it.supplier_name = '';
    it.shop = '';
  }
  saveItems(true);
  renderPages();
  toast(it.supplier ? `供应商：${it.supplier}` : '已清空供应商', 'ok', 2200);
}

function saveCraft() {
  if (currentModalIndex === -1) return;
  const el = $cpro('modalCraft');
  if (!el) return;
  const it = parsedItems[currentModalIndex];
  if (!it) return;
  it.craft = normalizeCraftName(el.value);
  saveItems(true);
  toast(it.craft && it.craft !== '未标注工艺' ? `工艺：${it.craft}` : '已清空工艺', 'ok', 2200);
}

/** Open supplier directory focused on one supply chain. */
function openShipChannelForModalItem() {
  if (currentModalIndex < 0) return toast('请先打开商品', 'warn');
  const it = parsedItems[currentModalIndex];
  if (!it) return;
  const name = supplierOfItem(it);
  if (!name || name === '未标注供应链') return toast('请先填写供应商名称', 'warn');
  upsertShipChannelForSupplier(name);
  try {
    const details = $cpro('settingsDetails');
    if (details) details.open = true;
  } catch (e) {}
  try { closeModal(); } catch (e) {}
}


function filterBySupplier(name) {
  const q = String(name || '').trim();
  if (q && !isJunkSupplierLabel(q) && q !== '未标注供应链') {
    currentSupplier = q;
    setCatalogViewMode('suppliers');
    toast(`供应商：${q}`, 'ok', 2200);
    return;
  }
  // fallback: search box
  filterBySupplierSearch(name);
}
function filterBySupplierSearch(name) {
  const q = String(name || '').trim();
  const input = $cpro('searchInput');
  if (input) {
    input.value = q;
    input.focus();
  }
  renderPages();
  if (q) toast(`已筛选供应商：${q}`, 'ok', 2200);
}

function save1688Link() {
  if (currentModalIndex === -1) return;
  const v = $cpro('modal1688Link').value.trim();
  parsedItems[currentModalIndex].link1688 = v;
  saveItems(true);
  update1688Btn(v);
}
function update1688Btn(url) {
  const b = $cpro('modal1688Btn');
  if (url && (/^https?:\/\//i.test(url) || url.includes('1688.com'))) {
    b.style.display = 'flex';
    b.href = /^https?:\/\//i.test(url) ? url : 'https://' + url;
    b.target = '_blank';
    b.rel = 'noopener noreferrer';
  } else b.style.display = 'none';
}

function saveModalDesc() {
  if (currentModalIndex === -1) return;
  parsedItems[currentModalIndex].desc = $cpro('modalDesc').textContent;
  saveItems(true);
}

/** 手工改价：留空即恢复公式价 */
function saveCustomPrice() {
  if (currentModalIndex === -1) return;
  const it = parsedItems[currentModalIndex];
  const dv = parseFloat($cpro('modalDropPrice').value);
  const rv = parseFloat($cpro('modalRetailPrice').value);
  it.customPrices = it.customPrices || {};
  if (Number.isFinite(dv) && dv > 0) it.customPrices.dropship = dv; else delete it.customPrices.dropship;
  if (Number.isFinite(rv) && rv > 0) it.customPrices.etsy = rv; else delete it.customPrices.etsy;
  saveItems(true);
  renderModalPrice(it);
  renderPages();
  toast(Object.keys(it.customPrices).length ? '已应用手工价' : '已恢复公式价', 'ok');
}

function copyInquiry() {
  if (currentModalIndex === -1) return;
  const it = parsedItems[currentModalIndex];
  const p = calcPricing(it, APP_CFG);
  const lines = [
    `Product: ${it.title}`,
    `Dropship Price: $${fmt(p.drop)}`,
    `Etsy Retail: $${fmt(p.retail)}`,
    `MSRP: $${fmt(p.msrp)}`,
    it.link1688 ? `1688: ${it.link1688}` : '',
    it.src && !it.src.startsWith('data:') ? `Image: ${it.src}` : ''
  ].filter(Boolean);
  const text = lines.join('\n');
  const done = () => toast('报价已复制到剪贴板', 'ok');
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else fallbackCopy(text, done);
}
function fallbackCopy(text, cb) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;left:-9999px;';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); cb(); } catch (e) { toast('复制失败，请手动选择', 'err'); }
  ta.remove();
}

function searchEtsy() {
  if (currentModalIndex === -1) return;
  const title = parsedItems[currentModalIndex].title;
  if (!title) return toast('商品名称为空', 'warn');
  const clean = title.replace(/[^a-zA-Z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const kw = clean.length ? clean.slice(0, 15).join(' ') : title;
  window.open(`https://www.etsy.com/search?q=${encodeURIComponent(kw)}`, '_blank', 'noopener');
}

function deleteItem(e, idx) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  const it = parsedItems[idx];
  if (!it) return;
  if (!confirm(`删除「${it.title.slice(0, 30)}」？`)) return;
  pushUndo('删除商品');
  parsedItems.splice(idx, 1);
  saveItems(true); renderCategories(); renderPages();
  toast('已删除，可按 Ctrl+Z 撤销', 'ok');
}

/* ============================================================
 *  PART 9 — 翻译
 * ============================================================ */

const translateCache = new Map();
const TRANSLATE_SEP = '\n⟦T⟧\n';
/** When free translation quota is gone, stop calling MyMemory and use local fallbacks. */
let translateQuotaExhausted = false;

function capitalizeTranslated(t) {
  const s = String(t || '').trim();
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Reject API quota / error strings so they never become product or shop titles. */
function isBadTranslation(text) {
  const s = String(text || '').trim();
  if (!s) return true;
  if (/MYMEMORY/i.test(s)) return true;
  if (/USED ALL AVAILABLE FREE TRANSLATIONS/i.test(s)) return true;
  if (/AVAILABLE FREE TRANSLATIONS/i.test(s)) return true;
  if (/ADDITIONAL PAYMENT REQUIRED/i.test(s)) return true;
  if (/mymemory\.translated\.net/i.test(s)) return true;
  if (/translated\.net/i.test(s) && /WARNING|QUOTA|LIMIT/i.test(s)) return true;
  if (/QUERY LENGTH LIMIT|INVALID LANGUAGE PAIR|PLEASE SELECT TWO/i.test(s)) return true;
  if (/\b(QUOTA|RATE[\s_-]?LIMIT|TOO MANY REQUESTS|HTTP\s*429)\b/i.test(s)) return true;
  if (/GOOGLE\s*TRANSLATE/i.test(s) && /ERROR|FAIL|LIMIT/i.test(s)) return true;
  if (/^ERROR\b/i.test(s) && s.length < 160) return true;
  if (/^WARNING\b/i.test(s) && s.length < 240) return true;
  return false;
}

/** Too-short / junk English leftovers like "ins 0005" after stripping Chinese. */
function isWeakEnglishTitle(text) {
  const t = String(text || '').trim();
  if (!t) return true;
  if (t.length < 12) return true;
  if (/^(ins|diy|sku|item|product|new|hot|sale)\s*[\d_-]*$/i.test(t)) return true;
  if (/^[\d\s._-]+$/.test(t)) return true;
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length === 1 && t.length < 18) return true;
  if (words.length <= 2 && /\d{3,}/.test(t) && t.length < 18) return true;
  return false;
}

function acceptTranslation(src, raw) {
  const r = capitalizeTranslated(raw);
  if (!r || r === String(src || '').trim()) return null;
  if (titleHasChinese(r)) return null;
  if (isBadTranslation(r)) return null;
  // Chinese → "ins 0005" style junk is not an acceptable product title.
  if (titleHasChinese(src) && isWeakEnglishTitle(r)) return null;
  return r;
}

async function fetchTranslation(text) {
  const key = String(text || '').trim();
  if (!key) return null;
  if (translateCache.has(key)) {
    const cached = translateCache.get(key);
    if (isBadTranslation(cached)) {
      translateCache.delete(key);
    } else {
      return cached;
    }
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=en&dt=t&q=${encodeURIComponent(key)}`,
      { signal: ctrl.signal },
    );
    clearTimeout(timer);
    if (res.ok) {
      const d = await res.json();
      if (d && d[0] && d[0].length) {
        const t = acceptTranslation(key, d[0].map((x) => x[0]).join(''));
        if (t) {
          translateCache.set(key, t);
          return t;
        }
      }
    }
  } catch (e) {
    clearTimeout(timer);
  }

  if (translateQuotaExhausted) return null;

  try {
    const res2 = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(key.slice(0, 450))}&langpair=zh-CN|en`,
    );
    if (res2.status === 429) {
      translateQuotaExhausted = true;
      return null;
    }
    const d2 = await res2.json();
    const raw = d2 && d2.responseData && d2.responseData.translatedText;
    if (isBadTranslation(raw)) {
      translateQuotaExhausted = true;
      return null;
    }
    const r = acceptTranslation(key, raw);
    if (r) {
      translateCache.set(key, r);
      return r;
    }
  } catch (e) {}

  return null;
}

/** Translate many titles in fewer requests by packing unique lines into batches. */
async function fetchTranslationBatch(texts) {
  const unique = [];
  const seen = new Set();
  texts.forEach((t) => {
    const key = String(t || '').trim();
    if (!key || seen.has(key)) return;
    if (translateCache.has(key) && !isBadTranslation(translateCache.get(key))) return;
    if (translateCache.has(key) && isBadTranslation(translateCache.get(key))) translateCache.delete(key);
    seen.add(key);
    unique.push(key);
  });
  if (!unique.length) return;

  const BATCH = 20;
  const chunks = [];
  for (let i = 0; i < unique.length; i += BATCH) chunks.push(unique.slice(i, i + BATCH));

  let finished = 0;
  // Lower fan-out to reduce 429s; stop MyMemory once quota is exhausted.
  await mapPool(chunks, 3, async (chunk) => {
    if (translateQuotaExhausted) {
      finished += chunk.length;
      return;
    }
    const joined = chunk.join(TRANSLATE_SEP);
    if (joined.length <= 2200) {
      const packed = await fetchTranslation(joined);
      if (packed && packed.includes('⟦T⟧') && !isBadTranslation(packed)) {
        const parts = packed.split(/\s*⟦T⟧\s*/);
        if (parts.length === chunk.length) {
          let allOk = true;
          chunk.forEach((src, i) => {
            const accepted = acceptTranslation(src, parts[i]);
            if (accepted) translateCache.set(src, accepted);
            else allOk = false;
          });
          finished += chunk.length;
          showBgJob('translate', {
            title: '标题英文化',
            detail: `${finished} / ${unique.length}`,
            pct: Math.round((finished / Math.max(1, unique.length)) * 100),
          });
          if (allOk) return;
        }
      }
    }
    await mapPool(chunk, 3, async (src) => {
      if (translateQuotaExhausted) {
        finished += 1;
        return;
      }
      if (translateCache.has(src) && !isBadTranslation(translateCache.get(src))) {
        finished += 1;
        return;
      }
      const t = await fetchTranslation(src);
      if (t) translateCache.set(src, t);
      finished += 1;
      if (finished % 8 === 0 || finished >= unique.length) {
        showBgJob('translate', {
          title: '标题英文化',
          detail: `${Math.min(finished, unique.length)} / ${unique.length}`,
          pct: Math.round((Math.min(finished, unique.length) / Math.max(1, unique.length)) * 100),
        });
      }
    });
  });
}

/** Policy: product titles must be English-only. Never persist Chinese as title. */
function stripChineseFromTitle(s) {
  return String(s || '')
    .replace(/[\u4e00-\u9fff]/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function englishFallbackTitle(it, idx) {
  let niche = 'Product';
  let material = '';
  try {
    const theme = inferShopThemeFromTitle((it && (it.titleZh || it.title)) || '');
    if (theme && theme.en) niche = theme.en;
    if (theme && theme.materialEn) material = theme.materialEn;
  } catch (e) {}
  const n = (it && it._seq != null) ? it._seq : (Number(idx) + 1);
  return [niche, material, 'Item', String(n)].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

function forceEnglishTitle(item, idx) {
  if (!item) return false;
  const cur = String(item.title || '').trim();
  const bad = isBadTranslation(cur);
  const weak = isWeakEnglishTitle(cur);
  if (!titleHasChinese(cur) && !bad && !weak) return false;
  if (titleHasChinese(cur) && !item.titleZh) item.titleZh = cur;
  // Never keep stripped leftovers like "ins 0005" — prefer niche fallback from titleZh.
  let next = englishFallbackTitle(item, idx);
  if (!bad && !titleHasChinese(cur)) {
    const stripped = stripChineseFromTitle(cur);
    if (stripped.length >= 12 && !isWeakEnglishTitle(stripped) && !isBadTranslation(stripped)) {
      next = stripped;
    }
  }
  if (titleHasChinese(next) || !next || isBadTranslation(next) || isWeakEnglishTitle(next)) {
    next = englishFallbackTitle(item, idx);
  }
  item.title = next;
  return true;
}

function displayProductTitle(it) {
  const t = String((it && it.title) || '').trim();
  if (!t) return 'Untitled';
  if (isBadTranslation(t) || isWeakEnglishTitle(t)) {
    try { return englishFallbackTitle(it, 0); } catch (e) { return 'Untitled item'; }
  }
  if (!titleHasChinese(t)) return t;
  const stripped = stripChineseFromTitle(t);
  return stripped.length >= 12 && !isWeakEnglishTitle(stripped) ? stripped : 'Translating…';
}

/**
 * Translate Chinese titles to English. Never leaves Chinese in item.title.
 * @returns {Promise<{ok:number, forced:number, merged:number}>}
 */
async function autoTranslateItems(items, opts) {
  opts = opts || {};
  const pool = Array.isArray(items) ? items : parsedItems;
  const need = pool.filter((i) => i && titleHasChinese(i.title));
  if (!need.length) {
    if (opts.toastEmpty) toast('所有标题已是英文', 'ok');
    return { ok: 0, forced: 0, merged: 0 };
  }
  if (translateBusy) {
    if (!opts.silent) toast('翻译正在后台运行…', 'warn');
    return { ok: 0, forced: 0, merged: 0, busy: true };
  }
  translateBusy = true;

  showBgJob('translate', {
    title: '标题英文化（禁止中文）',
    detail: `0 / ${need.length}`,
    pct: 0,
  });
  if (!opts.silent) toast('正在把中文标题全部译成英文…', 'ok', 2600);

  let ok = 0;
  let forced = 0;
  try {
    await fetchTranslationBatch(need.map((i) => i.title));
    need.forEach((item) => {
      const zh = String(item.title || '').trim();
      const cached = acceptTranslation(zh, translateCache.get(zh));
      if (cached) {
        if (!item.titleZh) item.titleZh = zh;
        item.title = cached;
        ok += 1;
      }
    });
    // Retry once only if quota is not exhausted.
    const again = need.filter((i) => titleHasChinese(i.title));
    if (again.length && !translateQuotaExhausted) {
      try { await fetchTranslationBatch(again.map((i) => i.title)); } catch (e) {}
      again.forEach((item) => {
        const zh = String(item.title || '').trim();
        const cached = acceptTranslation(zh, translateCache.get(zh));
        if (cached) {
          if (!item.titleZh) item.titleZh = zh;
          item.title = cached;
          ok += 1;
        }
      });
    }
    // Absolute policy: Chinese OR API-warning titles → local English fallback.
    need.forEach((item, idx) => {
      if (titleHasChinese(item.title) || isBadTranslation(item.title)) {
        forceEnglishTitle(item, idx);
        forced += 1;
      }
    });
    showBgJob('translate', {
      title: '标题英文化（禁止中文）',
      detail: `完成 ${ok + forced} 条`,
      pct: 100,
    });
  } finally {
    translateBusy = false;
    hideBgJob('translate');
  }

  saveItems(true);
  let merged = 0;
  try { merged = (await dedupeCatalogInPlace({ silent: true })) || 0; } catch (e) { merged = 0; }
  renderPages();
  try { renderSupplierDirectory(); } catch (e) {}

  if (!opts.silent) {
    let msg = `已英文化 ${ok + forced} 条标题`;
    if (forced) msg += `（其中 ${forced} 条用备用英文名）`;
    if (translateQuotaExhausted) msg += ' · 翻译额度已用尽，剩余用了本地备用名';
    if (merged > 0) msg += ` · 合并重复 ${merged} 款`;
    toast(msg, forced || translateQuotaExhausted ? 'warn' : 'ok', 5600);
  }
  return { ok, forced, merged };
}

/** Scrub titles that already stored API quota warnings / weak junk from earlier runs. */
function scrubBadTranslationTitles() {
  let n = 0;
  parsedItems.forEach((it, idx) => {
    if (!it) return;
    // Leave real Chinese for enforceEnglishOnlyTitles (API then fallback).
    if (titleHasChinese(it.title)) return;
    if (isBadTranslation(it.title) || isWeakEnglishTitle(it.title)) {
      forceEnglishTitle(it, idx);
      n += 1;
    }
  });
  return n;
}

/** Ensure every catalog title is English; used on boot / after import. */
async function enforceEnglishOnlyTitles(opts) {
  opts = opts || {};
  const left = parsedItems.filter((i) => i && titleHasChinese(i.title));
  if (!left.length) return { ok: 0, forced: 0, merged: 0 };
  return autoTranslateItems(parsedItems, { silent: !!opts.silent });
}

function manualTranslate() {
  if (!parsedItems.length) return toast('请先导入商品', 'warn');
  const todo = parsedItems.filter((i) => titleHasChinese(i.title));
  if (!todo.length) return toast('所有标题已是英文', 'ok');
  pushUndo('标题英文化');
  autoTranslateItems(todo);
}

/* ============================================================
 *  PART 10 — 导出 / 重置 / 初始化
 * ============================================================ */

function exportJSON() {
  if (!parsedItems.length) return toast('没有数据可导出', 'warn');
  const payload = {
    version: 6,
    exportedAt: new Date().toISOString(),
    config: APP_CFG,
    settings: SETTINGS,
    categoryTree,
    items: parsedItems
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Catalog_Archive_${new Date().toISOString().slice(0,10)}_${Date.now()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('存档已导出', 'ok');
}

/** Shared catalog sheet builder: paginated A4 pages for HTML export + print/PDF. */
function getPrintLayout() {
  let printRows = parseInt(SETTINGS.printRows, 10) || 4;
  let printCols = parseInt(SETTINGS.printCols, 10) || 4;
  printRows = Math.min(Math.max(printRows, 1), 6);
  printCols = Math.min(Math.max(printCols, 1), 6);
  return { printRows, printCols, perPage: printRows * printCols };
}

/** Density tokens so N rows fit on one A4 without clipping / large empty gaps. */
function getPrintDensity(printRows) {
  const rows = Math.min(Math.max(printRows || 4, 1), 6);
  if (rows >= 5) {
    return {
      sheetPad: '3mm 3.5mm 3mm',
      headMargin: '0 0 1.5mm',
      headPad: '0 0 1mm',
      headSize: '9px',
      headStrong: '10px',
      gap: '1.2mm',
      cardPad: '1.5px',
      imgH: '0', // image flex-grows; token kept for compat
      titleH: '16px',
      titleSize: '7.5px',
      pricePad: '1.5px 2px',
      priceSize: '7px',
      priceStrong: '8px',
      gridH: 'calc(297mm - 6mm - 4mm)',
    };
  }
  // Default / 4 rows: denser page — photo fills the card, title+price hug the bottom.
  return {
    sheetPad: '3.5mm 4mm 3.5mm',
    headMargin: '0 0 2mm',
    headPad: '0 0 1mm',
    headSize: '9.5px',
    headStrong: '11px',
    gap: '1.4mm',
    cardPad: '2px',
    imgH: '0',
    titleH: '18px',
    titleSize: '8px',
    pricePad: '2px',
    priceSize: '7px',
    priceStrong: '8.5px',
    gridH: 'calc(297mm - 7mm - 5mm)',
  };
}

/** Shared print CSS for catalog cards — large photo, compact title/price. */
function printCatalogCardCss(d) {
  return `
  .catalog-grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    grid-template-rows: repeat(var(--rows), minmax(0, 1fr)); gap: ${d.gap};
    flex: 1 1 auto; height: ${d.gridH}; min-height: 0; align-content: stretch; }
  .card { border: 1px solid #ddd; border-radius: 2px; padding: ${d.cardPad}; background: #fff;
    display: flex; flex-direction: column; min-height: 0; overflow: hidden; gap: 1px;
    break-inside: avoid; page-break-inside: avoid; }
  .img-box { flex: 1 1 auto; min-height: 0; height: auto; display: flex; align-items: center; justify-content: center;
    padding: 0; margin: 0; overflow: hidden; border-radius: 2px; }
  .img-box.bg-white { background: #fff; }
  .img-box.bg-gray { background: #f5f5f5; }
  .img-box.bg-blue { background: #e3ecf5; }
  .img-box.bg-beige { background: #fdfbf7; }
  .img-box.bg-gradient { background: linear-gradient(135deg,#fdfbfb 0%,#e2e2e2 100%); }
  /* Natural product photo size — contain + mild zoom, no aggressive crop. */
  .card img {
    width: 100%; height: 100%; object-fit: contain; object-position: center;
    transform: scale(var(--img-zoom)); transform-origin: center center;
    display: block;
  }
  .no-img { color: #aaa; font-size: 9px; border: 1px dashed #ccc; padding: 4px; border-radius: 3px; }
  .card h3 { margin: 0; font-size: ${d.titleSize}; line-height: 1.15; max-height: ${d.titleH}; height: auto;
    overflow: hidden; font-weight: 600; flex: 0 0 auto;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .price-list { display: flex; flex-direction: column; gap: 0; background: #f3f4f6; padding: ${d.pricePad};
    border-radius: 2px; margin: 0; flex: 0 0 auto; }
  .price-line { display: flex; justify-content: space-between; align-items: center; font-size: ${d.priceSize}; gap: 2px; line-height: 1.15; }
  .price-label { color: #666; }
  .price-line strong { font-size: ${d.priceStrong}; font-weight: 800; }
  .price-line.dropship strong { color: #d93025; }
  .price-line.etsy strong { color: #1976d2; }
  .price-line.msrp strong { color: #999; text-decoration: line-through; font-size: ${d.priceSize}; font-weight: 500; }`;
}

/** Print zoom: keep a normal product-photo size (default 1.05×). */
function printImgZoom() {
  const z = num(SETTINGS.imgZoom, 1.05);
  // Clamp so export stays readable without looking over-zoomed.
  return Math.min(1.2, Math.max(1, z || 1.05));
}

function buildCatalogCardHtml(it, opts) {
  opts = opts || {};
  const bg = opts.bg || SETTINGS.bgStyle || 'bg-gray';
  const p = calcPricing(it, APP_CFG);
  const imgHtml = it.src
    ? `<img src="${esc(it.src)}" loading="lazy" referrerpolicy="no-referrer">`
    : `<div class="no-img">暂无图片</div>`;
  return `<div class="card">
      <div class="img-box ${bg}">${imgHtml}</div>
      <h3>${esc(displayProductTitle(it))}</h3>
      <div class="price-list">
        <div class="price-line dropship"><span class="price-label">Dropship</span><strong>$${fmt(p.drop)}</strong></div>
        <div class="price-line etsy"><span class="price-label">Etsy Retail</span><strong>$${fmt(p.retail)}</strong></div>
        <div class="price-line msrp"><span class="price-label">MSRP</span><strong>$${fmt(p.msrp)}</strong></div>
      </div>
    </div>`;
}

function buildPaginatedCatalogHtml(items, opts) {
  opts = opts || {};
  const { printRows, printCols, perPage } = getPrintLayout();
  const d = getPrintDensity(printRows);
  const bg = SETTINGS.bgStyle || 'bg-gray';
  const zoom = printImgZoom();
  const title = esc(SETTINGS.compName || 'Catalog');
  const pages = [];
  for (let i = 0; i < items.length; i += perPage) {
    const chunk = items.slice(i, i + perPage);
    const cards = chunk.map((it) => buildCatalogCardHtml(it, { bg })).join('');
    const pageNo = Math.floor(i / perPage) + 1;
    const pageTotal = Math.ceil(items.length / perPage) || 1;
    pages.push(`<section class="sheet">
      <header class="sheet-head"><strong>${title}</strong><span>${pageNo} / ${pageTotal}</span></header>
      <div class="catalog-grid">${cards}</div>
    </section>`);
  }

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title} — Product Catalog</title>
<style>
  :root { --img-zoom: ${zoom}; --cols: ${printCols}; --rows: ${printRows}; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #222;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", Arial, sans-serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { width: 210mm; min-height: 297mm; padding: ${d.sheetPad}; page-break-after: always; break-after: page;
    display: flex; flex-direction: column; }
  .sheet:last-child { page-break-after: auto; break-after: auto; }
  .sheet-head { display: flex; justify-content: space-between; align-items: center;
    margin: ${d.headMargin}; padding: ${d.headPad}; border-bottom: 1px solid #e5e7eb;
    font-size: ${d.headSize}; color: #64748b; flex: 0 0 auto; line-height: 1.1; }
  .sheet-head strong { font-size: ${d.headStrong}; color: #111; font-weight: 700; }
  ${printCatalogCardCss(d)}
  @page { size: A4 portrait; margin: 0; }
  @media print {
    html, body { width: 210mm; height: auto; background: #fff; }
    .sheet { width: 210mm; height: 297mm; min-height: 297mm; max-height: 297mm; padding: ${d.sheetPad}; margin: 0;
      overflow: hidden; page-break-inside: avoid; }
    .catalog-grid { height: ${d.gridH}; }
  }
  @media screen {
    body { background: #e8eaed; padding: 16px; }
    .sheet { max-width: 210mm; margin: 0 auto 16px; background: #fff;
      box-shadow: 0 2px 12px rgba(0,0,0,.12); }
  }
</style>
</head>
<body>
${pages.join('\n') || '<section class="sheet"><p>暂无产品</p></section>'}
${opts.autoPrint ? `<script>
  window.addEventListener('load', function () {
    setTimeout(function () { window.focus(); window.print(); }, 250);
  });
<\/script>` : ''}
</body>
</html>`;
}

/** 导出画册：分页静态 HTML，可离线打开并打印为多页 PDF */
function saveAsHTML() {
  if (!parsedItems.length) return toast('请先导入数据', 'warn');

  const html = buildPaginatedCatalogHtml(parsedItems, { autoPrint: false });
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Catalog_${new Date().toISOString().slice(0,10)}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  const pages = Math.ceil(parsedItems.length / getPrintLayout().perPage) || 1;
  toast(`画册已导出（${parsedItems.length} 款 / ${pages} 页，可离线打开并打印 PDF）`, 'ok', 4000);
}

/** 打印/PDF：打开独立分页文档，避免 Hub 布局把内容裁成 1 页 */
function printCatalog() {
  if (!parsedItems.length) return toast('请先导入数据', 'warn');

  // In shop view, print the Etsy shop album (covers + grids).
  if (catalogViewMode === 'shops') {
    return exportShopCatalog();
  }

  const filtered = [];
  const search = ($cpro('searchInput')?.value || '').trim().toLowerCase();
  parsedItems.forEach((item) => {
    if (catalogViewMode === 'suppliers') {
      const s = supplierOfItem(item);
      if (currentSupplier === '__unlabeled__') {
        if (s && s !== '未标注供应链' && !isJunkSupplierLabel(s)) return;
      } else if (currentSupplier !== 'all' && s !== currentSupplier) return;
    } else {
      if (currentCategory !== 'All' && item.categoryL1 !== currentCategory) return;
      if (currentSubCategory !== 'All' && item.categoryL2 !== currentSubCategory) return;
    }
    if (search) {
      const hay = [item.title, item.categoryL1, item.categoryL2, item.desc, item.craft, item.supplier, item.supplier_name, item.shop].join(' ').toLowerCase();
      if (!hay.includes(search)) return;
    }
    filtered.push(item);
  });
  if (!filtered.length) return toast('当前筛选下没有可打印的产品', 'warn');

  const html = buildPaginatedCatalogHtml(filtered, { autoPrint: false });
  const pages = Math.ceil(filtered.length / getPrintLayout().perPage) || 1;

  // Prefer same-tab iframe print (works when popups are blocked / Simple Browser).
  try {
    const old = document.getElementById('catalog-print-frame');
    if (old) old.remove();
    const iframe = document.createElement('iframe');
    iframe.id = 'catalog-print-frame';
    iframe.setAttribute('title', 'Catalog Pro Print');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument || iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();
    const runPrint = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        toast(`打印预览（${filtered.length} 款 / ${pages} 页）`, 'ok', 3000);
      } catch (err) {
        console.error(err);
        // Fallback: download printable HTML
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `Catalog_Print_${new Date().toISOString().slice(0, 10)}.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        toast('已下载可打印画册，请打开后用浏览器打印/PDF', 'warn', 5000);
      } finally {
        setTimeout(() => { try { iframe.remove(); } catch (e) {} }, 1500);
      }
    };
    setTimeout(runPrint, 350);
    return;
  } catch (err) {
    console.error(err);
  }

  // Last resort: blob download
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Catalog_Print_${new Date().toISOString().slice(0, 10)}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast(`已下载可打印画册（${filtered.length} 款 / ${pages} 页）`, 'ok', 4000);
}

function hardReset() {
  if (!confirm('清除所有商品数据？（类目库与参数设置会保留）')) return;
  pushUndo('清空数据');
  parsedItems = [];
  localStorage.removeItem(LS_ITEMS);
  shopPlan = { version: 5, maxPerShop: SHOP_MAX_PRODUCTS, groupBy: 'theme', builtAt: '', shops: [] };
  try { localStorage.removeItem(LS_SHOP_PLAN); } catch (e) {}
  currentCategory = 'All'; currentSubCategory = 'All'; openCategory = null;
  currentShopId = 'all';
  currentSupplier = 'all';
  supplierDirExpanded = false;
  catalogViewMode = 'category';
  setCatalogViewMode('category');
  $cpro('preview').style.display = 'none';
  $cpro('pasteZone').style.display = 'block';
  toast('已清空，可按 Ctrl+Z 撤销', 'ok');
}

/* ---------- 启动 ---------- */
function boot() {
  loadSettings();
  loadState();
  loadShopPlan();
  renderConfigPanel();

  if (parsedItems.length) {
    $cpro('pasteZone').style.display = 'none';
    $cpro('preview').style.display = 'block';
    renderCategories();
    renderPages();
    // Product titles must be English — translate any leftover Chinese on boot.
    const zhN = parsedItems.filter((i) => i && titleHasChinese(i.title)).length;
    if (zhN) {
      toast(`检测到 ${zhN} 条中文标题，正在自动英文化…`, 'warn', 3200);
      enforceEnglishOnlyTitles({ silent: false });
    }
  } else {
    renderCategories();
  }


  if (typeof XLSX === 'undefined' || typeof JSZip === 'undefined') {
    toast('Excel 解析库加载失败（可能离线）。粘贴导入仍可用', 'warn', 6000);
  }

  // 实时汇率：按需刷新（离线静默沿用上次）
  maybeRefreshFx();
}


function bindDomInputs() {
$cpro('pasteArea').addEventListener('paste', async function (e) {
  const text = e.clipboardData.getData('text/plain');
  if (!text) return;
  if (!text.includes('\t')) return toast('请粘贴从 Excel 复制的表格数据（含制表符）', 'warn');

  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+$/, '')).filter(l => l.trim());
  if (lines.length < 2) return toast('数据行太少，至少需要表头 + 1 行', 'warn');

  const headers = lines[0].split('\t').map(h => h.trim());
  const cols = detectColumns(headers);

  if (cols.titleIdx === -1) {
    return toast('未找到「商品标题」列，请检查表头。可识别的关键词：商品标题/名称/Title', 'err', 5000);
  }
  if (cols.priceIdx === -1) {
    toast('未找到价格列，价格将按 0 处理（可后续在弹窗补填）', 'warn', 4000);
  }

  pushUndo('粘贴导入');
  const items = [];
  let seq = parsedItems.length;
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split('\t');
    const it = buildItem(cells, cols, '', { seq: ++seq });
    if (it) items.push(it);
  }
  if (!items.length) return toast('未解析出任何商品', 'err');

  pushUndo('粘贴导入');
  const beforeLen = parsedItems.length;
  await prepareItemsForDedupe(items);
  const { added, skipped, updated } = dedupeAndAppend(items);
  items.forEach((it) => { try { delete it._matchEn; } catch (e) {} });
  const fresh = parsedItems.slice(beforeLen);
  $cpro('pasteZone').style.display = 'none';
  $cpro('preview').style.display = 'block';
  $cpro('pasteArea').value = '';
  // Allow Chinese briefly until enforceEnglishOnlyTitles / autoTranslate finishes.
  saveItems(true, { allowChinese: true });
  renderCategories(); renderPages();
  let pasteMsg = `导入 ${added} 件`;
  if (updated) pasteMsg += `，合并已有 ${updated} 件`;
  if (skipped) pasteMsg += `，跳过重复 ${skipped} 件`;
  toast(pasteMsg, 'ok');
  await enforceEnglishOnlyTitles({ silent: false });
  try { normalizeItemCategories(); } catch (e) {}
  try { renderSupplierDirectory(); } catch (e) {}
  try { renderCategories(); renderPages(); } catch (e) {}
  autoScanChineseTextImages(fresh);
});
$cpro('excelInput').addEventListener('change', async function (e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  const loader = $cpro('loadingOverlay');
  const loadingText = $cpro('loadingText');
  const subText = $cpro('loadingSubText');
  loader.classList.add('show');

  let doneFiles = 0;
  const failed = [];
  const supplierNames = [];
  const parts = await mapPool(files, 2, async (file) => {
    try {
      const items = await parseExcelFile(file);
      // parseExcelFile already tagged source_file / filled blanks from file name.
      applySupplierFromImportFile(items, file.name);
      const fromFile = new Set();
      items.forEach((it) => {
        const s = supplierOfItem(it);
        if (s && s !== '未标注供应链' && !fromFile.has(s)) {
          fromFile.add(s);
          if (supplierNames.indexOf(s) === -1) supplierNames.push(s);
        }
      });
      doneFiles += 1;
      loadingText.textContent = `正在解析 (${doneFiles}/${files.length})`;
      const labelHint = fromFile.size
        ? [...fromFile].slice(0, 2).join('、') + (fromFile.size > 2 ? '…' : '')
        : '未标注';
      subText.textContent = `${file.name} → ${fromFile.size || 0} 家供应链（${labelHint}）`;
      return items;
    } catch (err) {
      console.error(err);
      failed.push(file.name);
      doneFiles += 1;
      loadingText.textContent = `正在解析 (${doneFiles}/${files.length})`;
      return [];
    }
  });
  const all = parts.flat();
  e.target.value = '';
  loader.classList.remove('show');

  if (!all.length) return toast('未解析出商品，请检查表头是否包含「商品标题」', 'err', 5000);

  pushUndo('导入 Excel');
  const beforeLen = parsedItems.length;
  loadingText.textContent = '正在对齐已有商品…';
  subText.textContent = '中文标题预翻译，避免重导入变成新品';
  loader.classList.add('show');
  try {
    await prepareItemsForDedupe(all);
  } catch (e) {}
  const { added, skipped, updated } = dedupeAndAppend(all);
  all.forEach((it) => { try { delete it._matchEn; } catch (err) {} });
  parsedItems.forEach((it) => { try { delete it._matchEn; } catch (err) {} });
  loader.classList.remove('show');
  const fresh = parsedItems.slice(beforeLen);
  $cpro('pasteZone').style.display = 'none';
  $cpro('preview').style.display = 'block';
  saveItems(true, { allowChinese: true });
  renderCategories(); renderPages();

  let msg = `导入 ${added} 件`;
  if (updated) msg += `，合并已有 ${updated} 件（中文重导入不会变成新品）`;
  if (skipped) msg += `，跳过重复 ${skipped} 件`;
  if (supplierNames.length) msg += ` · 供应商：${supplierNames.slice(0, 5).join('、')}${supplierNames.length > 5 ? '…' : ''}`;
  if (failed.length) msg += `；${failed.length} 个文件解析失败`;
  toast(msg, failed.length ? 'warn' : 'ok', 5000);

  // Product titles must be English — never leave Chinese names in the catalog.
  await enforceEnglishOnlyTitles({ silent: false });
  try { normalizeItemCategories(); } catch (e) {}
  try { renderSupplierDirectory(); } catch (e) {}
  try { renderCategories(); renderPages(); } catch (e) {}
  autoScanChineseTextImages(fresh);
});
$cpro('jsonInput').addEventListener('change', async function (e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  const loader = $cpro('loadingOverlay');
  const loadingText = $cpro('loadingText');
  loader.classList.add('show');

  let all = [], mergedCats = 0;
  for (let i = 0; i < files.length; i++) {
    loadingText.textContent = `正在读取存档 (${i+1}/${files.length})`;
    await new Promise(r => setTimeout(r, 30));
    try {
      const text = await files[i].text();
      const d = JSON.parse(text);
      const items = Array.isArray(d) ? d : (d.items || []);
      all = all.concat(items);
      // 类目树：合并（并集），不覆盖现有
      const tree = d.categoryTree;
      if (tree && typeof tree === 'object') {
        Object.keys(tree).forEach(l1 => {
          if (!categoryTree[l1]) { categoryTree[l1] = Array.isArray(tree[l1]) ? [...tree[l1]] : []; mergedCats++; }
          else {
            (Array.isArray(tree[l1]) ? tree[l1] : []).forEach(l2 => {
              if (!categoryTree[l1].includes(l2)) { categoryTree[l1].push(l2); mergedCats++; }
            });
          }
        });
      }
    } catch (err) { console.error('读取存档失败', files[i].name, err); }
  }
  e.target.value = '';
  loader.classList.remove('show');

  if (!all.length) return toast('未从存档中读取到商品', 'err');

  pushUndo('导入存档');
  const { added, skipped } = dedupeAndAppend(all);
  normalizeItemCategories();
  saveTree(); saveItems(true);

  $cpro('pasteZone').style.display = 'none';
  $cpro('preview').style.display = 'block';
  renderCategories(); renderPages();

  let msg = `读取 ${added} 件`;
  if (skipped) msg += `，跳过重复 ${skipped} 件`;
  if (mergedCats) msg += `，合并 ${mergedCats} 个新类目`;
  toast(msg, 'ok', 4000);
});

}


  function loadSkuTable() {
  try {
    const raw = localStorage.getItem(LS_SKU);
    if (!raw) return;
    const data = JSON.parse(raw);
    skuRows = data && Array.isArray(data.rows) ? data.rows : [];
    skuReport = data && data.report ? data.report : null;
  } catch (e) {
    skuRows = [];
    skuReport = null;
  }
}

function saveSkuTable(silent) {
  try {
    localStorage.setItem(LS_SKU, JSON.stringify({
      version: 1,
      savedAt: new Date().toISOString(),
      rows: skuRows,
      report: skuReport,
    }));
    return true;
  } catch (e) {
    if (!silent) toast('SKU 表保存失败（本地存储可能已满）', 'err', 5000);
    return false;
  }
}

function renderSkuSide() {
  const host = $cpro('skuSideList');
  if (!host) return;
  const missing = skuRows.filter((r) => !String(r && r.sku || '').trim()).length;
  host.innerHTML = `<div class="sku-side-note">
    <strong>内部 SKU 表</strong>
    <p>一行一个变体，用来导出店小秘。采购参考价和来源 URL 只在这张表里，不会写进合作卖家画册、店铺 PDF 或打印页。</p>
    <p>${skuRows.length} 行${missing ? ` · ${missing} 行缺 SKU` : ''}</p>
  </div>`;
}

function openSkuTable() {
  const paste = $cpro('pasteZone');
  const preview = $cpro('preview');
  if (paste) paste.style.display = 'none';
  if (preview) preview.style.display = 'block';
  setCatalogViewMode('sku');
}

function visibleSkuEntries() {
  const q = ($cpro('searchInput')?.value || '').trim().toLowerCase();
  return skuRows.map((row, index) => ({ row, index })).filter(({ row }) => {
    if (!row) return false;
    if (skuFilter === 'missing' && String(row.sku || '').trim()) return false;
    if (skuFilter === 'blank-price' && row.purchasePriceRmb !== '' && row.purchasePriceRmb != null) return false;
    if (!q || typeof CatalogSku === 'undefined') return true;
    const hay = CatalogSku.COLUMN_KEYS.map((key) => row[key]).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  });
}

function skuFieldHtml(row, index, key) {
  const val = row[key] == null ? '' : row[key];
  const wide = key === 'remark' || key === 'sourceUrl' || key === 'platformSku' || key === 'nameZh' || key === 'nameEn';
  if (wide) {
    return `<textarea onchange="updateSkuCell(${index},'${key}',this.value)">${esc(val)}</textarea>`;
  }
  const missing = key === 'sku' && !String(val).trim() ? ' class="sku-missing"' : '';
  return `<input${missing} type="text" value="${esc(val)}" onchange="updateSkuCell(${index},'${key}',this.value)">`;
}

function renderSkuBoard() {
  const previewEl = $cpro('preview');
  if (!previewEl) return;
  if (typeof CatalogSku === 'undefined') {
    previewEl.innerHTML = '<div class="sku-board"><p>SKU 模块没有加载。</p></div>';
    return;
  }
  const entries = visibleSkuEntries();
  const pages = Math.max(1, Math.ceil(entries.length / SKU_PAGE_SIZE));
  if (skuPage >= pages) skuPage = pages - 1;
  if (skuPage < 0) skuPage = 0;
  const slice = entries.slice(skuPage * SKU_PAGE_SIZE, (skuPage + 1) * SKU_PAGE_SIZE);
  const head = CatalogSku.COLUMN_KEYS.map((key, i) => {
    const label = CatalogSku.UI_LABELS[i] || key;
    const title = CatalogSku.HEADERS[i] || label;
    return `<th title="${esc(title)}">${esc(label)}</th>`;
  }).join('');
  const body = slice.map(({ row, index }) => {
    const cells = CatalogSku.COLUMN_KEYS.map((key) => `<td>${skuFieldHtml(row, index, key)}</td>`).join('');
    return `<tr>
      <td class="sku-check"><input type="checkbox" class="sku-pick" data-sku-id="${esc(row.id)}"></td>
      ${cells}
    </tr>`;
  }).join('');
  const report = skuReport && skuReport.summary
    ? `<pre class="sku-report">${esc(skuReport.summary)}</pre>`
    : `<p class="sku-report sku-report-empty">从当前目录生成后，这里会说明哪些商品拆出了变体、哪些没有变体明细。</p>`;
  const empty = entries.length
    ? ''
    : `<p class="sku-empty">${skuRows.length ? '当前筛选下没有 SKU 行。' : '还没有 SKU 行。点「从当前目录生成」用已导入商品建表。'}</p>`;
  previewEl.innerHTML = `<div class="sku-board">
    <div class="sku-toolbar">
      <button type="button" onclick="generateSkuRowsFromCatalog()">从当前目录生成</button>
      <button type="button" class="ghost" onclick="addSkuRow()">新增一行</button>
      <button type="button" class="danger" onclick="deleteSelectedSkuRows()">删除勾选</button>
      <button type="button" class="excel" onclick="exportSkuDianxiaomi()">导出店小秘</button>
      <button type="button" class="ghost ${skuFilter === 'all' ? 'is-on' : ''}" onclick="setSkuFilter('all')">全部</button>
      <button type="button" class="ghost ${skuFilter === 'missing' ? 'is-on' : ''}" onclick="setSkuFilter('missing')">缺 SKU</button>
      <button type="button" class="ghost ${skuFilter === 'blank-price' ? 'is-on' : ''}" onclick="setSkuFilter('blank-price')">采购价为空</button>
      <span class="sku-page-label">${entries.length} 行 · 第 ${skuPage + 1}/${pages} 页</span>
      <button type="button" class="ghost" onclick="setSkuPage(-1)">上一页</button>
      <button type="button" class="ghost" onclick="setSkuPage(1)">下一页</button>
    </div>
    ${report}
    <div class="sku-scroll">
      <table class="sku-table">
        <thead><tr><th></th>${head}</tr></thead>
        <tbody>${body}</tbody>
      </table>
      ${empty}
    </div>
  </div>`;
  renderSkuSide();
}

function updateSkuCell(index, field, value) {
  const row = skuRows[index];
  if (!row || typeof CatalogSku === 'undefined') return;
  if (CatalogSku.COLUMN_KEYS.indexOf(field) === -1) return;
  row[field] = value;
  row.dirty = true;
  saveSkuTable(true);
}

function setSkuFilter(mode) {
  skuFilter = mode === 'missing' || mode === 'blank-price' ? mode : 'all';
  skuPage = 0;
  renderSkuBoard();
}

function setSkuPage(delta) {
  skuPage += delta;
  renderSkuBoard();
}

function addSkuRow() {
  if (typeof CatalogSku === 'undefined') return toast('SKU 模块没有加载', 'err');
  const row = CatalogSku.emptyRow();
  row.id = 'sku-manual-' + Date.now();
  row.dirty = true;
  skuRows.push(row);
  skuFilter = 'all';
  skuPage = Math.max(0, Math.ceil(skuRows.length / SKU_PAGE_SIZE) - 1);
  saveSkuTable();
  if (catalogViewMode !== 'sku') openSkuTable();
  else renderSkuBoard();
}

function deleteSelectedSkuRows() {
  const picks = Array.from(document.querySelectorAll('#catalog-pro-root .sku-pick:checked'))
    .map((el) => el.getAttribute('data-sku-id'))
    .filter(Boolean);
  if (!picks.length) return toast('请先勾选要删除的 SKU 行', 'warn');
  if (!confirm(`删除勾选的 ${picks.length} 行？`)) return;
  const drop = new Set(picks);
  skuRows = skuRows.filter((row) => !drop.has(row.id));
  saveSkuTable();
  renderSkuBoard();
}

function generateSkuRowsFromCatalog() {
  if (typeof CatalogSku === 'undefined') return toast('SKU 模块没有加载', 'err');
  if (!parsedItems.length) return toast('请先导入或同步商品到目录', 'warn');
  if (skuRows.length && !confirm('用当前目录重新生成 SKU 表？表里已经改过的内容会被覆盖。')) return;
  const result = CatalogSku.rowsFromCatalogItems(parsedItems);
  skuRows = result.rows;
  skuReport = result.report;
  skuPage = 0;
  skuFilter = result.report.missingSku ? 'all' : 'all';
  saveSkuTable();
  openSkuTable();
  const missing = result.report.missingSku || 0;
  toast(
    missing
      ? `已生成 ${result.rows.length} 行。${missing} 行缺少 SKU，导出前要补上。`
      : `已生成 ${result.rows.length} 行，可以导出店小秘表格。`,
    missing ? 'warn' : 'ok',
    5600,
  );
}

async function exportSkuDianxiaomi() {
  if (typeof CatalogSku === 'undefined') return toast('SKU 模块没有加载', 'err');
  const check = CatalogSku.validateForExport(skuRows);
  if (!check.ok) {
    if ((check.errors || []).some((err) => err.code === 'sku')) skuFilter = 'missing';
    skuPage = 0;
    if (catalogViewMode !== 'sku') openSkuTable();
    else renderSkuBoard();
    toast(check.message, 'err', 8000);
    return;
  }
  try {
    const bytes = await CatalogSku.buildXlsx(check.rows);
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dianxiaomi-sku-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast(`已导出 ${check.rows.length} 行店小秘 SKU 表。表头与模板一致，文件里没有说明文本框。`, 'ok', 5200);
  } catch (err) {
    console.error(err);
    toast(err && err.message ? err.message : '导出失败', 'err', 6000);
  }
}

  function mount(host) {
    if (!host) return;
    host.innerHTML = "<div id=\"catalog-pro-root\" class=\"catalog-pro-root\">" + TEMPLATE + "</div>";
    root = host.querySelector("#catalog-pro-root");

    if (!booted) {
      boot();
      booted = true;
    } else {
      renderConfigPanel();
      if (parsedItems.length) {
        const paste = $cpro("pasteZone");
        const preview = $cpro("preview");
        if (paste) paste.style.display = "none";
        if (preview) preview.style.display = "block";
        renderCategories();
        renderPages();
      } else {
        renderCategories();
      }
    }
    // Deep-link: #/hub/partner-catalog/pro?view=suppliers
    try {
      const hash = String(location.hash || '');
      if (/[?&]view=suppliers\b/i.test(hash) && parsedItems.length) {
        setTimeout(() => { try { openSupplierDirectory(); } catch (e) {} }, 0);
      }
    } catch (e) {}

    // Re-bind inputs every mount because DOM nodes are new.
    bindDomInputs();
    inputsBound = true;

    if (!outsideClickBound) {
      document.addEventListener("click", (e) => {
        const d = $cpro("settingsDetails");
        if (d && d.open && !d.contains(e.target)) d.open = false;
      });
      outsideClickBound = true;
    }
  }

  /**
   * Import Hub 产品总库 (supply) rows into Catalog Pro without wiping existing items.
   * Dedupes by hub_product_id, 1688 link, then title/price/image fingerprint.
   */
  async function importFromHubSupply(rows, opts) {
    opts = opts || {};
    if (!Array.isArray(rows) || !rows.length) return { added: 0, skipped: 0, total: parsedItems.length };

    // Load once when Catalog Pro is not mounted. Never reload while booted —
    // that was wiping in-memory supplier weight edits on hub sync / remount.
    if (!booted) {
      try { loadState(); } catch (e) { /* ignore */ }
      ensureUncategorized();
    }

    pushUndo("从产品总库同步");
    let seq = parsedItems.reduce((m, it) => Math.max(m, num(it._seq, 0)), 0);
    const existingHub = new Set(parsedItems.map((i) => String(i.hub_product_id || "")).filter(Boolean));
    const existingLinks = new Set(
      parsedItems.map((i) => String(i.link1688 || "").trim().toLowerCase()).filter(Boolean),
    );

    const candidates = [];
    let preSkip = 0;
    rows.forEach((p) => {
      const title = String(p.title || "").trim();
      if (!title) {
        preSkip += 1;
        return;
      }
      const hubId = String(p.product_id || p.id || "").trim();
      let link = String(p.link1688 || p.product_url || "").trim();
      if (link.startsWith("//")) link = "https:" + link;
      if (hubId && existingHub.has(hubId)) {
        preSkip += 1;
        return;
      }
      if (link && existingLinks.has(link.toLowerCase())) {
        preSkip += 1;
        return;
      }

      const catRaw =
        String(p.source_category || "").trim()
        || [p.l1, p.l2, p.l3].filter(Boolean).join("/")
        || "";
      const { l1, l2 } = autoCategorize(title, catRaw);
      const price = num(p.dropship_price, 0) || num(p.price, 0);
      let weightKg = 0;
      if (p.weight) weightKg = parseWeight(p.weight);
      const volumeCm3 = weightKg > 0 ? Math.max(50, (weightKg * 1000) / 0.3) : 0;

      let supplierRaw = p.shop || p.supplier_name || p.supplier || p.vendor || "";
      const importSource = String(p.import_source || "").trim();
      // Hub single-file imports label provenance as `文件:basename`.
      if (!String(supplierRaw || "").trim() && /^文件:/.test(importSource)) {
        supplierRaw = importSource.replace(/^文件:/, "");
      }
      const supplier = normalizeSupplierName(supplierRaw);
      const it = {
        title,
        categoryL1: l1,
        categoryL2: l2,
        rawPrice: price,
        src: safeSrc(p.image || ""),
        link1688: link,
        weightKg,
        dimsCm: null,
        volumeCm3,
        customPrices: {},
        desc: String(p.tags || "").trim(),
        craft: normalizeCraftName(p.craft || p.工艺 || ""),
        supplier,
        supplier_name: supplier !== "未标注供应链" ? supplier : "",
        shop: supplier !== "未标注供应链" ? supplier : "",
        source_file: importSource.replace(/^文件:/, "") || p.source_file || "",
        _seq: ++seq,
        hub_product_id: hubId,
        material: String(p.material || "").trim(),
      };
      if (typeof CatalogSku !== "undefined" && CatalogSku.annotateCatalogItem) {
        let priceRaw = p.price_raw || p.priceRaw || "";
        const rawBag = p.raw_import && typeof p.raw_import === "object" ? p.raw_import : null;
        if (!priceRaw && rawBag) {
          const keys = Object.keys(rawBag);
          const key = keys.find((k) => /SKU价|变体价|规格价|SKU价格/.test(k))
            || keys.find((k) => /代发价|拿货价|成本价|进价|价格/.test(k));
          if (key) priceRaw = rawBag[key];
        }
        let specText = String(p.specs || "").trim();
        if (CatalogSku.looksLikeDims && CatalogSku.looksLikeDims(specText)) specText = "";
        const skuCode = String(p.baby_id || "").trim();
        CatalogSku.annotateCatalogItem(it, {
          priceRaw,
          specText,
          skuCode,
          material: p.material || "",
        });
      }
      candidates.push(it);
      if (hubId) existingHub.add(hubId);
      if (link) existingLinks.add(link.toLowerCase());
    });

    const { added, skipped } = dedupeAndAppend(candidates);
    saveItems(true, { allowChinese: true });
    saveTree();

    if (booted && root) {
      const paste = $cpro("pasteZone");
      const preview = $cpro("preview");
      if (paste) paste.style.display = "none";
      if (preview) preview.style.display = "block";
      try {
        renderCategories();
        renderPages();
      } catch (e) { /* UI may be mid-remount */ }
      if (!opts.silent) {
        toast(`产品总库同步：新增 ${added}，跳过 ${skipped + preSkip}`, added ? "ok" : "warn", 4000);
      }
      try { await enforceEnglishOnlyTitles({ silent: !!opts.silent }); } catch (e) {}
      if (added > 0) {
        const fresh = parsedItems.slice(Math.max(0, parsedItems.length - added));
        autoScanChineseTextImages(fresh);
      }
    } else {
      try { await enforceEnglishOnlyTitles({ silent: true }); } catch (e) {}
    }

    return { added, skipped: skipped + preSkip, total: parsedItems.length };
  }

  Object.assign(window, {
    A,
    addMainCategory,
    addSubCategory,
    autoCategorize,
    autoTranslateItems,
    enforceEnglishOnlyTitles,
    displayProductTitle,
    dedupeCatalogInPlace,
    bindDomInputs,
    boot,
    buildItem,
    calcOrderHandlingFee,
    calcPricing,
    calcShippingFee,
    getChannelTiers,
    shippingWeightForChannel,
    openShipChannelForModalItem,
    setShipChannelTierFromText,
    clearShipChannelCustomTiers,
    copyBuiltinTiersToChannel,
    setShipChannelDefaultKg,
    setShipChannelForceKg,
    setShipChannelWeightMode,
    setShipChannelCountry,
    updateActiveShipChannel,
    deleteShipChannel,
    upsertShipChannelForSupplier,
    selectShipChannel,
    resolveShippingChannel,
    getShippingChannel,
    listShippingChannelKeys,
    ensureShippingChannels,
    calcStorageFee,
    clearDropIndicator,
    cloneTree,
    closeModal,
    copyInquiry,
    dedupeAndAppend,
    deepMerge,
    deleteItem,
    deleteMainCategory,
    deleteSubCategory,
    detectColumns,
    ensureUncategorized,
    esc,
    exportJSON,
    extractImg,
    fallbackCopy,
    fetchLiveRate,
    fetchTranslation,
    fingerprint,
    fmt,
    fxStatusText,
    getTiers,
    hardReset,
    listMonths,
    loadFxMeta,
    loadSettings,
    loadState,
    manualTranslate,
    maybeRefreshFx,
    moveMainCategory,
    moveSubCategory,
    normalizeItemCategories,
    num,
    openModal,
    parseDims,
    parseExcelFile,
    parsePrice,
    parseWeight,
    printCatalog,
    buildPaginatedCatalogHtml,
    buildCatalogCardHtml,
    getPrintDensity,
    printCatalogCardCss,
    printImgZoom,
    buildShopCatalogHtml,
    buildShopCoverHtml,
    exportShopCatalog,
    planEtsyShops,
    planSupplierShops,
    planOneSupplierShops,
    buildShopsForOneSupplier,
    itemsMatchingSupplierKey,
    estimateSupplierShopSplits,
    hasChineseChars,
    englishBrandFromLabel,
    displayShopNameEn,
    renameShop,
    shopCustomNameKey,
    setCatalogViewMode,
    switchShop,
    rebuildShopPlan,
    groupItemsIntoShopsByCraft,
    groupItemsIntoShopsByCategory,
    groupItemsIntoShopsBySupplier,
    groupItemsIntoShopsByTitleTheme,
    inferShopThemeFromTitle,
    SHOP_MATERIALS,
    inferMaterialFromTitle,
    designShopName,
    shopThemeOfItem,
    shopCategoryOfItem,
    shopSupplierOfItem,
    supplierOfItem,
    normalizeSupplierName,
    supplierFromImportFileName,
    applySupplierFromImportFile,
    backfillSupplierFromSourceFile,
    supplierToShopEnglish,
    categoryToShopEnglish,
    normalizeCraftName,
    enrichSupplierFromHubSupply,
    filterBySupplier,
    collectSupplierStats,
    scrubJunkImportLabels,
    isJunkSupplierLabel,
    strip1688ExportPrefix,
    renderSupplierDirectory,
    switchSupplier,
    openSupplierDirectory,
    openSkuTable,
    generateSkuRowsFromCatalog,
    exportSkuDianxiaomi,
    addSkuRow,
    deleteSelectedSkuRows,
    updateSkuCell,
    setSkuFilter,
    setSkuPage,
    renderSkuBoard,
    supplierLabelShort,
    toggleSupplierDirectoryRail,
    shortSupplierLabel,
    bulkSetSupplierWeight,
    applySupplierBulkWeightFromInput,
    applyCfgChannelBulkWeight,
    applyNamedSupplierBulkWeight,
    saveSupplier,
    saveCraft,
    supplierLabel,
    supplierOfItem,
    scoreTextOverlayPanel,
    scoreChineseTextLineDensity,
    autoScanChineseTextImages,
    scanLogoWatermarks,
    deleteLogoFlaggedItems,
    toggleScanSelect,
    selectAllChineseScan,
    deleteSelectedScanItems,
    toggleItemSelect,
    selectAllVisibleChinese,
    deleteSelectedItems,
    itemHasChineseFlag,
    renderBulkSelectBar,
    cropLogoFlaggedCorners,
    clearLogoFlags,
    closeLogoScanPanel,
    analyzeImageLogoWatermark,
    getPrintLayout,
    pushUndo,
    renameMainCategory,
    renameSubCategory,
    renderCategories,
    renderConfigPanel,
    renderModalPrice,
    renderPages,
    resetCategoryTree,
    safeSrc,
    save1688Link,
    saveAsHTML,
    saveCategoryChange,
    saveCfg,
    saveCustomPrice,
    saveFxMeta,
    saveItemAttr,
    saveItems,
    saveModalDesc,
    saveSettings,
    saveTree,
    searchEtsy,
    setDropIndicator,
    setFxManual,
    switchCategory,
    toast,
    toggleCatEdit,
    toggleCategory,
    toggleDrawer,
    undo,
    update1688Btn,
    updateSubCatOptions
  });

  window.CatalogPro = {
    mount,
    importFromHubSupply,
    click(id) {
      const el = $cpro(id);
      if (el) el.click();
    },
  };
})();
