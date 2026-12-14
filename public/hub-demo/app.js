(() => {
  const KEY = "csh-static-hub-v1";
  const IDB_NAME = "csh-hub-idb-v1";
  const IDB_STORE = "kv";
  const IDB_SUPPLY_KEY = "supply";
  const TARGET = 100;

  /**
   * Slim sidebar: only 选品中心 / 产品总库 / Catalog Pro.
   * Other routes stay in renderBody (URL still works); not deleted.
   */
  const NAV = [
    {
      label: "选品中心",
      items: [
        ["#/hub/market", "Etsy 全类目研究"],
        ["#/hub/market/etsy-1688", "1688 采购指令"],
      ],
    },
    {
      label: "产品总库",
      items: [["#/hub/product-list", "产品总库"]],
    },
    {
      label: "Catalog Pro",
      items: [
        ["#/hub/partner-catalog/pro", "Catalog Pro 画册"],
        ["#/hub/partner-catalog/pro?view=suppliers", "供应商目录"],
      ],
    },
  ];

  /** Hidden from sidebar; still served by renderBody. */
  const LEGACY_HIDDEN_ROUTES = [
    "#/hub",
    "#/hub/catalog-intake",
    "#/hub/products",
    "#/hub/suppliers",
    "#/hub/inquiries",
    "#/hub/costs",
    "#/hub/quotes",
    "#/hub/portfolio",
    "#/hub/portfolio/classify",
    "#/hub/portfolio/markets",
    "#/hub/portfolio/stores",
    "#/hub/portfolio/assign",
    "#/hub/portfolio/media",
    "#/hub/portfolio/brand",
    "#/hub/partner-catalog",
    "#/hub/albums",
    "#/seller",
    "#/hub/ads/facebook",
    "#/hub/ads/etsy",
    "#/hub/leads",
    "#/hub/leads/survey",
    "#/hub/customers",
    "#/hub/customers/needs",
    "#/hub/customers/whatsapp",
    "#/hub/customers/email",
    "#/hub/pushes",
    "#/hub/follow-ups",
    "#/hub/orders",
    "#/hub/orders/purchase",
    "#/hub/orders/production",
    "#/hub/orders/logistics",
    "#/hub/orders/after-sales",
    "#/hub/settings/data",
    "#/hub/settings/access",
    "#/hub/settings/evidence",
    "#/hub/settings/audit",
    "#/hub/competitors",
    "#/hub/opportunities",
    "#/hub/craft",
  ];

  const ui = {
    route: "#/",
    toast: "",
    menuOpen: false,
    sidebarCollapsed: false,
    productQ: "",
    productL3: "all",
    productCraft: "all",
    productSupplier: "all",
    productVerify: "all",
    productImage: "all",
    productDropship: "all",
    productCustom: "all",
    productPriceMin: "",
    productPriceMax: "",
    supplyPage: 1,
    supplyPageSize: 80,
    filtersOpen: false,
    listPaste: "",
    intakePaste: "",
    intakeFilter: "all",
    catalogL3: "all",
    selectedStore: "",
    assignStore: "",
    mediaProduct: "",
    draftName: "",
    etsyQ: "",
    etsySelectedId: null,
    etsyExpanded: {},
    etsyLeavesOnly: false,
    importOpen: false,
    importStep: 1,
    importSourceLabel: "",
    importHeaders: [],
    importRows: [],
    importMapping: {},
    importUnmatched: [],
    importImagesByRow: {},
    importDrafts: [],
    importBusy: false,
    importQueueTick: 0,
  };

  /** Pending File objects for multi-select import (kept outside ui to survive re-render). */
  let pendingImportFiles = [];

  let state = load();

  function uid(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function emptyState() {
    return {
      supply: [],
      products: [],
      suppliers: [],
      inquiries: [],
      quotes: [],
      costs: [],
      ads: [],
      leads: [],
      customers: [],
      pushes: [],
      followups: [],
      markets: [],
      stores: [],
      events: [],
      assets: [],
      competitors: [],
      opportunities: [],
      crafts: [],
      evidence: [],
      audit: [],
      intakeRows: [],
      importBatches: [],
      settings: { operator: "运营员", note: "本机浏览器存储，不自动外发" },
    };
  }

  function ensureSupplyProductIds(list) {
    let changed = false;
    (list || []).forEach((p) => {
      if (!p.product_id) {
        p.product_id = p.id || uid("pid");
        changed = true;
      }
      if (!p.verify_status) {
        p.verify_status = p.image ? "待核实" : "待补充";
        changed = true;
      }
      if (!p.image_status) {
        p.image_status = p.image ? "有图" : "待补充";
        changed = true;
      }
    });
    return changed;
  }

  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
    });
  }

  function idbReq(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IndexedDB request failed"));
    });
  }

  async function idbGetSupply() {
    const db = await idbOpen();
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const value = await idbReq(store.get(IDB_SUPPLY_KEY));
      return Array.isArray(value) ? value : null;
    } finally {
      db.close();
    }
  }

  async function idbPutSupply(list) {
    const db = await idbOpen();
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      store.put(Array.isArray(list) ? list : [], IDB_SUPPLY_KEY);
      await new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error("IndexedDB write failed"));
        tx.onabort = () => reject(tx.error || new Error("IndexedDB write aborted"));
      });
    } finally {
      db.close();
    }
  }

  async function idbClearSupply() {
    try {
      await idbPutSupply([]);
    } catch (err) {
      console.warn("IndexedDB clear failed", err);
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return emptyState();
      const next = { ...emptyState(), ...JSON.parse(raw) };
      if (!Array.isArray(next.importBatches)) next.importBatches = [];
      if (!Array.isArray(next.supply)) next.supply = [];
      // Supply may still live in legacy localStorage until hydrate migrates it to IndexedDB.
      ensureSupplyProductIds(next.supply);
      return next;
    } catch {
      return emptyState();
    }
  }

  function stripHeavySupplyRow(p, level) {
    const o = { ...p };
    if (level >= 1) {
      if (o.image && /^data:image\//i.test(String(o.image))) {
        o.image = "";
        o._image_stripped = true;
        if (!o.image_status || o.image_status === "有图") o.image_status = "待补充";
      }
      if (Array.isArray(o.detail_images)) {
        o.detail_images = o.detail_images
          .filter((u) => u && !/^data:image\//i.test(String(u)))
          .slice(0, 8);
      }
      delete o.raw_import;
      delete o.unmapped_raw;
    }
    if (level >= 2) {
      o.image = /^https?:\/\//i.test(String(o.image || "")) ? o.image : "";
      o.detail_images = [];
      o.tags = String(o.tags || "").slice(0, 200);
      o.specs = String(o.specs || "").slice(0, 200);
    }
    if (level >= 3) {
      o.image = "";
      o.detail_images = [];
      o.category_path = Array.isArray(o.category_path) ? o.category_path.slice(0, 3) : [];
    }
    return o;
  }

  function metaPayload(supplyLen) {
    return {
      ...state,
      // Keep localStorage small: product rows live in IndexedDB.
      supply: [],
      supplyStorage: "idb",
      supplyCount: supplyLen,
      importBatches: (state.importBatches || []).map((b) => ({
        ...b,
        skipped_detail: Array.isArray(b.skipped_detail) ? b.skipped_detail.slice(0, 40) : [],
      })),
      audit: (state.audit || []).slice(0, 80),
    };
  }

  function writeLocalMeta(payload) {
    localStorage.setItem(KEY, JSON.stringify(payload));
  }

  /**
   * Persist hub meta in localStorage and product rows in IndexedDB.
   * Falls back to slimmed localStorage-only supply only if IndexedDB is unavailable.
   */
  async function save() {
    const supplyLen = (state.supply || []).length;
    // Drop inline blobs before persist so neither IDB nor fallback LS bloats.
    const startLevel = supplyLen > 2500 ? 2 : supplyLen > 800 ? 1 : 0;
    if (startLevel > 0) {
      state.supply = state.supply.map((p) => stripHeavySupplyRow(p, startLevel));
      state.importBatches = (state.importBatches || []).map((b) => ({
        ...b,
        skipped_detail: Array.isArray(b.skipped_detail) ? b.skipped_detail.slice(0, 40) : [],
      }));
      state.audit = (state.audit || []).slice(0, 40);
    }

    const meta = metaPayload((state.supply || []).length);
    try {
      writeLocalMeta(meta);
    } catch (err) {
      console.warn("localStorage meta 写入失败，尝试压缩后重试", err);
      state.importBatches = (state.importBatches || []).slice(0, 20).map((b) => ({
        ...b,
        skipped_detail: [],
      }));
      state.audit = (state.audit || []).slice(0, 20);
      writeLocalMeta(metaPayload((state.supply || []).length));
    }

    try {
      await idbPutSupply(state.supply || []);
      return true;
    } catch (idbErr) {
      console.warn("IndexedDB 写入失败，回退 localStorage 精简存储", idbErr);
      for (let level = Math.max(1, startLevel); level <= 3; level += 1) {
        try {
          const supply = (state.supply || []).map((p) => stripHeavySupplyRow(p, level));
          const payload = {
            ...metaPayload(supply.length),
            supply,
            supplyStorage: "local",
          };
          writeLocalMeta(payload);
          state.supply = supply;
          ui.toast = `IndexedDB 不可用，已精简后写入本机（级别 ${level}）`;
          return true;
        } catch (err2) {
          console.warn(`压缩级别 ${level} 仍失败`, err2);
        }
      }
      throw idbErr;
    }
  }

  /** Boot: migrate legacy localStorage supply → IndexedDB, then hydrate memory. */
  async function hydrateSupplyStorage() {
    let fromIdb = null;
    try {
      fromIdb = await idbGetSupply();
    } catch (err) {
      console.warn("IndexedDB hydrate failed; keeping localStorage supply if any", err);
    }

    if (fromIdb && fromIdb.length) {
      state.supply = fromIdb;
    } else if ((state.supply || []).length) {
      try {
        await idbPutSupply(state.supply);
        fromIdb = state.supply;
      } catch (err) {
        console.warn("localStorage → IndexedDB migrate failed", err);
      }
    } else {
      state.supply = [];
    }

    ensureSupplyProductIds(state.supply);

    // Once rows live in IndexedDB, strip them from the localStorage meta blob.
    if (fromIdb && fromIdb.length) {
      try {
        writeLocalMeta(metaPayload((state.supply || []).length));
      } catch (err) {
        console.warn("meta rewrite after migrate failed", err);
      }
    }
  }

  function audit(action, detail) {
    state.audit.unshift({
      id: uid("aud"),
      at: new Date().toISOString(),
      action,
      detail,
    });
    state.audit = state.audit.slice(0, 80);
  }

  function toast(msg) {
    ui.toast = msg;
    render();
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      ui.toast = "";
      const el = document.getElementById("toast");
      if (el) el.hidden = true;
    }, 2800);
  }

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function when(iso) {
    if (!iso) return "";
    return new Date(iso).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" });
  }

  function seedTest() {
    const now = new Date().toISOString();
    const p1 = "TEST-prd-sign-01";
    const p2 = "TEST-prd-sign-02";
    const p3 = "TEST-prd-key-01";
    state = {
      ...emptyState(),
      supply: [
        {
          id: "TEST-sup-01",
          title: "TEST 木质门牌 Laser Sign",
          offer_id: "TEST-OFFER-1001",
          shop: "TEST 义乌木作店",
          craft: "激光雕刻",
          price: 12,
          sales: 200,
          l1: "Home & Living",
          l2: "Home Decor",
          l3: "Wall Decor",
          source_category: "家居/墙饰",
          tags: "laser,wood,sign",
        },
        {
          id: "TEST-sup-02",
          title: "TEST 家庭姓名牌 Family Name Sign",
          offer_id: "TEST-OFFER-1002",
          shop: "TEST 义乌木作店",
          craft: "激光雕刻",
          price: 15,
          sales: 80,
          l1: "Home & Living",
          l2: "Home Decor",
          l3: "Wall Decor",
          source_category: "家居/墙饰",
          tags: "family,name",
        },
        {
          id: "TEST-sup-03",
          title: "TEST 树脂钥匙扣",
          offer_id: "TEST-OFFER-2001",
          shop: "TEST 树脂饰品厂",
          craft: "滴胶",
          price: 1.5,
          sales: 500,
          l1: "Accessories",
          l2: "Keychains",
          l3: "Keychains",
          source_category: "饰品/钥匙扣",
          tags: "resin,keychain",
        },
        {
          id: "TEST-sup-04",
          title: "TEST 银质吊坠项链",
          offer_id: "TEST-OFFER-3001",
          shop: "TEST 银饰工坊",
          craft: "铸造",
          price: 22,
          sales: 40,
          l1: "Jewelry",
          l2: "Necklaces",
          l3: "Pendant Necklaces",
          source_category: "饰品/项链",
          tags: "silver,pendant",
        },
      ],
      products: [
        product(p1, "TEST-SKU-1001", "TEST 木质门牌", "Laser Wood Sign", "Wall Decor", "激光雕刻", "已上架", 18, 12, "TEST 义乌木作店"),
        product(p2, "TEST-SKU-1002", "TEST 家庭姓名牌", "Family Name Sign", "Wall Decor", "激光雕刻", "已批准", 22, 15, "TEST 义乌木作店"),
        product(p3, "TEST-SKU-2001", "TEST 树脂钥匙扣", "Resin Keychain", "Keychains", "滴胶", "待核实", 4, 1.5, "TEST 树脂饰品厂"),
        product("TEST-prd-neck-01", "TEST-SKU-3001", "TEST 银质吊坠项链", "Silver Pendant", "Pendant Necklaces", "铸造", "草稿", 36, 22, "TEST 银饰工坊"),
      ],
      suppliers: [
        { id: "TEST-vendor-1", name: "TEST 义乌木作店", city: "义乌", contact: "仅内部备注", note: "门牌与姓名牌" },
        { id: "TEST-vendor-2", name: "TEST 树脂饰品厂", city: "东莞", contact: "仅内部备注", note: "钥匙扣" },
      ],
      inquiries: [
        { id: "TEST-inq-1", supplier: "TEST 义乌木作店", subject: "TEST 门牌起订量与交期", status: "待审核", body: "请确认 MOQ、打样费、交期。此稿仅供人工复制。" },
      ],
      quotes: [
        { id: "TEST-q-1", product: "TEST 木质门牌", supplier: "TEST 义乌木作店", unit: 12, moq: 20, lead: 7 },
      ],
      costs: [
        { id: "TEST-c-1", product: "TEST 木质门牌", purchase: 12, shipping: 3, fee: 1.2, sell: 28 },
      ],
      customers: [
        { id: "TEST-cus-1", name: "TEST Anna", country: "US", email: "anna.test@example.com", whatsapp: "+1 555 0100", channel: "whatsapp", note: "问卷转入" },
        { id: "TEST-cus-2", name: "TEST Ben", country: "UK", email: "ben.test@example.com", whatsapp: "", channel: "email", note: "邮件跟进" },
      ],
      leads: [
        { id: "TEST-lead-1", name: "TEST Clara", country: "CA", email: "clara.test@example.com", whatsapp: "+1 555 0199", source: "Facebook", status: "新线索" },
      ],
      markets: [
        {
          market_id: "TEST-market-home-signs",
          name: "TEST Personalized Home Signs",
          positioning: "个性化家居门牌/姓名牌",
          audience: "北美家居礼品买家",
          l3: "Wall Decor",
          review_status: "待审核",
        },
      ],
      stores: [
        store("TEST-store-signs", "TEST Rustic Name Signs Co.", "TEST 姓名门牌店", "TEST Personalized Home Signs", ["Wooden House Signs", "Family Name Signs"]),
        store("TEST-store-keys", "TEST Resin Key Charm Shop", "TEST 钥匙扣店", "Keychains", ["Resin Keychains"]),
      ],
      assets: [
        asset("TEST-asset-main-01", p1, "sign-main.jpg", "Main Image", "未核实", "可内部参考", false, false),
        asset("TEST-asset-real-02", p2, "family-real.jpg", "Real Product", "已授权", "可提供给合作卖家", true, true),
      ],
      competitors: [
        { id: "TEST-comp-1", name: "TEST 竞品店 A", category: "Wall Decor", note: "人工观察，未自动抓取" },
      ],
      opportunities: [
        { id: "TEST-opp-1", title: "TEST 姓名牌礼品季", note: "节前备货，待人工确认" },
      ],
      crafts: [
        { id: "TEST-craft-1", name: "激光雕刻", note: "适合木质门牌，材料需核实" },
        { id: "TEST-craft-2", name: "滴胶", note: "适合树脂钥匙扣" },
      ],
      evidence: [
        { id: "TEST-ev-1", title: "TEST 供应商目录截图说明", status: "待审核", note: "仅登记文字说明，不存文件" },
      ],
      audit: [{ id: "TEST-aud-1", at: now, action: "载入示例", detail: "示例业务数据" }],
      settings: { operator: "运营员", note: "本机浏览器存储，不自动外发" },
    };
    save();
    toast("已载入示例数据");
  }

  function product(id, sku, name_cn, name_en, subcategory, craft, catalog_status, sell, cost, supplier) {
    return {
      id,
      sku,
      name_cn,
      name_en,
      subcategory,
      craft,
      catalog_status,
      sell,
      cost,
      supplier,
      materials: "",
      moq: 10,
      assigned_store_id: null,
      assignment_status: "unassigned",
      classification: {
        l1: subcategory === "Keychains" ? "Accessories" : subcategory === "Pendant Necklaces" ? "Jewelry" : "Home & Living",
        l2: subcategory === "Pendant Necklaces" ? "Necklaces" : subcategory === "Keychains" ? "Keychains" : "Home Decor",
        l3: subcategory,
        review_status: catalog_status === "待核实" ? "未分类" : "待审核",
        rationale: "人工草稿",
      },
      source_raw: { title: name_cn, offer_id: sku },
    };
  }

  function store(store_id, name_en, name_zh, market_label, sections) {
    return {
      store_id,
      name_en,
      name_zh,
      market_label,
      target_listings: TARGET,
      sections,
      status: "规划中",
      brand_color: "#1976d2",
      font_style: "serif",
      about_en: "TEST store about — not a live Etsy shop.",
      brand_story: "TEST brand story.",
      logo_note: "未上传 · 生成服务未连接",
      banner_note: "未上传 · 生成服务未连接",
    };
  }

  function asset(asset_id, product_id, filename, category, license_status, status, allow_reseller, is_real_photo) {
    return {
      asset_id,
      product_id,
      filename,
      category,
      license_status,
      status,
      allow_reseller,
      is_real_photo,
      is_ai_assisted: false,
    };
  }

  async function clearTest() {
    state = emptyState();
    await idbClearSupply();
    await save();
    toast("已清除本机数据");
  }

  function listedProducts() {
    return state.products.filter((p) =>
      ["已批准", "已上架"].includes(p.catalog_status),
    );
  }

  function fitOf(title, category) {
    const blob = `${title} ${category}`.toLowerCase();
    if (/枪|weapon|成人用品|侵权|disney|nike| replica|仿牌/.test(blob)) return "不推荐";
    if (/定制|custom|手工|handmade|木|银|树脂|婚礼|吊坠|门牌/.test(blob)) return "推荐";
    return "待核实";
  }

  function cellText(v) {
    if (v == null) return "";
    return String(v).trim();
  }

  function parsePriceCell(raw) {
    if (raw == null || raw === "") return 0;
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
    const m = String(raw).replace(/[¥$￥,，\s]/g, "").match(/-?\d+(?:\.\d+)?/);
    return m ? Number(m[0]) : 0;
  }

  function extractImgUrl(raw) {
    if (!raw) return "";
    const s = String(raw).trim();
    if (!s) return "";
    if (/^data:image\//i.test(s)) return s;
    const m = s.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp|gif|avif|bmp)(?:\?[^\s"'<>]*)?/i);
    if (m) return m[0];
    const m2 = s.match(/https?:\/\/[^\s"'<>]+/i);
    return m2 ? m2[0] : "";
  }

  function supplyThumbHtml(src) {
    if (!src) {
      return `<span class="supply-thumb supply-thumb--empty" title="无图片" aria-hidden="true"></span>`;
    }
    return `<img class="supply-thumb" src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" />`;
  }

  /** Map a 2D sheet/matrix into supply rows. Shared by paste/CSV and xlsx. */
  function rowsFromMatrix(matrix, opts = {}) {
    const lines = (matrix || [])
      .map((row) => (Array.isArray(row) ? row : [row]).map(cellText))
      .filter((cols) => cols.some((c) => c));
    if (!lines.length) return [];
    const header = lines[0].map((h) => h.toLowerCase());
    const hasHeader = header.some((h) =>
      /title|名称|产品|name|价格|price|商品|品名|标题|代发|拿货|进价|图片|image/.test(h),
    );
    const dataRows = hasHeader ? lines.slice(1) : lines;
    const idx = (patterns, fallback) => {
      for (const pat of patterns) {
        const i = header.findIndex((h) => (pat instanceof RegExp ? pat.test(h) : h.includes(pat)));
        if (i >= 0) return i;
      }
      return fallback;
    };
    const titleI = hasHeader
      ? idx([/商品标题|产品标题|标题|品名/, /名称/, /\btitle\b/, /product\s*name/, /\bname\b/], 0)
      : 0;
    const priceI = hasHeader
      ? idx([/代发价|拿货价|成本价|进价|批发价/, /价格|售价|单价/, /\bprice\b/, /\bcost\b/], 1)
      : 1;
    const catI = hasHeader ? idx([/一级类目|二级类目|类目|分类/, /category/], 2) : 2;
    const shopI = hasHeader ? idx([/店铺|供应商|厂家/, /\bshop\b/, /supplier|vendor/], 3) : 3;
    const craftI = hasHeader ? idx([/工艺/, /\bcraft\b/], 4) : 4;
    const offerI = hasHeader ? idx([/货号|商品id|产品id/, /\boffer/, /\bsku\b/], -1) : -1;
    const salesI = hasHeader ? idx([/销量/, /\bsales\b/, /\bsold\b/], -1) : -1;
    const tagsI = hasHeader ? idx([/标签/, /\btags?\b/], -1) : -1;
    const imgI = hasHeader
      ? idx([/图片地址|图片链接|主图|图片/, /\bimage\b/, /\bpic(?:ture)?\b/, /\bphoto\b/, /\bimg\b/], -1)
      : -1;
    const imagesByExcelRow = opts.imagesByExcelRow || {};
    return dataRows.map((cols, i) => {
      const title = cols[titleI] || "";
      const price = parsePriceCell(cols[priceI]);
      const category = cols[catI] || "";
      const shop = cols[shopI] || "";
      const craft = cols[craftI] || "";
      const offer = offerI >= 0 ? cols[offerI] : "";
      const sales = salesI >= 0 ? Number(cols[salesI]) || 0 : 0;
      const tags = tagsI >= 0 ? cols[tagsI] : "";
      const excelRow = hasHeader ? i + 1 : i;
      const image = extractImgUrl(imgI >= 0 ? cols[imgI] : "") || imagesByExcelRow[excelRow] || "";
      return {
        id: uid("row"),
        title: title || `未命名 ${i + 1}`,
        price,
        source_category: category,
        shop: shop || "未填店铺",
        craft: craft || "未标注",
        offer_id: offer || `IMP-${i + 1}`,
        sales,
        tags,
        image,
        l1: "",
        l2: "",
        l3: guessL3(title, category),
        fit: fitOf(title, category),
      };
    });
  }

  function parseTable(text) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return [];
    const split = (line) => {
      if (line.includes("\t")) return line.split("\t");
      if (line.includes(",")) return line.split(",");
      return [line];
    };
    return rowsFromMatrix(lines.map(split));
  }

  async function loadXlsxEmbeddedImages(buf) {
    const empty = { imgs: [], anchorMap: {} };
    if (typeof JSZip === "undefined") return empty;
    let zip;
    try {
      zip = await JSZip.loadAsync(buf);
    } catch {
      return empty;
    }
    const tasks = [];
    zip.forEach((p, entry) => {
      if (p.startsWith("xl/media/") && !entry.dir && /\.(png|jpe?g|webp|gif|bmp)$/i.test(p)) {
        tasks.push(
          entry.async("base64").then((b64) => {
            const ext = p.split(".").pop().toLowerCase();
            const mime = ext === "jpg" ? "jpeg" : ext;
            return { data: `data:image/${mime};base64,${b64}` };
          }),
        );
      }
    });
    const imgs = await Promise.all(tasks);
    const anchorMap = {};
    try {
      const wbXml = (await zip.file("xl/workbook.xml")?.async("string")) || "";
      const relXml = (await zip.file("xl/_rels/workbook.xml.rels")?.async("string")) || "";
      const rels = {};
      (relXml.match(/<Relationship[^>]*>/g) || []).forEach((r) => {
        const id = (r.match(/Id="([^"]+)"/) || [])[1];
        const tgt = (r.match(/Target="([^"]+)"/) || [])[1];
        if (id && tgt) rels[id] = tgt.replace(/^\/?(xl\/)?/, "");
      });
      const sheetEntries = [];
      (wbXml.match(/<sheet[^>]*>/g) || []).forEach((s, idx) => {
        const rid = (s.match(/r:id="([^"]+)"/) || [])[1];
        if (rid && rels[rid]) sheetEntries.push({ idx, path: `xl/${rels[rid]}` });
      });
      let imgCursor = 0;
      for (const se of sheetEntries) {
        const sheetPath = se.path.replace(/^xl\//, "");
        const sheetXml = (await zip.file(`xl/${sheetPath}`)?.async("string")) || "";
        const drawRid = (sheetXml.match(/<drawing[^>]*r:id="([^"]+)"/) || [])[1];
        if (!drawRid) continue;
        const sheetRelsPath = `xl/worksheets/_rels/${sheetPath.split("/").pop()}.rels`;
        const sheetRels = (await zip.file(sheetRelsPath)?.async("string")) || "";
        const drawTarget =
          (sheetRels.match(new RegExp(`Id="${drawRid}"[^>]*Target="([^"]+)"`)) || [])[1]
          || (sheetRels.match(new RegExp(`Target="([^"]+)"[^>]*Id="${drawRid}"`)) || [])[1];
        if (!drawTarget) continue;
        const drawPath = `xl/${drawTarget.replace(/^\/?(xl\/)?/, "").replace(/^\.\.\//, "")}`;
        const drawXml = (await zip.file(drawPath)?.async("string")) || "";
        const anchors =
          drawXml.match(/<(?:twoCellAnchor|oneCellAnchor|absoluteAnchor)[\s\S]*?<\/(?:twoCellAnchor|oneCellAnchor|absoluteAnchor)>/g)
          || [];
        anchorMap[se.idx] = anchorMap[se.idx] || {};
        anchors.forEach((a) => {
          const rowM = a.match(/<xdr:from>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>/);
          if (!rowM) {
            imgCursor += 1;
            return;
          }
          const rowIdx = Number(rowM[1]);
          if (imgs[imgCursor]) {
            anchorMap[se.idx][rowIdx] = imgs[imgCursor].data;
            imgCursor += 1;
          }
        });
      }
    } catch (err) {
      console.warn("解析 xlsx 图片锚点失败", err);
    }
    return { imgs, anchorMap };
  }

  async function parseXlsxBuffer(buf) {
    if (typeof XLSX === "undefined") {
      throw new Error("缺少 XLSX 库，无法读取表格");
    }
    const wb = XLSX.read(buf, { type: "array", cellDates: true });
    const { imgs, anchorMap } = await loadXlsxEmbeddedImages(buf);
    const out = [];
    wb.SheetNames.forEach((name, sheetIdx) => {
      const sheet = wb.Sheets[name];
      if (!sheet) return;
      const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false });
      out.push(...rowsFromMatrix(matrix, { imagesByExcelRow: anchorMap[sheetIdx] || {} }));
    });
    const hasAnchor = Object.keys(anchorMap).some((k) => Object.keys(anchorMap[k] || {}).length);
    if (!hasAnchor && imgs.length) {
      let k = 0;
      out.forEach((row) => {
        if (!row.image && k < imgs.length) row.image = imgs[k++].data;
      });
    }
    return out;
  }

  function isSpreadsheetFile(file) {
    const name = String(file?.name || "").toLowerCase();
    return /\.(xlsx|xls|xlsm)$/.test(name)
      || /spreadsheet|excel|sheet/.test(String(file?.type || "").toLowerCase());
  }

  function guessL3(title, category) {
    const blob = `${title} ${category}`;
    if (/钥匙|key/i.test(blob)) return "Keychains";
    if (/项链|吊坠|pendant|necklace/i.test(blob)) return "Pendant Necklaces";
    if (/婚礼|礼盒|favor/i.test(blob)) return "Favor Boxes";
    if (/门牌|牌|sign|墙/i.test(blob)) return "Wall Decor";
    if (/毛绒|玩具/i.test(blob)) return "Stuffed Animals";
    return "";
  }

  function assignProduct(productId, storeId) {
    const p = state.products.find((x) => x.id === productId);
    const s = state.stores.find((x) => x.store_id === storeId);
    if (!p || !s) return toast("请选择产品和店铺");
    if (p.assignment_status === "assigned" && p.assigned_store_id && p.assigned_store_id !== storeId) {
      return toast(`产品已正式归属 ${p.assigned_store_id}，禁止分配给另一家。请先转移。`);
    }
    if (p.assignment_status === "assigned" && p.assigned_store_id === storeId) {
      return toast("已归属该店铺");
    }
    p.assigned_store_id = storeId;
    p.assignment_status = "assigned";
    state.events.unshift({
      id: uid("evt"),
      at: new Date().toISOString(),
      product_id: productId,
      from: null,
      to: storeId,
      action: "分配",
    });
    audit("唯一分配", `${p.name_cn} → ${s.name_zh}`);
    save();
    toast("已分配");
  }

  function transferProduct(productId, storeId) {
    const p = state.products.find((x) => x.id === productId);
    const s = state.stores.find((x) => x.store_id === storeId);
    if (!p || !s) return toast("请选择产品和目标店铺");
    if (p.assignment_status !== "assigned") return toast("未分配产品请直接分配");
    if (p.assigned_store_id === storeId) return toast("已在该店铺");
    const from = p.assigned_store_id;
    p.assigned_store_id = storeId;
    state.events.unshift({
      id: uid("evt"),
      at: new Date().toISOString(),
      product_id: productId,
      from,
      to: storeId,
      action: "转移",
    });
    audit("转移归属", `${p.name_cn} ${from} → ${storeId}`);
    save();
    toast("已转移并写入账本");
  }

  function markAssetSeller(assetId) {
    const a = state.assets.find((x) => x.asset_id === assetId);
    if (!a) return;
    if (a.license_status !== "已授权" || !a.allow_reseller) {
      return toast("未授权素材不能标为可提供给合作卖家");
    }
    a.status = "可提供给合作卖家";
    audit("素材状态", `${a.filename} 可提供给合作卖家`);
    save();
    toast("已更新素材状态");
  }

  function route() {
    const hash = location.hash || "#/";
    ui.route = hash.split("?")[0];
    return ui.route;
  }

  function pageMeta(path) {
    const map = {
      "#/hub": ["工作台", "1688 研究 → 产品总库 → 核实核算 → 多店铺唯一分配 → 素材包 → 客户目录 → 招商 → 报价 → 合作订单（人工审批）。"],
      "#/hub/market/etsy-1688": ["1688 采购指令", "按官方卖家类目树选择细分类目，生成精准短指令。系统不登录、不爬取 1688。"],
      "#/hub/product-list": ["产品总库", "批量导入工作台：映射、预览、人工确认后入库。旧数据只追加不覆盖。"],
      "#/hub/market": ["Etsy 全类目研究", "浏览完整 Etsy 一级到末级类目分布，结论需人工确认。"],
      "#/hub/catalog-intake": ["目录入库", "粘贴或上传 CSV/TXT 目录。系统存档候选，并标出推荐、不推荐、待核实。"],
      "#/hub/products": ["产品核实", "正式产品库。核实后可批准进入合作目录。"],
      "#/hub/suppliers": ["供应商管理", "内部供应商名录。联系方式不进入卖家目录。"],
      "#/hub/inquiries": ["询盘管理", "生成询盘草稿，由你人工复制发送。第二阶段关联 Partner_ID。"],
      "#/hub/quotes": ["报价管理", "记录报价供核价与客户沟通。第二阶段关联 Partner_ID。"],
      "#/hub/costs": ["成本利润", "按进价、运费、费用和售价估算毛利。"],
      "#/hub/partner-catalog": ["产品目录管理", "按类目筛选已批准产品，并可打印分享稿。（侧栏已隐藏，路由保留）"],
      "#/hub/partner-catalog/pro": ["Catalog Pro 画册", "粘贴或导入 1688 表格，核算报价、归类并导出合作画册。点「供应商目录」按供应链浏览产品。"],
      "#/hub/albums": ["产品图册", "已上架产品的图册卡片。（侧栏已隐藏，路由保留）"],
      "#/seller": ["卖家预览", "合作卖家看到的目录预览。不含内部采购链接；不另建产品库。"],
      "#/hub/ads/facebook": ["Facebook 广告素材", "用已上架产品生成吸引 Etsy 卖家的素材草稿。不自动发布。"],
      "#/hub/ads/etsy": ["Etsy 合作广告", "面向合作卖家的广告文案草稿，需人工发布。"],
      "#/hub/leads": ["招商线索", "登记来自广告的合作意向。第二阶段统一关联客户档案。"],
      "#/hub/leads/survey": ["合作问卷", "登记国家、邮箱、WhatsApp，并转入客户档案。"],
      "#/hub/customers": ["客户档案", "WhatsApp 与邮箱客户统一列表；按联系方式类型区分。旧分路由仍可访问。"],
      "#/hub/customers/needs": ["客户需求", "第一阶段导航占位。第二阶段承接需求单并关联客户档案。"],
      "#/hub/customers/whatsapp": ["WhatsApp 客户", "旧入口保留。请优先使用客户档案。"],
      "#/hub/customers/email": ["邮箱客户", "旧入口保留。请优先使用客户档案。"],
      "#/hub/pushes": ["目录推送", "记录已同意接收目录的推送。系统不自动发送。"],
      "#/hub/follow-ups": ["客户跟进", "客户跟进事项。第二阶段关联 Partner_ID。"],
      "#/hub/portfolio": ["多店铺总览", "正式产品库唯一来源；一个产品只能归属一家店铺。"],
      "#/hub/portfolio/classify": ["产品分类池", "原始导入字段与分类结果分开。当前仅人工编辑。"],
      "#/hub/portfolio/markets": ["细分市场分析", "人工维护候选市场。店铺数量不预写死。"],
      "#/hub/portfolio/stores": ["店铺规划", "独立店铺编号。Logo 与 Banner 仅人工登记。"],
      "#/hub/portfolio/assign": ["产品唯一分配", "一个 Product_ID 只能有一个正式归属店铺。二次分配会被拒绝。"],
      "#/hub/portfolio/media": ["图片素材中心", "素材元数据关联 Product_ID。未授权不得提供给卖家。"],
      "#/hub/portfolio/brand": ["品牌视觉工作室", "每店独立品牌资料。生成服务未连接。"],
      "#/hub/orders": ["订单管理", "第一阶段导航占位。合作订单须人工批准，不自动采购。"],
      "#/hub/orders/purchase": ["采购审批", "第一阶段导航占位。采购须人工审批。"],
      "#/hub/orders/production": ["生产进度", "第一阶段导航占位。"],
      "#/hub/orders/logistics": ["国际物流", "第一阶段导航占位。"],
      "#/hub/orders/after-sales": ["售后记录", "第一阶段导航占位。"],
      "#/hub/settings/data": ["数据备份", "导出或导入本机浏览器中的 JSON 备份。导航改造不会自动清空数据。"],
      "#/hub/settings/access": ["本机设置", "业务数据保存在这台浏览器；当前静态版没有服务器账号。"],
      "#/hub/settings/evidence": ["证据审核", "登记证据说明并标记审核结果。"],
      "#/hub/settings/audit": ["操作日志", "本机操作记录，时间按上海时区显示。"],
      "#/hub/competitors": ["市场与竞品分析", "人工记录竞品与市场观察。"],
      "#/hub/opportunities": ["产品机会池", "人工记录选品机会。"],
      "#/hub/craft": ["工艺研究", "工艺说明，供选品和询盘参考。"],
    };
    return map[path] || ["页面", ""];
  }

  function navHtml() {
    return NAV.map((group) => {
      if (group.href) {
        const active = ui.route === group.href ? "is-active" : "";
        return `<a class="${active}" href="${group.href}">${esc(group.label)}</a>`;
      }
      const items = group.items
        .map(([href, label]) => {
          const path = String(href).split("?")[0];
          const wantSuppliers = /[?&]view=suppliers\b/i.test(href);
          const hasSuppliers = /[?&]view=suppliers\b/i.test(location.hash || "");
          // Catalog Pro 画册 vs 供应商目录 share the same route path.
          const on = path === "#/hub/partner-catalog/pro"
            ? (ui.route === path && wantSuppliers === hasSuppliers)
            : (ui.route === path || ui.route === href);
          return `<a class="${on ? "is-active" : ""}" href="${href}">${esc(label)}</a>`;
        })
        .join("");
      return `<p class="nav-label">${esc(group.label)}</p>${items}`;
    }).join("");
  }

  function persistSidebarCollapsed() {
    try {
      localStorage.setItem("csh-hub-sidebar-collapsed", ui.sidebarCollapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }

  function loadSidebarCollapsed() {
    try {
      ui.sidebarCollapsed = localStorage.getItem("csh-hub-sidebar-collapsed") === "1";
    } catch {
      ui.sidebarCollapsed = false;
    }
  }

  function shell(title, lede, body) {
    const collapsed = !!ui.sidebarCollapsed;
    return `
      <div class="app ${collapsed ? "sidebar-collapsed" : ""}">
        <aside class="sidebar ${ui.menuOpen ? "is-open" : ""} ${collapsed ? "is-collapsed" : ""}" aria-label="主导航">
          <div class="sidebar-top-row">
            <p class="brand-kicker">JURESO</p>
            <button type="button" class="btn ghost sidebar-collapse-btn no-print" data-act="sidebar-collapse"
              title="${collapsed ? "展开导航" : "收起导航"}" aria-expanded="${collapsed ? "false" : "true"}">
              ${collapsed ? "»" : "« 收起"}
            </button>
          </div>
          <h1 class="brand">JURESO</h1>
          <p class="brand-note">选品 · 产品总库 · Catalog Pro<br />本机存储 · 不自动外发</p>
          <nav class="nav" aria-label="JURESO 导航">${navHtml()}</nav>
          <div class="sidebar-foot">
            <button type="button" class="btn ghost" data-act="seed">载入示例数据</button>
            <button type="button" class="btn ghost" data-act="clear">清除本机数据</button>
            <a class="btn ghost" href="#/hub/settings/data">数据备份</a>
            <a class="btn ghost" href="#/">返回首页</a>
            <p class="tiny">localStorage · 示例数据可随时清除</p>
          </div>
        </aside>
        <main class="main">
          <header class="top">
            <div>
              <button type="button" class="btn ghost menu-btn no-print" data-act="menu">菜单</button>
              <button type="button" class="btn ghost sidebar-expand-btn no-print" data-act="sidebar-collapse"
                ${collapsed ? "" : "hidden"} title="展开左侧导航">☰ 展开导航</button>
              <p class="eyebrow">选品中心 → 产品总库 → Catalog Pro 画册</p>
              <h2>${esc(title)}</h2>
              <p class="lede">${esc(lede)}</p>
            </div>
            <p class="pill" id="toast" ${ui.toast ? "" : "hidden"}>${esc(ui.toast)}</p>
          </header>
          <div class="view">${body}</div>
        </main>
      </div>`;
  }

  function landing() {
    return `
      <div class="landing">
        <header class="landing-bar">
          <div class="landing-brand"><span class="mark">JR</span> JURESO</div>
          <a class="btn" href="#/hub/market/etsy-1688">进入选品中心</a>
        </header>
        <section class="landing-hero">
          <p class="kicker">选品中心 → 产品总库 → Catalog Pro</p>
          <h1>JURESO</h1>
          <p class="lede">JURESO 经营工作台：1688 选品指令、产品总库导入与 Catalog Pro 画册。数据存本机浏览器，不连接 Etsy，不自动外发。</p>
          <div class="hero-actions">
            <a class="btn" href="#/hub/market/etsy-1688">选品中心</a>
            <a class="btn ghost" href="#/hub/product-list">产品总库</a>
            <a class="btn ghost" href="#/hub/partner-catalog/pro">Catalog Pro 画册</a>
          </div>
          <div class="journey-mini journey-mini-3">
            <article><span class="badge accent">1</span><strong>选品中心</strong><p>Etsy 类目与 1688 采购指令</p></article>
            <article><span class="badge accent">2</span><strong>产品总库</strong><p>表格导入与产品主数据</p></article>
            <article><span class="badge accent">3</span><strong>Catalog Pro</strong><p>合作画册生成与导出</p></article>
          </div>
        </section>
      </div>`;
  }

  function statsHtml() {
    return `<section class="stats">
      <article class="stat"><span>产品总库</span><strong>${state.supply.length}</strong><em>本机主数据</em></article>
      <article class="stat"><span>正式产品</span><strong>${state.products.length}</strong><em>核实库（隐藏入口仍可用）</em></article>
      <article class="stat"><span>导入批次</span><strong>${(state.importBatches || []).length}</strong><em>仅本机</em></article>
      <article class="stat"><span>操作日志</span><strong>${state.audit.length}</strong><em>最近记录</em></article>
    </section>`;
  }

  function viewHub() {
    const steps = [
      ["#/hub/market", "1", "选品中心 · 类目研究", "浏览完整 Etsy 卖家类目树"],
      ["#/hub/market/etsy-1688", "2", "选品中心 · 1688 指令", "生成短采购指令，站外人工选品"],
      ["#/hub/product-list", "3", "产品总库", "批量导入、字段映射、类目细分"],
      ["#/hub/partner-catalog/pro", "4", "Catalog Pro 画册", "导入表格、核算与导出画册"],
    ];
    const cards = steps
      .map(
        ([href, n, title, blurb]) =>
          `<a class="card" href="${href}"><span class="badge accent">${n}</span><strong>${esc(title)}</strong><p class="meta">${esc(blurb)}</p></a>`,
      )
      .join("");
    const auditRows = state.audit
      .slice(0, 8)
      .map((row) => `<li><span class="badge accent">${esc(row.action)}</span> ${esc(row.detail)} <span class="meta">${esc(when(row.at))}</span></li>`)
      .join("");
    return `${statsHtml()}
      <section class="panel"><h3>常用入口</h3><div class="cards cards-4">${cards}</div></section>
      <div class="grid-2">
        <section class="panel"><h3>使用说明</h3>
          <ol>
            <li>在选品中心选择类目，复制 1688 短指令并站外人工采集。</li>
            <li>到产品总库批量导入表格，确认后写入本机产品主数据。</li>
            <li>用 Catalog Pro 生成合作画册并导出。</li>
          </ol>
          <p class="muted">其他旧模块已从侧栏移除，路由仍保留，不删数据。</p>
        </section>
        <section class="panel"><h3>最近操作</h3>
          ${auditRows ? `<ul class="list">${auditRows}</ul>` : `<p class="empty">还没有操作。可先载入示例数据。</p>`}
        </section>
      </div>`;
  }

  function ensureEtsyLoaded() {
    if (!window.EtsyCatalog || window.EtsyCatalog.state.ready) return Promise.resolve();
    return window.EtsyCatalog.load().then(() => {
      if (
        ui.route === "#/hub/market/etsy-1688" ||
        ui.route === "#/hub/market"
      ) {
        render();
      }
    });
  }

  function etsyTreeHtml(nodes, depth) {
    return `<ul class="etsy-tree">${nodes
      .map((node) => {
        const kids = window.EtsyCatalog.childrenOf(node.id);
        const open = !!ui.etsyExpanded[node.id];
        const selected = ui.etsySelectedId === node.id;
        const suit = window.EtsyCatalog.suitability(node);
        const zh = window.EtsyCatalog.labelZh(node);
        return `<li>
          <div class="etsy-row ${selected ? "is-selected" : ""}" style="padding-left:${0.2 + depth * 0.85}rem">
            ${
              kids.length
                ? `<button type="button" class="etsy-toggle" data-act="etsy-toggle" data-id="${node.id}">${open ? "▾" : "▸"}</button>`
                : `<span class="etsy-toggle spacer"></span>`
            }
            <button type="button" class="etsy-label" data-act="etsy-select" data-id="${node.id}">
              <span class="etsy-en">${esc(node.name_en)}</span>
              <span class="etsy-zh">${esc(zh)}</span>
            </button>
            <span class="badge ${suit.warn ? "warn" : "ok"}">${esc(suit.text)}</span>
            ${node.is_leaf ? `<span class="badge">L${node.level}</span>` : `<span class="meta">L${node.level} · ${kids.length}</span>`}
          </div>
          ${kids.length && open ? etsyTreeHtml(kids, depth + 1) : ""}
        </li>`;
      })
      .join("")}</ul>`;
  }

  function viewEtsy1688() {
    const cat = window.EtsyCatalog;
    if (!cat) {
      return `<section class="panel"><p class="empty">类目模块未加载。</p></section>`;
    }
    if (!cat.state.ready) {
      ensureEtsyLoaded();
      return `<section class="panel"><p class="empty">${cat.state.error || "正在加载完整 Etsy 卖家类目树…"}</p></section>`;
    }
    const meta = cat.state.meta || {};
    const selected = ui.etsySelectedId != null ? cat.get(ui.etsySelectedId) : null;
    const brief = selected ? cat.briefFor(selected) : null;
    const q = ui.etsyQ.trim();
    const hits = q ? cat.search(q, 60, ui.etsyLeavesOnly) : [];
    const roots = cat.topLevels();
    const hitRows = hits
      .map(
        (n) => `<button type="button" class="etsy-hit" data-act="etsy-select" data-id="${n.id}">
          <strong>${esc(n.name_en)}</strong>
          <span class="meta">${esc((n.path_en || []).join(" › "))} · L${n.level}${n.is_leaf ? " · 末级" : ""}</span>
        </button>`,
      )
      .join("");
    return `<section class="panel">
      <div class="row" style="justify-content:space-between">
        <div>
          <h3 style="margin:0">官方卖家类目树</h3>
          <p class="meta">共 ${esc(meta.node_count || cat.state.nodes.length)} 个节点 · 一级 ${esc(meta.top_level_count || roots.length)} · 最深 L${esc(meta.max_level || 6)} · 末级约 ${esc(meta.leaf_count || "")}</p>
        </div>
        <label class="field" style="min-width:11rem"><span>只看末级搜索</span>
          <input type="checkbox" id="etsy-leaves" ${ui.etsyLeavesOnly ? "checked" : ""} />
        </label>
      </div>
      <label class="field" style="margin-top:.7rem">搜索英文/中文/路径
        <input id="etsy-q" value="${esc(ui.etsyQ)}" placeholder="例如 Wall Decor / 钥匙扣 / Jewelry" />
      </label>
      ${q ? `<div class="etsy-hits">${hitRows || `<p class="empty">没有匹配类目</p>`}</div>` : ""}
    </section>
    <div class="grid-2">
      <section class="panel etsy-tree-panel">
        <h3>逐级展开</h3>
        ${etsyTreeHtml(roots, 0)}
      </section>
      <section class="panel">
        <h3>1688 采购短指令</h3>
        ${
          selected
            ? `<p><strong>${esc(selected.name_en)}</strong> <span class="meta">${esc(window.EtsyCatalog.labelZh(selected))}</span></p>
               <p class="meta">${esc((selected.path_en || []).join(" › "))}</p>
               <p class="meta">中文路径：${esc(brief?.path_zh || "")}</p>
               <p><span class="badge ${brief?.blocked ? "warn" : "ok"}">${esc(brief?.suitability?.text || (brief?.blocked ? "受限" : "可采购"))}</span>
               <span class="meta">L${selected.level}${selected.is_leaf ? " · 末级" : " · 非末级，建议继续下钻"}</span></p>
               <textarea id="etsy-brief" readonly>${esc(brief?.text || "")}</textarea>
               <div class="row" style="margin-top:.6rem">
                 <button type="button" class="btn" data-act="copy-brief" ${brief?.blocked ? "disabled" : ""}>复制指令</button>
                 ${selected.parent_id != null ? `<button type="button" class="btn ghost" data-act="etsy-select" data-id="${selected.parent_id}">上一级</button>` : ""}
                 <button type="button" class="btn ghost" data-act="etsy-clear">清除选择</button>
               </div>
               <p class="muted" style="margin-top:.7rem">短指令不超过 ${cat.BRIEF_MAX} 字。复制后到 1688 人工搜索；系统不登录、不爬取。</p>`
            : `<p class="empty">在左侧展开并点选类目。末级类目生成的指令更准。</p>`
        }
      </section>
    </div>`;
  }

  function resetImportWizard() {
    ui.importStep = 1;
    ui.importSourceLabel = "";
    ui.importHeaders = [];
    ui.importRows = [];
    ui.importMapping = {};
    ui.importUnmatched = [];
    ui.importImagesByRow = {};
    ui.importDrafts = [];
    ui.importBusy = false;
    ui.listPaste = "";
    pendingImportFiles = [];
    ui.importQueueTick = 0;
  }

  function fileKey(file) {
    return `${file.name}::${file.size}::${file.lastModified}`;
  }

  function enqueueImportFiles(fileList) {
    const incoming = Array.from(fileList || []).filter(Boolean);
    if (!incoming.length) return 0;
    const seen = new Set(pendingImportFiles.map(fileKey));
    let added = 0;
    incoming.forEach((f) => {
      const k = fileKey(f);
      if (seen.has(k)) return;
      seen.add(k);
      pendingImportFiles.push(f);
      added += 1;
    });
    ui.importQueueTick += 1;
    return added;
  }

  function renderImportQueue() {
    if (!pendingImportFiles.length) {
      return `<p class="muted wrap-text">尚未选择文件。可多次点「添加文件」，或在对话框里按住 <kbd>Ctrl</kbd>（Mac：<kbd>⌘</kbd>）/ <kbd>Shift</kbd> 一次多选。</p>`;
    }
    const items = pendingImportFiles
      .map((f, i) => {
        const kb = f.size ? `${Math.max(1, Math.round(f.size / 1024))} KB` : "";
        return `<li class="import-queue-item">
          <span class="wrap-text">${esc(f.name)}</span>
          <span class="muted">${esc(kb)}</span>
          <button type="button" class="btn ghost small" data-act="import-queue-remove" data-idx="${i}">移除</button>
        </li>`;
      })
      .join("");
    return `<div class="import-queue">
      <div class="import-queue-head"><strong>已选 ${pendingImportFiles.length} 个文件</strong>
        <button type="button" class="btn ghost small" data-act="import-queue-clear">清空列表</button>
      </div>
      <ul class="import-queue-list">${items}</ul>
    </div>`;
  }

  function importStepNav() {
    const labels = ["上传/粘贴", "识别字段", "字段映射", "预览检查", "确认入库"];
    return `<ol class="import-steps">${labels
      .map((label, i) => {
        const n = i + 1;
        const cls = n === ui.importStep ? "is-active" : n < ui.importStep ? "is-done" : "";
        return `<li class="${cls}"><span>${n}</span>${esc(label)}</li>`;
      })
      .join("")}</ol>`;
  }

  function viewImportWizard() {
    if (!ui.importOpen) {
      return `<section class="panel import-launcher">
        <div class="import-launcher-row">
          <div>
            <h3>批量导入产品</h3>
            <p class="muted wrap-text">支持 XLSX / XLS / CSV / TXT、粘贴 Excel、拖拽上传；可一次选择多个文档合并导入。导入先进入批次预览，人工确认后才写入产品总库；旧产品不会被覆盖。</p>
          </div>
          <button type="button" class="btn" data-act="import-open">打开导入工作台</button>
        </div>
      </section>`;
    }

    const PI = window.ProductImport;
    let body = "";
    let actions = "";
    if (ui.importStep === 1) {
      actions = `<div class="row import-actions">
          <label class="btn">添加文件<input id="list-file" type="file" multiple accept=".xlsx,.xls,.xlsm,.csv,.txt,.tsv" hidden /></label>
          <button type="button" class="btn" data-act="import-queue-start" ${ui.importBusy || !pendingImportFiles.length ? "disabled" : ""}>开始合并导入（${pendingImportFiles.length}）</button>
          <button type="button" class="btn" data-act="import-parse-paste" ${ui.importBusy ? "disabled" : ""}>解析粘贴内容</button>
          <button type="button" class="btn ghost" data-act="import-close">收起</button>
        </div>`;
      body = `<div class="import-drop" id="import-drop" tabindex="0">
          <p><strong>拖拽多个表格到此处</strong>，或点上方「添加文件」</p>
          <p class="muted wrap-text">支持 .xlsx .xls .csv .txt。可<strong>多次添加</strong>，或在系统对话框按住 <kbd>Ctrl</kbd>/<kbd>⌘</kbd>/<kbd>Shift</kbd> 一次多选；选完后点「开始合并导入」。</p>
          ${renderImportQueue()}
        </div>
        <label class="field">粘贴 Excel / CSV 文本
          <textarea id="list-paste" class="import-paste" placeholder="名称&#9;价格&#9;类目&#9;店铺&#9;工艺&#9;图片">${esc(ui.listPaste)}</textarea>
        </label>`;
    } else if (ui.importStep === 2) {
      const used = new Set(Object.values(ui.importMapping).filter((v) => v && v !== "_skip"));
      const rows = ui.importHeaders
        .map((h, i) => {
          const mapped = ui.importMapping[`c${i}`] || "_skip";
          const ok = mapped !== "_skip";
          return `<tr>
            <td class="wrap-text">${esc(h || `列${i + 1}`)}</td>
            <td>${ok ? `<span class="badge ok">已识别</span>` : `<span class="badge warn">未识别</span>`}</td>
            <td class="wrap-text">${ok ? esc((PI.TARGET_FIELDS.find((f) => f.key === mapped) || {}).label || mapped) : "保留在原始数据"}</td>
          </tr>`;
        })
        .join("");
      actions = `<div class="row import-actions">
          <button type="button" class="btn ghost" data-act="import-step" data-step="1">上一步</button>
          <button type="button" class="btn" data-act="import-step" data-step="3">确认并映射</button>
        </div>`;
      body = `<p class="muted wrap-text">来源：${esc(ui.importSourceLabel)} · 共 ${ui.importRows.length} 行 · 已识别字段 ${used.size} 个</p>
        <div class="table-wrap"><table class="import-map-table"><thead><tr><th>原始列名</th><th>识别</th><th>系统字段</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    } else if (ui.importStep === 3) {
      const options = PI.TARGET_FIELDS.map((f) => `<option value="${esc(f.key)}">${esc(f.label)}</option>`).join("");
      const rows = ui.importHeaders
        .map((h, i) => {
          const key = `c${i}`;
          const mapped = ui.importMapping[key] || "_skip";
          return `<tr>
            <td class="wrap-text">${esc(h || `列${i + 1}`)}</td>
            <td>
              <select class="import-map-select" data-col="${key}">
                ${PI.TARGET_FIELDS.map((f) => `<option value="${esc(f.key)}" ${mapped === f.key ? "selected" : ""}>${esc(f.label)}</option>`).join("")}
              </select>
            </td>
            <td>${mapped !== "_skip" ? `<span class="badge ok">已映射</span>` : `<span class="badge">跳过/保留原始</span>`}</td>
          </tr>`;
        })
        .join("");
      actions = `<div class="row import-actions">
          <button type="button" class="btn ghost" data-act="import-step" data-step="2">上一步</button>
          <button type="button" class="btn" data-act="import-build-preview">生成预览</button>
        </div>`;
      body = `<p class="muted wrap-text">可人工修改映射。跳过的列不会丢弃，会写入每条产品的原始数据。</p>
        <div class="table-wrap"><table class="import-map-table"><thead><tr><th>原始 Excel 列名</th><th>系统目标字段</th><th>状态</th></tr></thead><tbody>${rows}</tbody></table></div>
        <template id="import-field-options">${options}</template>`;
    } else if (ui.importStep === 4) {
      const sum = PI.summarizeDrafts(ui.importDrafts);
      const previewCap = 80;
      const previewSlice = ui.importDrafts.slice(0, previewCap);
      const previewRows = previewSlice
        .map((d) => {
          const link = d.product_url
            ? `<a href="${esc(d.product_url)}" target="_blank" rel="noopener noreferrer">打开链接</a>`
            : `<span class="muted">无</span>`;
          const img = d.image
            ? supplyThumbHtml(d.image)
            : `<span class="badge warn">图片待核实</span>`;
          return `<tr>
            <td class="supply-thumb-cell">${img}</td>
            <td class="wrap-text">${esc(d.product_name || "（空）")}<div class="meta">${esc(d.sku || "")}</div></td>
            <td>${d.price == null ? "—" : esc(d.price)}${d.list_price != null ? `<div class="meta">标价 ${esc(d.list_price)}</div>` : ""}</td>
            <td class="wrap-text">${esc([d.l1, d.l2, d.l3].filter(Boolean).join(" / ") || "—")}<div class="meta">${esc(d.category || "")}</div></td>
            <td class="wrap-text">${esc(d.supplier_name || "—")}</td>
            <td>${link}</td>
            <td class="wrap-text">${esc(d.craft || "—")}</td>
            <td class="wrap-text">${esc(d.material || "—")}</td>
            <td><span class="badge ${d.check_status === "可导入" ? "ok" : d.check_status === "不可导入" ? "warn" : ""}">${esc(d.check_status)}</span>
              <div class="meta wrap-text">${d.checks.map((c) => esc(c.message)).join("；")}</div></td>
            <td><input type="checkbox" class="import-select" data-draft="${esc(d.draft_id)}" ${d.selected ? "checked" : ""} ${d.check_status === "不可导入" ? "disabled" : ""} /></td>
          </tr>`;
        })
        .join("");
      const cards = previewSlice
        .map((d) => {
          const link = d.product_url
            ? `<a href="${esc(d.product_url)}" target="_blank" rel="noopener noreferrer">打开链接</a>`
            : "无链接";
          return `<article class="supply-card import-preview-card">
          <div class="supply-card-media">${d.image ? supplyThumbHtml(d.image) : `<span class="supply-thumb supply-thumb--empty"></span>`}</div>
          <div class="supply-card-body">
            <strong class="wrap-text">${esc(d.product_name || "（空）")}</strong>
            <p class="meta wrap-text">${esc(d.category || "未分类")} · ¥${d.price == null ? "—" : esc(d.price)} · ${esc(d.supplier_name || "无供应商")}</p>
            <p class="meta wrap-text">${esc(d.craft || "—")} · ${esc(d.material || "—")} · ${link}</p>
            <p class="meta wrap-text">${esc(d.check_status)} · ${d.checks.map((c) => esc(c.message)).slice(0, 2).join("；")}</p>
            <label class="import-select-label"><input type="checkbox" class="import-select" data-draft="${esc(d.draft_id)}" ${d.selected ? "checked" : ""} ${d.check_status === "不可导入" ? "disabled" : ""} /> 导入选择</label>
          </div>
        </article>`;
        })
        .join("");
      const narrow = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 980px)").matches;
      const morePreview = ui.importDrafts.length > previewCap
        ? `<p class="muted wrap-text">列表仅展示前 ${previewCap} 条便于核对；全部 ${sum.selected} 条已选中的产品仍会在下一步写入。</p>`
        : "";
      actions = `<div class="row import-actions">
          <button type="button" class="btn ghost" data-act="import-step" data-step="3">上一步</button>
          <button type="button" class="btn ghost" data-act="import-select-all">全选可导入</button>
          <button type="button" class="btn" data-act="import-step" data-step="5" ${sum.selected ? "" : "disabled"}>下一步：确认入库</button>
        </div>`;
      body = `<p class="muted wrap-text">预览 ${sum.total} 条 · 已选 ${sum.selected} · 错误 ${sum.errors} · 警告 ${sum.warns} · 有图 ${sum.withImage}。确认前不会写入产品总库。</p>
        ${morePreview}
        ${narrow
          ? `<div class="supply-cards import-preview-mobile">${cards || `<p class="empty">无预览行</p>`}</div>`
          : `<div class="table-wrap import-preview-desktop"><table><thead><tr><th>图</th><th>名称</th><th>价格</th><th>类目</th><th>供应商</th><th>1688</th><th>工艺</th><th>材质</th><th>检查</th><th>选择</th></tr></thead><tbody>${previewRows || `<tr><td colspan="10" class="empty">无预览行</td></tr>`}</tbody></table></div>`}`;
    } else {
      const selected = ui.importDrafts.filter((d) => d.selected);
      const largeHint = selected.length > 800
        ? `<p class="muted wrap-text">本次 ${selected.length} 条属于大批量：产品写入 IndexedDB 本机库（突破 localStorage 约 5MB 限制），并自动精简超大字段；跳过自动同步 Catalog Pro（入库后可手动同步）。写入过程中请勿关闭页面。</p>`
        : selected.length > 400
          ? `<p class="muted wrap-text">数量较多时写入可能需要几十秒，请耐心等待进度提示。</p>`
          : "";
      actions = `<div class="row import-actions">
          <button type="button" class="btn ghost" data-act="import-step" data-step="4" ${ui.importBusy ? "disabled" : ""}>返回预览</button>
          <button type="button" class="btn" data-act="import-commit" ${selected.length && !ui.importBusy ? "" : "disabled"}>${ui.importBusy ? "正在写入…" : "确认写入产品总库"}</button>
          <button type="button" class="btn ghost" data-act="import-close" ${ui.importBusy ? "disabled" : ""}>取消</button>
        </div>`;
      body = `<div class="callout"><strong>人工确认入库</strong>
        将追加 <strong>${selected.length}</strong> 条到产品总库。重复商品链接会跳过且不新建 Product_ID。不会覆盖旧产品，不会重置本机数据。</div>
        ${largeHint}
        <ul class="list">
          <li>来源：${esc(ui.importSourceLabel)}</li>
          <li>选中：${selected.length} / ${ui.importDrafts.length}</li>
          <li>跳过重复/错误：${ui.importDrafts.length - selected.length}</li>
        </ul>`;
    }

    return `<section class="panel import-workbench">
      <div class="import-workbench-head">
        <h3>批量导入工作台</h3>
        <button type="button" class="btn ghost small" data-act="import-close">收起</button>
      </div>
      ${importStepNav()}
      <div class="import-actions-bar" role="toolbar" aria-label="导入步骤操作">${actions}</div>
      <div class="import-step-body">${body}</div>
    </section>`;
  }

  function filterSupplyList() {
    const q = ui.productQ.trim().toLowerCase();
    const min = ui.productPriceMin === "" ? null : Number(ui.productPriceMin);
    const max = ui.productPriceMax === "" ? null : Number(ui.productPriceMax);
    return state.supply.filter((p) => {
      if (ui.productL3 !== "all" && (p.l3 || "未归类") !== ui.productL3) return false;
      if (ui.productCraft !== "all" && (p.craft || "未标注") !== ui.productCraft) return false;
      if (ui.productSupplier !== "all" && (p.shop || "未填店铺") !== ui.productSupplier) return false;
      if (ui.productVerify !== "all" && (p.verify_status || "待核实") !== ui.productVerify) return false;
      if (ui.productImage !== "all" && (p.image_status || (p.image ? "有图" : "待补充")) !== ui.productImage) return false;
      if (ui.productDropship !== "all" && (p.dropship || "待确认") !== ui.productDropship) return false;
      if (ui.productCustom !== "all" && (p.customization || "待确认") !== ui.productCustom) return false;
      if (min != null && Number.isFinite(min) && !(Number(p.price) >= min)) return false;
      if (max != null && Number.isFinite(max) && !(Number(p.price) <= max)) return false;
      if (!q) return true;
      return `${p.title} ${p.tags || ""} ${p.source_category || ""} ${p.offer_id || ""} ${p.shop || ""} ${p.product_id || ""} ${p.link1688 || ""}`
        .toLowerCase()
        .includes(q);
    });
  }

  function viewProductList() {
    ensureSupplyProductIds(state.supply);
    const crafts = [...new Set(state.supply.map((p) => p.craft || "未标注"))];
    const l3s = [...new Set(state.supply.map((p) => p.l3).filter(Boolean))];
    const shops = [...new Set(state.supply.map((p) => p.shop || "未填店铺"))];
    const filtered = filterSupplyList();
    const pageSize = Math.max(20, Number(ui.supplyPageSize) || 80);
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1);
    if (ui.supplyPage > totalPages) ui.supplyPage = totalPages;
    if (ui.supplyPage < 1) ui.supplyPage = 1;
    const pageStart = (ui.supplyPage - 1) * pageSize;
    const pageItems = filtered.slice(pageStart, pageStart + pageSize);
    const groups = {};
    for (const p of state.supply) {
      const key = p.l3 || "未归类";
      groups[key] = (groups[key] || 0) + 1;
    }
    // Cap badge strip so huge catalogs don't explode the DOM.
    const summary = Object.entries(groups)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .map(([k, n]) => `<span class="badge ${n >= 2 ? "ok" : ""}">${esc(k)} · ${n}</span>`)
      .join(" ");
    const moreGroups = Object.keys(groups).length > 40
      ? `<span class="muted">…共 ${Object.keys(groups).length} 个类目</span>`
      : "";
    const catPath = (p) =>
      [p.l1, p.l2, p.l3].filter(Boolean).join(" / ") || p.source_category || "未归类";
    const rows = pageItems
      .map(
        (p) => `<tr>
          <td class="supply-thumb-cell">${supplyThumbHtml(p.image)}</td>
          <td class="wrap-text">${esc(p.title)}<div class="meta wrap-text">${esc(p.product_id || p.id)} · ${esc(p.offer_id || p.baby_id || "")}${p.tags ? ` · ${esc(p.tags)}` : ""}</div></td>
          <td class="wrap-text">${esc(catPath(p))}<div class="meta wrap-text">${esc(p.source_category || "")}</div></td>
          <td>${esc(p.price)}${p.dropship_price ? `<div class="meta">代发 ${esc(p.dropship_price)}</div>` : ""}</td>
          <td class="wrap-text">${esc(p.shop || "—")}</td>
          <td class="wrap-text">${esc(p.craft || "—")}</td>
          <td><span class="badge">${esc(p.verify_status || "待核实")}</span></td>
        </tr>`,
      )
      .join("");
    const cards = pageItems
      .map(
        (p) => `<article class="supply-card">
          <div class="supply-card-media">${supplyThumbHtml(p.image)}</div>
          <div class="supply-card-body">
            <strong class="wrap-text">${esc(p.title)}</strong>
            <p class="meta wrap-text">${esc(catPath(p))} · ¥${esc(p.price)} · ${esc(p.shop || "—")}</p>
            <p class="meta wrap-text">${esc(p.source_category || "")}${p.tags ? ` · ${esc(p.tags)}` : ""}</p>
            <p class="meta wrap-text">${esc(p.craft || "未标注工艺")} · ${esc(p.verify_status || "待核实")} · ${esc(p.image_status || (p.image ? "有图" : "待补充"))}</p>
            <p class="meta wrap-text">${esc(p.product_id || p.id)}</p>
          </div>
        </article>`,
      )
      .join("");
    const templates = Object.entries(groups)
      .filter(([, n]) => n >= 2)
      .slice(0, 30)
      .map(([k, n]) => `<li><strong>${esc(k)}</strong> 开店模板 · ${n} 个产品，可作店铺分区草稿</li>`)
      .join("");
    const opt = (list, cur, allLabel = "全部") =>
      `<option value="all">${allLabel}</option>${list.map((x) => `<option value="${esc(x)}" ${cur === x ? "selected" : ""}>${esc(x)}</option>`).join("")}`;
    const pageEnd = Math.min(filtered.length, pageStart + pageItems.length);
    const pager = filtered.length
      ? `<div class="row import-actions supply-pager">
          <button type="button" class="btn ghost small" data-act="supply-page" data-page="${ui.supplyPage - 1}" ${ui.supplyPage <= 1 ? "disabled" : ""}>上一页</button>
          <span class="muted">第 ${ui.supplyPage}/${totalPages} 页 · 显示 ${pageStart + 1}-${pageEnd} / ${filtered.length}</span>
          <button type="button" class="btn ghost small" data-act="supply-page" data-page="${ui.supplyPage + 1}" ${ui.supplyPage >= totalPages ? "disabled" : ""}>下一页</button>
        </div>`
      : "";

    return `${viewImportWizard()}
    <section class="panel">
      <div class="import-workbench-head">
        <h3>产品总库 · ${filtered.length}/${state.supply.length}</h3>
        <div class="row import-actions" style="margin:0">
          <button type="button" class="btn" data-act="sync-catalog-pro">同步到 Catalog Pro</button>
          <button type="button" class="btn ghost small mobile-only" data-act="toggle-filters">${ui.filtersOpen ? "收起筛选" : "展开筛选"}</button>
        </div>
      </div>
      <p class="muted wrap-text">产品总库存 IndexedDB（可容纳数千至上万条）；小批量入库会自动写入 Catalog Pro，大批量请点「同步到 Catalog Pro」手动补进画册（按 Product_ID / 1688 链接去重）。列表分页显示，避免卡死页面。</p>
      <div class="supply-filters ${ui.filtersOpen ? "is-open" : ""}" id="supply-filters">
        <label class="field">搜索<input id="product-q" value="${esc(ui.productQ)}" /></label>
        <label class="field">三级类目<select id="product-l3">${opt([...l3s, "未归类"].filter((v, i, a) => a.indexOf(v) === i), ui.productL3)}</select></label>
        <label class="field">工艺<select id="product-craft">${opt(crafts, ui.productCraft)}</select></label>
        <label class="field">供应商<select id="product-supplier">${opt(shops, ui.productSupplier)}</select></label>
        <label class="field">核实状态<select id="product-verify">${opt(["待核实", "待补充", "已核实", "待确认"], ui.productVerify)}</select></label>
        <label class="field">图片状态<select id="product-image">${opt(["有图", "待补充", "待核实"], ui.productImage)}</select></label>
        <label class="field">一件代发<select id="product-dropship">${opt(["是", "否", "待确认"], ui.productDropship)}</select></label>
        <label class="field">定制<select id="product-custom">${opt(["是", "否", "待确认"], ui.productCustom)}</select></label>
        <label class="field">最低价<input id="product-price-min" type="number" inputmode="decimal" value="${esc(ui.productPriceMin)}" /></label>
        <label class="field">最高价<input id="product-price-max" type="number" inputmode="decimal" value="${esc(ui.productPriceMax)}" /></label>
      </div>
      <p class="wrap-text" style="margin:.7rem 0">${summary || "<span class='muted'>暂无产品</span>"} ${moreGroups}</p>
      ${pager}
      <div class="table-wrap desktop-only"><table><thead><tr><th>图</th><th>产品</th><th>三级类目</th><th>采购价</th><th>供应商</th><th>工艺</th><th>核实</th></tr></thead><tbody>${rows || `<tr><td colspan="7" class="empty">没有匹配的产品</td></tr>`}</tbody></table></div>
      <div class="supply-cards mobile-only">${cards || `<p class="empty">没有匹配的产品</p>`}</div>
      ${pager}
    </section>
    <section class="panel"><h3>开店模板</h3>
      ${templates ? `<ul class="list">${templates}</ul>` : `<p class="empty">同一三级类目满 2 个产品后，会生成开店模板草稿。</p>`}
    </section>`;
  }

  function viewMarket() {
    const cat = window.EtsyCatalog;
    if (!cat) return `<section class="panel"><p class="empty">类目模块未加载。</p></section>`;
    if (!cat.state.ready) {
      ensureEtsyLoaded();
      return `<section class="panel"><p class="empty">${cat.state.error || "正在加载完整 Etsy 类目…"}</p></section>`;
    }
    const dist = cat.state.meta?.level_distribution || {};
    const cards = cat
      .topLevels()
      .map((n) => {
        const kids = cat.childrenOf(n.id);
        const leaves = cat.state.nodes.filter(
          (x) => x.is_leaf && (x.path_ids || []).includes(n.id),
        ).length;
        return `<article class="card">
          <strong>${esc(n.name_en)}</strong>
          <p>${esc(cat.labelZh(n))}</p>
          <p class="meta">二级 ${kids.length} · 末级约 ${leaves}</p>
          <button type="button" class="btn small" data-act="etsy-jump" data-id="${n.id}">进入该类目树</button>
        </article>`;
      })
      .join("");
    return `<section class="panel">
      <h3>完整一级类目（${cat.topLevels().length}）</h3>
      <p class="muted">级别分布：${Object.entries(dist).map(([k, v]) => `L${k}=${v}`).join(" · ") || "已加载"}</p>
      <div class="cards">${cards}</div>
    </section>`;
  }

  function viewIntake() {
    const rows = state.intakeRows.filter((r) => ui.intakeFilter === "all" || r.fit === ui.intakeFilter);
    const body = rows
      .map(
        (r) => `<tr>
          <td>${esc(r.title)}<div class="meta">${esc(r.source_category)} · ${esc(r.shop)}</div></td>
          <td>${esc(r.price)}</td>
          <td><span class="badge ${r.fit === "推荐" ? "ok" : r.fit === "不推荐" ? "warn" : ""}">${esc(r.fit)}</span></td>
          <td><button type="button" class="btn small" data-act="intake-import" data-id="${esc(r.id)}" ${r.fit === "不推荐" ? "disabled" : ""}>写入产品核实</button></td>
        </tr>`,
      )
      .join("");
    return `<section class="panel">
      <h3>粘贴或上传目录</h3>
      <p class="muted">静态版读取文本。PDF、PPT、Excel 请改用完整应用。短行缺少字段时按空值处理。</p>
      <label class="field">目录文本<textarea id="intake-paste" placeholder="名称,价格,类目,店铺,工艺">${esc(ui.intakePaste)}</textarea></label>
      <div class="row" style="margin-top:.6rem">
        <button type="button" class="btn" data-act="parse-intake">解析并筛选</button>
        <label class="btn ghost">上传 CSV/TXT<input id="intake-file" type="file" accept=".csv,.txt,.tsv" hidden /></label>
        <select id="intake-filter">
          ${["all", "推荐", "不推荐", "待核实"].map((x) => `<option value="${x}" ${ui.intakeFilter === x ? "selected" : ""}>${x === "all" ? "全部适合度" : x}</option>`).join("")}
        </select>
      </div>
    </section>
    <section class="panel"><h3>筛选结果 · ${rows.length}</h3>
      <div class="table-wrap"><table><thead><tr><th>候选</th><th>价格</th><th>Etsy 适合度</th><th></th></tr></thead><tbody>${body || `<tr><td colspan="4" class="empty">还没有解析结果</td></tr>`}</tbody></table></div>
    </section>`;
  }

  function viewProducts() {
    const rows = state.products
      .map(
        (p) => `<tr>
          <td>${esc(p.name_cn)}<div class="meta">${esc(p.sku)} · ${esc(p.name_en)}</div></td>
          <td>${esc(p.subcategory)}</td>
          <td>${esc(p.craft)}</td>
          <td><span class="badge">${esc(p.catalog_status)}</span></td>
          <td class="row">
            <button type="button" class="btn small ghost" data-act="verify" data-id="${esc(p.id)}">核实</button>
            <button type="button" class="btn small" data-act="approve" data-id="${esc(p.id)}">批准</button>
            <button type="button" class="btn small" data-act="list" data-id="${esc(p.id)}">上架</button>
          </td>
        </tr>`,
      )
      .join("");
    return `<section class="panel"><h3>正式产品 · ${state.products.length}</h3>
      <div class="table-wrap"><table><thead><tr><th>产品</th><th>类目</th><th>工艺</th><th>状态</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="empty">暂无产品。可从目录入库写入，或载入示例数据。</td></tr>`}</tbody></table></div>
    </section>`;
  }

  function viewSuppliers() {
    const rows = state.suppliers
      .map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.city)}</td><td>${esc(s.note)}</td></tr>`)
      .join("");
    return `<section class="panel"><h3>新增供应商</h3>
      <form class="grid-3" data-form="supplier">
        <label class="field">名称<input name="name" required /></label>
        <label class="field">城市<input name="city" /></label>
        <label class="field">备注<input name="note" /></label>
        <button class="btn" type="submit">保存</button>
      </form>
    </section>
    <section class="panel"><h3>名录</h3>
      <div class="table-wrap"><table><thead><tr><th>名称</th><th>城市</th><th>备注</th></tr></thead><tbody>${rows || `<tr><td colspan="3" class="empty">暂无供应商</td></tr>`}</tbody></table></div>
    </section>`;
  }

  function viewInquiries() {
    const rows = state.inquiries
      .map(
        (q) => `<tr>
          <td>${esc(q.subject)}<div class="meta">${esc(q.supplier)}</div></td>
          <td>${esc(q.status)}</td>
          <td>${esc(q.body)}</td>
          <td class="row">
            <button type="button" class="btn small ghost" data-act="copy-text" data-text="${esc(q.body)}">复制草稿</button>
            <button type="button" class="btn small" data-act="inq-status" data-id="${esc(q.id)}">标为已发送</button>
          </td>
        </tr>`,
      )
      .join("");
    return `<section class="panel"><h3>新建询盘草稿</h3>
      <form class="stack" data-form="inquiry">
        <div class="grid-2">
          <label class="field">供应商<input name="supplier" required /></label>
          <label class="field">主题<input name="subject" required /></label>
        </div>
        <label class="field">草稿内容<textarea name="body" required>请确认起订量、打样、交期与包装。此内容由人工发送。</textarea></label>
        <button class="btn" type="submit">保存草稿</button>
      </form>
    </section>
    <section class="panel"><h3>询盘</h3>
      <div class="table-wrap"><table><thead><tr><th>主题</th><th>状态</th><th>内容</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="empty">暂无询盘</td></tr>`}</tbody></table></div>
    </section>`;
  }

  function viewQuotes() {
    const rows = state.quotes
      .map((q) => `<tr><td>${esc(q.product)}</td><td>${esc(q.supplier)}</td><td>${esc(q.unit)}</td><td>${esc(q.moq)}</td><td>${esc(q.lead)} 天</td></tr>`)
      .join("");
    return `<section class="panel"><h3>登记报价</h3>
      <form class="grid-3" data-form="quote">
        <label class="field">产品<input name="product" required /></label>
        <label class="field">供应商<input name="supplier" required /></label>
        <label class="field">单价<input name="unit" type="number" step="0.01" required /></label>
        <label class="field">起订量<input name="moq" type="number" value="10" /></label>
        <label class="field">交期（天）<input name="lead" type="number" value="7" /></label>
        <button class="btn" type="submit">保存报价</button>
      </form>
    </section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>产品</th><th>供应商</th><th>单价</th><th>MOQ</th><th>交期</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="empty">暂无报价</td></tr>`}</tbody></table></div></section>`;
  }

  function viewCosts() {
    const rows = state.costs
      .map((c) => {
        const cost = Number(c.purchase) + Number(c.shipping) + Number(c.fee);
        const profit = Number(c.sell) - cost;
        const margin = Number(c.sell) ? ((profit / Number(c.sell)) * 100).toFixed(1) : "0.0";
        return `<tr><td>${esc(c.product)}</td><td>${cost.toFixed(2)}</td><td>${esc(c.sell)}</td><td>${profit.toFixed(2)}</td><td>${margin}%</td></tr>`;
      })
      .join("");
    return `<section class="panel"><h3>核算一笔</h3>
      <form class="grid-3" data-form="cost">
        <label class="field">产品<input name="product" required /></label>
        <label class="field">进价<input name="purchase" type="number" step="0.01" required /></label>
        <label class="field">运费<input name="shipping" type="number" step="0.01" value="0" /></label>
        <label class="field">其他费用<input name="fee" type="number" step="0.01" value="0" /></label>
        <label class="field">建议售价<input name="sell" type="number" step="0.01" required /></label>
        <button class="btn" type="submit">保存核算</button>
      </form>
    </section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>产品</th><th>成本</th><th>售价</th><th>毛利</th><th>毛利率</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="empty">暂无核算</td></tr>`}</tbody></table></div></section>`;
  }

  function catalogItems() {
    return listedProducts().filter((p) => ui.catalogL3 === "all" || p.subcategory === ui.catalogL3);
  }

  function viewPartnerCatalog() {
    const cats = [...new Set(listedProducts().map((p) => p.subcategory))];
    const items = catalogItems();
    const cards = items
      .map(
        (p) => `<article class="card"><span class="badge ok">${esc(p.catalog_status)}</span>
          <strong>${esc(p.name_en)}</strong>
          <p>${esc(p.name_cn)} · ${esc(p.subcategory)}</p>
          <p class="meta">建议零售参考 ${esc(p.sell)} · MOQ ${esc(p.moq)}</p>
        </article>`,
      )
      .join("");
    return `<section class="panel no-print">
      <div class="row">
        <label class="field">类目<select id="catalog-l3"><option value="all">全部</option>${cats.map((c) => `<option ${ui.catalogL3 === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
        <button type="button" class="btn" data-act="print">打印分享稿</button>
        <a class="btn ghost" href="#/hub/partner-catalog/pro">打开 Catalog Pro 画册</a>
      </div>
    </section>
    <section class="panel print-sheet"><h3>合作目录 · ${items.length}</h3>
      <div class="cards">${cards || `<p class="empty">还没有已批准或已上架的产品。</p>`}</div>
    </section>`;
  }

  function viewCatalogPro() {
    return `<div id="catalog-pro-host" class="catalog-pro-host"></div>`;
  }

  function viewAlbums() {
    const items = state.products.filter((p) => p.catalog_status === "已上架");
    return `<section class="panel"><div class="cards">${
      items
        .map(
          (p) => `<article class="card"><div class="preview-banner" style="min-height:4.5rem;border-radius:.6rem;margin-bottom:.6rem">${esc(p.subcategory)}</div>
            <strong>${esc(p.name_en)}</strong><p class="meta">${esc(p.name_cn)} · ${esc(p.craft)}</p></article>`,
        )
        .join("") || `<p class="empty">上架产品后会出现在图册里。</p>`
    }</div></section>`;
  }

  function viewSeller() {
    const items = state.products.filter((p) => p.catalog_status === "已上架");
    return `<section class="panel"><h3>可合作产品</h3>
      <p class="muted">预览不含供应商联系方式和内部采购信息。</p>
      <div class="cards">${
        items
          .map((p) => `<article class="card"><strong>${esc(p.name_en)}</strong><p>${esc(p.subcategory)} · ${esc(p.craft)}</p><p class="meta">参考价 ${esc(p.sell)}</p></article>`)
          .join("") || `<p class="empty">暂无上架产品。</p>`
      }</div>
    </section>`;
  }

  function viewFacebookAds() {
    const items = state.products.filter((p) => p.catalog_status === "已上架");
    const drafts = state.ads
      .filter((a) => a.platform === "Facebook")
      .map((a) => `<article class="ad-card"><p>JURESO · for Etsy sellers</p><h3>${esc(a.headline)}</h3><p>${esc(a.body)}</p><p>${esc(a.cta)}</p></article>`)
      .join("");
    return `<section class="panel no-print"><h3>从已上架产品生成</h3>
      <div class="row">${
        items
          .map((p) => `<button type="button" class="btn small" data-act="make-ad" data-id="${esc(p.id)}" data-platform="Facebook">${esc(p.name_cn)}</button>`)
          .join("") || `<span class="empty">请先上架产品。</span>`
      }<button type="button" class="btn ghost" data-act="print">打印草稿</button></div>
    </section>
    <section class="panel"><div class="cards">${drafts || `<p class="empty">还没有广告草稿。</p>`}</div></section>`;
  }

  function viewEtsyAds() {
    const drafts = state.ads.filter((a) => a.platform === "Etsy");
    return `<section class="panel no-print"><h3>生成合作广告文案</h3>
      <button type="button" class="btn" data-act="make-etsy-ad">生成一条草稿</button>
    </section>
    <section class="panel"><ul class="list">${
      drafts.map((a) => `<li><strong>${esc(a.headline)}</strong><p>${esc(a.body)}</p><p class="meta">需人工发布，系统不会代发。</p></li>`).join("") || `<li class="empty">还没有文案。</li>`
    }</ul></section>`;
  }

  function viewLeads() {
    const rows = state.leads
      .map((l) => `<tr><td>${esc(l.name)}</td><td>${esc(l.country)}</td><td>${esc(l.email)}</td><td>${esc(l.source)}</td><td>${esc(l.status)}</td></tr>`)
      .join("");
    return `<section class="panel"><h3>登记线索</h3>
      <form class="grid-3" data-form="lead">
        <label class="field">姓名<input name="name" required /></label>
        <label class="field">国家<input name="country" /></label>
        <label class="field">邮箱<input name="email" type="email" /></label>
        <label class="field">来源<input name="source" value="Facebook" /></label>
        <button class="btn" type="submit">保存线索</button>
      </form>
    </section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>姓名</th><th>国家</th><th>邮箱</th><th>来源</th><th>状态</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="empty">暂无线索</td></tr>`}</tbody></table></div></section>`;
  }

  function viewSurvey() {
    return `<section class="panel"><h3>合作问卷</h3>
      <form class="grid-2" data-form="survey">
        <label class="field">姓名或店铺<input name="name" required /></label>
        <label class="field">国家<input name="country" required /></label>
        <label class="field">邮箱<input name="email" type="email" required /></label>
        <label class="field">WhatsApp<input name="whatsapp" /></label>
        <label class="field">备注<input name="note" /></label>
        <button class="btn" type="submit">登记并转入客户</button>
      </form>
      <p class="muted">有 WhatsApp 的进入 WhatsApp 客户，否则进入邮箱客户。</p>
    </section>`;
  }

  function contactTypes(c) {
    const types = [];
    if (c.whatsapp) types.push("WhatsApp");
    if (c.email) types.push("邮箱");
    if (!types.length) types.push("未填联系方式");
    return types.join(" · ");
  }

  function customerTable(list, opts = {}) {
    const showType = !!opts.showType;
    const rows = list
      .map((c) => `<tr>
        <td>${esc(c.name)}<div class="meta">${esc(c.id || "")}</div></td>
        <td>${esc(c.country)}</td>
        ${showType ? `<td><span class="badge accent">${esc(contactTypes(c))}</span></td>` : ""}
        <td>${esc(c.email || "—")}</td>
        <td>${esc(c.whatsapp || "—")}</td>
        <td>${esc(c.note)}</td>
      </tr>`)
      .join("");
    const cols = showType ? 6 : 5;
    return `<section class="panel"><div class="table-wrap"><table><thead><tr>
      <th>客户</th><th>国家</th>${showType ? "<th>联系方式类型</th>" : ""}<th>邮箱</th><th>WhatsApp</th><th>备注</th>
    </tr></thead><tbody>${rows || `<tr><td colspan="${cols}" class="empty">暂无客户</td></tr>`}</tbody></table></div></section>`;
  }

  function viewCustomerArchive() {
    return `<section class="panel">
      <p class="muted">统一客户档案（第一阶段）。仍读取同一 <code>customers</code> 数组，未改 ID。旧路由 WhatsApp / 邮箱客户仍可用。</p>
      <div class="row">
        <a class="btn ghost small" href="#/hub/customers/whatsapp">旧入口 · WhatsApp</a>
        <a class="btn ghost small" href="#/hub/customers/email">旧入口 · 邮箱</a>
      </div>
    </section>
    ${customerTable(state.customers, { showType: true })}`;
  }

  function viewPhasePlaceholder(name, notes) {
    return `<section class="panel">
      <div class="callout">
        <strong>第一阶段：导航占位</strong>
        <p>「${esc(name)}」入口已进入新侧栏。现有功能与数据未删除；业务实现放在第二阶段。</p>
      </div>
      <p>${esc(notes || "")}</p>
      <p class="muted">说明见 docs/NAV_PHASE1.md。合作订单相关能力必须人工审批，不会自动采购或外发。</p>
      <div class="row">
        <a class="btn ghost" href="#/hub">返回工作台</a>
        <a class="btn ghost" href="#/hub/customers">客户档案</a>
        <a class="btn ghost" href="#/hub/portfolio">多店铺总览</a>
      </div>
    </section>`;
  }

  function viewPushes() {
    const rows = state.pushes
      .map((p) => `<tr><td>${esc(p.customer)}</td><td>${esc(p.channel)}</td><td>${esc(p.status)}</td><td>${esc(when(p.at))}</td></tr>`)
      .join("");
    const options = state.customers.map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join("");
    return `<section class="panel"><h3>记录一次目录推送</h3>
      <p class="muted">仅在对方同意后登记。这里只记账，不会发出消息。</p>
      <form class="grid-3" data-form="push">
        <label class="field">客户<select name="customer">${options || `<option value="">暂无客户</option>`}</select></label>
        <label class="field">渠道<select name="channel"><option>WhatsApp</option><option>Email</option></select></label>
        <button class="btn" type="submit">登记已人工发送</button>
      </form>
    </section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>客户</th><th>渠道</th><th>状态</th><th>时间</th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="empty">暂无推送记录</td></tr>`}</tbody></table></div></section>`;
  }

  function viewFollowups() {
    const rows = state.followups
      .map((f) => `<li><strong>${esc(f.customer)}</strong> · ${esc(f.note)} <span class="meta">${esc(f.status)}</span>
        ${f.status === "待跟进" ? `<button type="button" class="btn small" data-act="follow-done" data-id="${esc(f.id)}">标为完成</button>` : ""}</li>`)
      .join("");
    const options = state.customers.map((c) => `<option>${esc(c.name)}</option>`).join("");
    return `<section class="panel"><form class="grid-3" data-form="follow">
      <label class="field">客户<select name="customer">${options || `<option value="">暂无客户</option>`}</select></label>
      <label class="field">事项<input name="note" required /></label>
      <button class="btn" type="submit">新增跟进</button>
    </form></section>
    <section class="panel"><ul class="list">${rows || `<li class="empty">暂无跟进</li>`}</ul></section>`;
  }

  function assignedOf(p) {
    return p.assignment_status === "assigned" ? p.assigned_store_id : null;
  }

  function viewPortfolio() {
    const assigned = state.products.filter((p) => assignedOf(p)).length;
    return `<section class="stats">
      <article class="stat"><span>正式产品</span><strong>${state.products.length}</strong></article>
      <article class="stat"><span>已归属</span><strong>${assigned}</strong></article>
      <article class="stat"><span>规划店铺</span><strong>${state.stores.length}</strong></article>
      <article class="stat"><span>素材</span><strong>${state.assets.length}</strong></article>
    </section>
    <section class="panel"><h3>店铺进度</h3>
      <div class="table-wrap"><table><thead><tr><th>店铺</th><th>市场</th><th>已分配</th><th>目标</th><th>状态</th></tr></thead><tbody>
      ${
        state.stores
          .map((s) => {
            const n = state.products.filter((p) => assignedOf(p) === s.store_id).length;
            return `<tr><td>${esc(s.name_zh)}<div class="meta">${esc(s.store_id)}</div></td><td>${esc(s.market_label)}</td><td>${n}</td><td>${esc(s.target_listings)}</td><td>${esc(s.status)}</td></tr>`;
          })
          .join("") || `<tr><td colspan="5" class="empty">还没有店铺规划</td></tr>`
      }
      </tbody></table></div>
    </section>`;
  }

  function viewClassify() {
    const rows = state.products
      .map(
        (p) => `<tr>
          <td>${esc(p.name_cn)}<div class="meta">${esc(p.source_raw?.title || "")} · ${esc(p.source_raw?.offer_id || p.sku)}</div></td>
          <td>${esc(p.classification?.l1)} / ${esc(p.classification?.l3)}</td>
          <td>${esc(p.classification?.review_status)}</td>
          <td><button type="button" class="btn small" data-act="confirm-class" data-id="${esc(p.id)}">确认分类</button></td>
        </tr>`,
      )
      .join("");
    return `<section class="panel"><div class="table-wrap"><table><thead><tr><th>原始信息</th><th>分类</th><th>审核</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="empty">暂无产品</td></tr>`}</tbody></table></div></section>`;
  }

  function viewMarkets() {
    const rows = state.markets
      .map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.l3)}</td><td>${esc(m.positioning)}</td><td>${esc(m.audience)}</td><td>${esc(m.review_status)}</td></tr>`)
      .join("");
    return `<section class="panel"><form class="grid-2" data-form="market">
      <label class="field">市场名称<input name="name" required /></label>
      <label class="field">三级类目<input name="l3" /></label>
      <label class="field">定位<input name="positioning" /></label>
      <label class="field">受众<input name="audience" /></label>
      <button class="btn" type="submit">保存市场</button>
    </form></section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>市场</th><th>类目</th><th>定位</th><th>受众</th><th>审核</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="empty">暂无市场</td></tr>`}</tbody></table></div></section>`;
  }

  function viewStores() {
    const rows = state.stores
      .map((s) => `<tr><td>${esc(s.name_zh)}<div class="meta">${esc(s.name_en)}</div></td><td>${esc(s.market_label)}</td><td>${esc((s.sections || []).join("、"))}</td><td>${esc(s.status)}</td></tr>`)
      .join("");
    return `<section class="panel"><form class="grid-2" data-form="store">
      <label class="field">中文名<input name="name_zh" required /></label>
      <label class="field">英文名<input name="name_en" required /></label>
      <label class="field">市场<input name="market_label" /></label>
      <label class="field">分区（用顿号分隔）<input name="sections" /></label>
      <button class="btn" type="submit">新增规划店铺</button>
    </form></section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>店铺</th><th>市场</th><th>分区</th><th>状态</th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="empty">暂无店铺</td></tr>`}</tbody></table></div></section>`;
  }

  function viewAssign() {
    const storeOpts = state.stores.map((s) => `<option value="${esc(s.store_id)}" ${ui.assignStore === s.store_id ? "selected" : ""}>${esc(s.name_zh)}</option>`).join("");
    const rows = state.products
      .map(
        (p) => `<tr>
          <td>${esc(p.name_cn)}<div class="meta">${esc(p.id)}</div></td>
          <td>${esc(assignedOf(p) || "未分配")}</td>
          <td class="row">
            <button type="button" class="btn small" data-act="assign" data-id="${esc(p.id)}">分配到所选店铺</button>
            <button type="button" class="btn small ghost" data-act="transfer" data-id="${esc(p.id)}">转移到所选店铺</button>
          </td>
        </tr>`,
      )
      .join("");
    const events = state.events
      .slice(0, 8)
      .map((e) => `<li>${esc(e.action)} · ${esc(e.product_id)} · ${esc(e.from || "—")} → ${esc(e.to)} <span class="meta">${esc(when(e.at))}</span></li>`)
      .join("");
    return `<section class="panel">
      <label class="field">目标店铺<select id="assign-store">${storeOpts || `<option value="">暂无店铺</option>`}</select></label>
      <div class="table-wrap" style="margin-top:.7rem"><table><thead><tr><th>产品</th><th>当前归属</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="3" class="empty">暂无产品</td></tr>`}</tbody></table></div>
    </section>
    <section class="panel"><h3>归属账本</h3><ul class="list">${events || `<li class="empty">还没有分配记录</li>`}</ul></section>`;
  }

  function viewMedia() {
    const rows = state.assets
      .map(
        (a) => `<tr>
          <td>${esc(a.filename)}<div class="meta">${esc(a.product_id)} · ${esc(a.category)}</div></td>
          <td>${esc(a.license_status)}</td>
          <td>${esc(a.status)}</td>
          <td><button type="button" class="btn small" data-act="asset-seller" data-id="${esc(a.asset_id)}">标为可提供给卖家</button></td>
        </tr>`,
      )
      .join("");
    const pack = state.products
      .map((p) => {
        const ok = state.assets.filter((a) => a.product_id === p.id && a.status === "可提供给合作卖家" && a.license_status === "已授权");
        return `<li>${esc(p.name_cn)} · 可交付素材 ${ok.length} ${ok.length ? "" : "<span class='badge warn'>素材包未就绪</span>"}</li>`;
      })
      .join("");
    return `<section class="panel"><form class="grid-2" data-form="asset">
      <label class="field">产品<select name="product_id">${state.products.map((p) => `<option value="${esc(p.id)}">${esc(p.name_cn)}</option>`).join("")}</select></label>
      <label class="field">文件名<input name="filename" required placeholder="photo.jpg" /></label>
      <label class="field">类型<input name="category" value="Real Product" /></label>
      <label class="field">授权<select name="license_status"><option>未核实</option><option>已授权</option><option>未授权</option></select></label>
      <label class="field">允许转售<select name="allow_reseller"><option value="no">否</option><option value="yes">是</option></select></label>
      <button class="btn" type="submit">登记素材元数据</button>
    </form></section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>素材</th><th>授权</th><th>状态</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="empty">暂无素材</td></tr>`}</tbody></table></div></section>
    <section class="panel"><h3>卖家素材包检查</h3><ul class="list">${pack || `<li class="empty">暂无产品</li>`}</ul></section>`;
  }

  function viewBrand() {
    const current = state.stores.find((s) => s.store_id === ui.selectedStore) || state.stores[0];
    if (!current) return `<section class="panel"><p class="empty">请先建立店铺规划。</p></section>`;
    ui.selectedStore = current.store_id;
    return `<section class="panel">
      <label class="field">店铺<select id="brand-store">${state.stores.map((s) => `<option value="${esc(s.store_id)}" ${s.store_id === current.store_id ? "selected" : ""}>${esc(s.name_zh)}</option>`).join("")}</select></label>
      <form class="grid-2" data-form="brand" style="margin-top:.7rem">
        <input type="hidden" name="store_id" value="${esc(current.store_id)}" />
        <label class="field">品牌色<input name="brand_color" value="${esc(current.brand_color)}" /></label>
        <label class="field">字体<input name="font_style" value="${esc(current.font_style)}" /></label>
        <label class="field">About<input name="about_en" value="${esc(current.about_en)}" /></label>
        <label class="field">品牌故事<input name="brand_story" value="${esc(current.brand_story)}" /></label>
        <label class="field">Logo 说明<input name="logo_note" value="${esc(current.logo_note)}" /></label>
        <label class="field">Banner 说明<input name="banner_note" value="${esc(current.banner_note)}" /></label>
        <button class="btn" type="submit">保存品牌资料</button>
      </form>
    </section>
    <section class="preview">
      <div class="preview-banner" style="background:${esc(current.brand_color)}">${esc(current.name_en)}</div>
      <div class="preview-body">
        <h4>${esc(current.name_zh)}</h4>
        <p>${esc(current.about_en)}</p>
        <p class="meta">${esc(current.brand_story)}</p>
        <p class="meta">Logo：${esc(current.logo_note)} · Banner：${esc(current.banner_note)}</p>
        <p class="badge warn">生成服务未连接</p>
      </div>
    </section>`;
  }

  function viewData() {
    return `<section class="panel"><h3>备份</h3>
      <div class="row">
        <button type="button" class="btn" data-act="export">导出 JSON</button>
        <label class="btn ghost">导入 JSON<input id="import-file" type="file" accept="application/json,.json" hidden /></label>
      </div>
      <p class="muted">备份只包含这个浏览器里的业务数据。</p>
    </section>`;
  }

  function viewAccess() {
    return `<section class="panel"><form class="grid-2" data-form="settings">
      <label class="field">本机称呼<input name="operator" value="${esc(state.settings.operator)}" /></label>
      <label class="field">备注<input name="note" value="${esc(state.settings.note)}" /></label>
      <button class="btn" type="submit">保存</button>
    </form>
    <p class="muted">当前静态版没有登录，也没有服务器权限。</p>
    </section>`;
  }

  function viewEvidence() {
    const rows = state.evidence
      .map(
        (e) => `<tr><td>${esc(e.title)}<div class="meta">${esc(e.note)}</div></td><td>${esc(e.status)}</td>
          <td><button type="button" class="btn small" data-act="evidence-ok" data-id="${esc(e.id)}">通过</button></td></tr>`,
      )
      .join("");
    return `<section class="panel"><form class="grid-2" data-form="evidence">
      <label class="field">标题<input name="title" required /></label>
      <label class="field">说明<input name="note" /></label>
      <button class="btn" type="submit">登记</button>
    </form></section>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>证据</th><th>状态</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="3" class="empty">暂无证据</td></tr>`}</tbody></table></div></section>`;
  }

  function viewAudit() {
    const rows = state.audit
      .map((a) => `<tr><td>${esc(when(a.at))}</td><td>${esc(a.action)}</td><td>${esc(a.detail)}</td></tr>`)
      .join("");
    return `<section class="panel"><div class="table-wrap"><table><thead><tr><th>时间（上海）</th><th>动作</th><th>详情</th></tr></thead><tbody>${rows || `<tr><td colspan="3" class="empty">暂无日志</td></tr>`}</tbody></table></div></section>`;
  }

  function simpleList(kind, fields, items, columns) {
    const inputs = fields.map((f) => `<label class="field">${esc(f.label)}<input name="${esc(f.name)}" ${f.required ? "required" : ""} /></label>`).join("");
    const head = columns.map((c) => `<th>${esc(c.label)}</th>`).join("");
    const rows = items
      .map((item) => `<tr>${columns.map((c) => `<td>${esc(item[c.key])}</td>`).join("")}</tr>`)
      .join("");
    return `<section class="panel"><form class="grid-3" data-form="${kind}">${inputs}<button class="btn" type="submit">保存</button></form></section>
      <section class="panel"><div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${rows || `<tr><td colspan="${columns.length}" class="empty">暂无记录</td></tr>`}</tbody></table></div></section>`;
  }

  function renderBody(path) {
    switch (path) {
      case "#/hub": return viewHub();
      case "#/hub/market/etsy-1688": return viewEtsy1688();
      case "#/hub/product-list": return viewProductList();
      case "#/hub/market": return viewMarket();
      case "#/hub/catalog-intake": return viewIntake();
      case "#/hub/products": return viewProducts();
      case "#/hub/suppliers": return viewSuppliers();
      case "#/hub/inquiries": return viewInquiries();
      case "#/hub/quotes": return viewQuotes();
      case "#/hub/costs": return viewCosts();
      case "#/hub/partner-catalog": return viewPartnerCatalog();
      case "#/hub/partner-catalog/pro": return viewCatalogPro();
      case "#/hub/albums": return viewAlbums();
      case "#/seller": return viewSeller();
      case "#/hub/ads/facebook": return viewFacebookAds();
      case "#/hub/ads/etsy": return viewEtsyAds();
      case "#/hub/leads": return viewLeads();
      case "#/hub/leads/survey": return viewSurvey();
      case "#/hub/customers": return viewCustomerArchive();
      case "#/hub/customers/needs":
        return viewPhasePlaceholder(
          "客户需求",
          "将承接卖家需求单，并与客户档案、报价、跟进关联。当前不写入新数据结构。",
        );
      case "#/hub/customers/whatsapp": return customerTable(state.customers.filter((c) => c.whatsapp));
      case "#/hub/customers/email": return customerTable(state.customers.filter((c) => c.email));
      case "#/hub/pushes": return viewPushes();
      case "#/hub/follow-ups": return viewFollowups();
      case "#/hub/orders":
        return viewPhasePlaceholder(
          "订单管理",
          "合作订单总览。须人工批准后才进入采购；不自动下单。",
        );
      case "#/hub/orders/purchase":
        return viewPhasePlaceholder(
          "采购审批",
          "人工审批采购请求。系统不会自动采购。",
        );
      case "#/hub/orders/production":
        return viewPhasePlaceholder("生产进度", "登记生产与交期进度。");
      case "#/hub/orders/logistics":
        return viewPhasePlaceholder("国际物流", "登记国际物流与轨迹备注。");
      case "#/hub/orders/after-sales":
        return viewPhasePlaceholder("售后记录", "登记售后与处理结果。");
      case "#/hub/portfolio": return viewPortfolio();
      case "#/hub/portfolio/classify": return viewClassify();
      case "#/hub/portfolio/markets": return viewMarkets();
      case "#/hub/portfolio/stores": return viewStores();
      case "#/hub/portfolio/assign": return viewAssign();
      case "#/hub/portfolio/media": return viewMedia();
      case "#/hub/portfolio/brand": return viewBrand();
      case "#/hub/settings/data": return viewData();
      case "#/hub/settings/access": return viewAccess();
      case "#/hub/settings/evidence": return viewEvidence();
      case "#/hub/settings/audit": return viewAudit();
      case "#/hub/competitors":
        return simpleList("competitor", [{ name: "name", label: "竞品", required: true }, { name: "category", label: "类目" }, { name: "note", label: "观察" }], state.competitors, [
          { key: "name", label: "竞品" },
          { key: "category", label: "类目" },
          { key: "note", label: "观察" },
        ]);
      case "#/hub/opportunities":
        return simpleList("opportunity", [{ name: "title", label: "机会", required: true }, { name: "note", label: "说明" }], state.opportunities, [
          { key: "title", label: "机会" },
          { key: "note", label: "说明" },
        ]);
      case "#/hub/craft":
        return simpleList("craft", [{ name: "name", label: "工艺", required: true }, { name: "note", label: "说明" }], state.crafts, [
          { key: "name", label: "工艺" },
          { key: "note", label: "说明" },
        ]);
      default:
        return `<section class="panel"><p>没有这个页面。</p><a class="btn" href="#/hub">回到工作台</a></section>`;
    }
  }

  function render() {
    const path = route();
    const root = document.getElementById("root");
    if (path === "#/" || path === "#" || path === "") {
      root.innerHTML = landing();
      return;
    }
    if (
      path === "#/hub/market/etsy-1688" ||
      path === "#/hub/market"
    ) {
      ensureEtsyLoaded();
    }
    const [title, lede] = pageMeta(path);
    root.innerHTML = shell(title, lede, renderBody(path));
    bind();
  }

  function formData(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  function readFile(file, cb) {
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ""));
    reader.readAsText(file);
  }

  function bind() {
    document.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", onAct);
    });
    document.querySelectorAll("form[data-form]").forEach((form) => {
      form.addEventListener("submit", onForm);
    });
    const catalogHost = document.getElementById("catalog-pro-host");
    if (catalogHost && window.CatalogPro && typeof window.CatalogPro.mount === "function") {
      window.CatalogPro.mount(catalogHost);
    }
    const resetSupplyPage = () => {
      ui.supplyPage = 1;
    };
    const q = document.getElementById("product-q");
    if (q) q.addEventListener("change", () => { ui.productQ = q.value; resetSupplyPage(); render(); });
    const l3 = document.getElementById("product-l3");
    if (l3) l3.addEventListener("change", () => { ui.productL3 = l3.value; resetSupplyPage(); render(); });
    const craft = document.getElementById("product-craft");
    if (craft) craft.addEventListener("change", () => { ui.productCraft = craft.value; resetSupplyPage(); render(); });
    const supplier = document.getElementById("product-supplier");
    if (supplier) supplier.addEventListener("change", () => { ui.productSupplier = supplier.value; resetSupplyPage(); render(); });
    const verify = document.getElementById("product-verify");
    if (verify) verify.addEventListener("change", () => { ui.productVerify = verify.value; resetSupplyPage(); render(); });
    const pimg = document.getElementById("product-image");
    if (pimg) pimg.addEventListener("change", () => { ui.productImage = pimg.value; resetSupplyPage(); render(); });
    const pds = document.getElementById("product-dropship");
    if (pds) pds.addEventListener("change", () => { ui.productDropship = pds.value; resetSupplyPage(); render(); });
    const pcust = document.getElementById("product-custom");
    if (pcust) pcust.addEventListener("change", () => { ui.productCustom = pcust.value; resetSupplyPage(); render(); });
    const pmin = document.getElementById("product-price-min");
    if (pmin) pmin.addEventListener("change", () => { ui.productPriceMin = pmin.value; resetSupplyPage(); render(); });
    const pmax = document.getElementById("product-price-max");
    if (pmax) pmax.addEventListener("change", () => { ui.productPriceMax = pmax.value; resetSupplyPage(); render(); });
    const listPaste = document.getElementById("list-paste");
    if (listPaste) listPaste.addEventListener("input", () => { ui.listPaste = listPaste.value; });
    const intakePaste = document.getElementById("intake-paste");
    if (intakePaste) intakePaste.addEventListener("input", () => { ui.intakePaste = intakePaste.value; });
    const intakeFilter = document.getElementById("intake-filter");
    if (intakeFilter) intakeFilter.addEventListener("change", () => { ui.intakeFilter = intakeFilter.value; render(); });
    const catalog = document.getElementById("catalog-l3");
    if (catalog) catalog.addEventListener("change", () => { ui.catalogL3 = catalog.value; render(); });
    const assignStore = document.getElementById("assign-store");
    if (assignStore) {
      if (!ui.assignStore) ui.assignStore = assignStore.value;
      assignStore.value = ui.assignStore || assignStore.value;
      assignStore.addEventListener("change", () => { ui.assignStore = assignStore.value; });
    }
    const brandStore = document.getElementById("brand-store");
    if (brandStore) brandStore.addEventListener("change", () => { ui.selectedStore = brandStore.value; render(); });
    document.querySelectorAll(".import-map-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        ui.importMapping[sel.getAttribute("data-col")] = sel.value;
      });
    });
    document.querySelectorAll(".import-select").forEach((box) => {
      box.addEventListener("change", () => {
        const id = box.getAttribute("data-draft");
        const draft = ui.importDrafts.find((d) => d.draft_id === id);
        if (draft && draft.check_status !== "不可导入") draft.selected = box.checked;
      });
    });
    const drop = document.getElementById("import-drop");
    if (drop) {
      ["dragenter", "dragover"].forEach((evt) => {
        drop.addEventListener(evt, (e) => {
          e.preventDefault();
          drop.classList.add("is-drag");
        });
      });
      ["dragleave", "drop"].forEach((evt) => {
        drop.addEventListener(evt, (e) => {
          e.preventDefault();
          drop.classList.remove("is-drag");
        });
      });
      drop.addEventListener("drop", (e) => {
        const files = e.dataTransfer && e.dataTransfer.files;
        if (!files || !files.length) return;
        const n = enqueueImportFiles(files);
        toast(n ? `已加入 ${n} 个文件，可继续添加或开始导入` : "文件已在列表中");
        render();
      });
    }
    const listFile = document.getElementById("list-file");
    if (listFile) listFile.addEventListener("change", () => {
      const files = listFile.files;
      if (!files || !files.length) return;
      const n = enqueueImportFiles(files);
      listFile.value = "";
      toast(n ? `已加入 ${n} 个文件，可继续添加或开始导入` : "文件已在列表中");
      render();
    });
    const intakeFile = document.getElementById("intake-file");
    if (intakeFile) intakeFile.addEventListener("change", () => {
      const file = intakeFile.files && intakeFile.files[0];
      if (!file) return;
      readFile(file, (text) => {
        ui.intakePaste = text;
        parseIntake(text);
      });
    });
    const etsyQ = document.getElementById("etsy-q");
    if (etsyQ) {
      etsyQ.addEventListener("input", () => {
        ui.etsyQ = etsyQ.value;
      });
      etsyQ.addEventListener("change", () => {
        ui.etsyQ = etsyQ.value;
        render();
      });
      etsyQ.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ui.etsyQ = etsyQ.value;
          render();
        }
      });
    }
    const etsyLeaves = document.getElementById("etsy-leaves");
    if (etsyLeaves) {
      etsyLeaves.addEventListener("change", () => {
        ui.etsyLeavesOnly = etsyLeaves.checked;
        render();
      });
    }
    const importFile = document.getElementById("import-file");
    if (importFile) importFile.addEventListener("change", () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;
      readFile(file, (text) => {
        try {
          const parsed = JSON.parse(text);
          state = { ...emptyState(), ...parsed };
          save();
          toast("已导入备份");
        } catch {
          toast("备份文件无法读取");
        }
      });
    });
  }

  /** Strip 1688采购助手/全店导出 prefix; keep trailing supplier name. */
  function supplierLabelFromFileName(fileName) {
    let s = String(fileName || "")
      .replace(/^.*[\\/]/, "")
      .replace(/\.(xlsx?|csv|tsv|txt)$/i, "")
      .replace(/\s*\(\d+\)\s*$/g, "")
      .trim();
    s = s.replace(/^1688\s*采购助手\s*全店导出/i, "");
    s = s.replace(/^1688\s*采购助手/i, "");
    s = s.replace(/^采购助手\s*全店导出/i, "");
    s = s.replace(/^全店导出/i, "");
    s = s.replace(/^[\s_\-—–·|./]+/, "").trim();
    s = s.replace(/[_\s]+/g, " ").trim();
    return s;
  }

  /** Prefer spreadsheet file basename as supplier (one file = one supplier). */
  function fillSupplierColumnFromFileName(matrix, fileName) {
    const PI = window.ProductImport;
    if (!PI || !Array.isArray(matrix) || matrix.length < 2) return matrix;
    const label = supplierLabelFromFileName(fileName);
    if (!label) return matrix;
    const { headers, rows } = PI.headersAndRows(matrix);
    if (!rows.length) return matrix;
    const { mapping } = PI.autoMapHeaders(headers);
    let supplierCol = null;
    Object.entries(mapping || {}).forEach(([ck, field]) => {
      if (field === "supplier_name") supplierCol = Number(String(ck).replace(/^c/, ""));
    });
    if (supplierCol == null || !Number.isFinite(supplierCol)) {
      headers.push("供应商名称");
      rows.forEach((r) => {
        if (!Array.isArray(r)) return;
        r.push(label);
      });
      matrix.length = 0;
      matrix.push(headers, ...rows);
      return matrix;
    }
    rows.forEach((r) => {
      if (!Array.isArray(r)) return;
      r[supplierCol] = label;
    });
    return matrix;
  }

  function applyImportMatrix(matrix, sourceLabel, imagesByExcelRow) {
    const PI = window.ProductImport;
    if (!PI) {
      toast("导入模块未加载");
      return false;
    }
    const { headers, rows } = PI.headersAndRows(matrix);
    if (!rows.length) {
      toast("没有读到产品行");
      return false;
    }
    const { mapping, unmatched } = PI.autoMapHeaders(headers);
    ui.importSourceLabel = sourceLabel;
    ui.importHeaders = headers;
    ui.importRows = rows;
    ui.importMapping = mapping;
    ui.importUnmatched = unmatched;
    ui.importImagesByRow = imagesByExcelRow || {};
    ui.importDrafts = [];
    ui.importStep = 2;
    ui.importOpen = true;
    render();
    return true;
  }

  async function readImportFileParts(file) {
    const name = String(file?.name || "file");
    if (isSpreadsheetFile(file)) {
      const buf = await file.arrayBuffer();
      if (typeof XLSX === "undefined") throw new Error("缺少 XLSX 库");
      const wb = XLSX.read(buf, { type: "array", cellDates: true });
      const { imgs, anchorMap } = await loadXlsxEmbeddedImages(buf);
      const matrix = [];
      let imagesByExcelRow = {};
      wb.SheetNames.forEach((sn, sheetIdx) => {
        const sheet = wb.Sheets[sn];
        if (!sheet) return;
        const part = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false });
        if (!matrix.length) {
          matrix.push(...part);
          imagesByExcelRow = { ...(anchorMap[sheetIdx] || {}) };
        } else if (part.length > 1) {
          const base = Math.max(0, matrix.length - 1);
          matrix.push(...part.slice(1));
          const sheetImgs = anchorMap[sheetIdx] || {};
          Object.keys(sheetImgs).forEach((rowKey) => {
            const r = Number(rowKey);
            if (!Number.isFinite(r)) return;
            imagesByExcelRow[base + r] = sheetImgs[rowKey];
          });
        }
      });
      const hasAnchor = Object.keys(imagesByExcelRow).length > 0;
      if (!hasAnchor && imgs.length) {
        imgs.forEach((img, i) => {
          if (!imagesByExcelRow[i + 1]) imagesByExcelRow[i + 1] = img.data;
        });
      }
      return { matrix, imagesByExcelRow, name };
    }
    const text = await file.text();
    return {
      matrix: window.ProductImport.matrixFromText(text),
      imagesByExcelRow: {},
      name,
    };
  }

  async function beginImportFromFile(file) {
    return beginImportFromFiles(file ? [file] : []);
  }

  /** Merge one or many spreadsheet/text files into a single import batch. */
  async function beginImportFromFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return false;
    if (ui.importBusy) return false;
    const PI = window.ProductImport;
    if (!PI) {
      toast("导入模块未加载");
      return false;
    }

    ui.importBusy = true;
    render();
    try {
      if (files.length === 1) {
        const { matrix, imagesByExcelRow, name } = await readImportFileParts(files[0]);
        if (files[0] && !isSpreadsheetFile(files[0])) {
          try { ui.listPaste = await files[0].text(); } catch { /* ignore */ }
        }
        fillSupplierColumnFromFileName(matrix, name);
        return applyImportMatrix(matrix, `文件:${name}`, imagesByExcelRow);
      }

      const fieldKeys = PI.TARGET_FIELDS.map((f) => f.key).filter((k) => k && k !== "_skip");
      const fieldLabels = fieldKeys.map((k) => (PI.TARGET_FIELDS.find((f) => f.key === k) || {}).label || k);
      const mergedRows = [];
      const mergedImages = {};
      const sourceNames = [];
      let failures = 0;
      let emptyFiles = 0;

      for (const file of files) {
        try {
          const { matrix, imagesByExcelRow, name } = await readImportFileParts(file);
          const { headers, rows } = PI.headersAndRows(matrix);
          if (!rows.length) {
            emptyFiles += 1;
            continue;
          }
          const { mapping } = PI.autoMapHeaders(headers);
          const fieldToIdx = {};
          Object.entries(mapping).forEach(([ck, field]) => {
            if (!field || field === "_skip") return;
            fieldToIdx[field] = Number(ck.replace(/^c/, ""));
          });
          sourceNames.push(name);
          const fileSupplier = supplierLabelFromFileName(name);
          const supplierIdx = fieldKeys.indexOf("supplier_name");
          rows.forEach((cols, i) => {
            const excelRow = i + 1;
            const out = fieldKeys.map((fk) => {
              const idx = fieldToIdx[fk];
              return idx == null ? "" : (cols[idx] ?? "");
            });
            // One spreadsheet file → one supplier (strip 1688 export prefix).
            if (supplierIdx >= 0 && fileSupplier) {
              out[supplierIdx] = fileSupplier;
            }
            mergedRows.push(out);
            const newExcelRow = mergedRows.length;
            if (imagesByExcelRow && imagesByExcelRow[excelRow]) {
              mergedImages[newExcelRow] = imagesByExcelRow[excelRow];
            }
          });
        } catch (err) {
          console.error(err);
          failures += 1;
        }
      }

      if (!mergedRows.length) {
        toast(
          failures || emptyFiles
            ? `未能读到产品行（失败 ${failures}，空文件 ${emptyFiles}）`
            : "没有读到产品行",
        );
        return false;
      }

      const matrix = [fieldLabels, ...mergedRows];
      const label = `多文件:${sourceNames.length}个${failures ? `·失败${failures}` : ""}${emptyFiles ? `·空${emptyFiles}` : ""}`;
      const ok = applyImportMatrix(matrix, label, mergedImages);
      if (ok) toast(`已合并 ${sourceNames.length} 个文件 · ${mergedRows.length} 行`);
      return ok;
    } catch (err) {
      console.error(err);
      toast(err?.message || "文件读取失败");
      return false;
    } finally {
      ui.importBusy = false;
      render();
    }
  }

  function beginImportFromPaste() {
    const text = ui.listPaste || document.getElementById("list-paste")?.value || "";
    const matrix = window.ProductImport.matrixFromText(text);
    return applyImportMatrix(matrix, "粘贴文本", {});
  }

  function buildImportPreview() {
    const PI = window.ProductImport;
    ui.importDrafts = PI.buildDrafts({
      headers: ui.importHeaders,
      rows: ui.importRows,
      mapping: ui.importMapping,
      imagesByExcelRow: ui.importImagesByRow,
      existingSupply: state.supply,
    });
    ui.importStep = 4;
    render();
  }

  async function commitImportBatch() {
    const selected = ui.importDrafts.filter((d) => d.selected && d.check_status !== "不可导入");
    if (!selected.length) return toast("没有可入库的产品");
    if (ui.importBusy) return toast("正在写入，请稍候…");

    const before = state.supply;
    const batchId = uid("batch");
    const at = new Date().toISOString();
    const sourceLabel = ui.importSourceLabel;
    const totalDrafts = ui.importDrafts.length;
    const keepRaw = selected.length <= 300;
    const autoSyncCatalog = selected.length <= 500;
    const categorize =
      window.ProductImport && typeof window.ProductImport.categorizeProduct === "function"
        ? window.ProductImport.categorizeProduct
        : null;

    ui.importBusy = true;
    ui.toast = `正在整理 ${selected.length} 条产品…`;
    // Lightweight paint: only update toast node if present, avoid full re-render of huge drafts.
    {
      const toastEl = document.getElementById("toast");
      if (toastEl) {
        toastEl.hidden = false;
        toastEl.textContent = ui.toast;
      }
      const commitBtn = document.querySelector('[data-act="import-commit"]');
      if (commitBtn) {
        commitBtn.disabled = true;
        commitBtn.textContent = "正在写入…";
      }
    }
    await new Promise((r) => setTimeout(r, 20));

    try {
      const existingLinks = new Set(
        (state.supply || [])
          .map((p) => String(p.link1688 || p.product_url || "").trim().toLowerCase())
          .filter(Boolean),
      );
      const added = new Array(selected.length);
      let addedCount = 0;
      let skippedCount = 0;
      const skippedSample = [];

      const t0 = performance.now();
      for (let i = 0; i < selected.length; i += 1) {
        const d = selected[i];
        const link = String(d.product_url || "").trim().toLowerCase();
        if (link) {
          if (existingLinks.has(link)) {
            skippedCount += 1;
            if (skippedSample.length < 80) {
              skippedSample.push({ draft_id: d.draft_id, reason: "duplicate_link" });
            }
            continue;
          }
          existingLinks.add(link);
        }

        const productId = uid("pid");
        const cats = categorize
          ? categorize(d.product_name, d.category || "")
          : {
              l1: d.l1 || "",
              l2: d.l2 || "",
              l3: d.l3 || "",
              category_path: d.category_path || [],
              source_category: d.category || "",
            };

        let image = d.image || "";
        if (image && /^data:image\//i.test(image)) {
          // Never persist huge base64 blobs during bulk import.
          image = "";
        }

        const row = {
          id: uid("row"),
          product_id: productId,
          title: d.product_name,
          image,
          detail_images: [],
          link1688: d.product_url || "",
          product_url: d.product_url || "",
          shop: d.supplier_name || "未填店铺",
          supplier_url: d.supplier_url || "",
          price: d.price == null ? 0 : d.price,
          price_raw: d.price_raw == null ? "" : String(d.price_raw),
          list_price: d.list_price == null ? "" : d.list_price,
          dropship_price: d.dropship_price == null ? "" : d.dropship_price,
          source_category: d.category || cats.source_category || "",
          category_path: cats.category_path || d.category_path || [],
          craft: d.craft || "未标注",
          material: d.material || "",
          specs: String(d.specs || "").slice(0, 240),
          moq: d.moq || "",
          sales: d.sales || 0,
          review_count: d.review_count || 0,
          monthly_deals: d.monthly_deals || 0,
          monthly_reseller: d.monthly_reseller || 0,
          ship_from: d.ship_from || "",
          ship_time: d.ship_time || "",
          listed_at: d.listed_at || "",
          source_row_no: d.row_no || "",
          weight: d.weight || "",
          package_size: d.package_size || "",
          dropship: d.dropship || "待确认",
          customization: d.customization || "待确认",
          offer_id: d.sku || productId,
          baby_id: d.sku || "",
          tags: String(d.tags || "").slice(0, 240),
          l1: d.l1 || cats.l1 || "",
          l2: d.l2 || cats.l2 || "",
          l3: d.l3 || cats.l3 || guessL3(d.product_name, d.category || ""),
          fit: fitOf(d.product_name, d.category || ""),
          verify_status: image ? "待核实" : "待补充",
          image_status: image ? (d.image_status || "有图") : "待补充",
          import_batch_id: batchId,
          import_at: at,
          import_source: sourceLabel,
        };
        if (keepRaw) {
          row.raw_import = d.raw;
          row.unmapped_raw = d.unmapped_raw;
        }
        added[addedCount++] = row;

        if (i > 0 && i % 400 === 0) {
          ui.toast = `正在整理产品（${i} / ${selected.length}）…`;
          const toastEl = document.getElementById("toast");
          if (toastEl) {
            toastEl.hidden = false;
            toastEl.textContent = ui.toast;
          }
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      added.length = addedCount;

      // One concat instead of thousands of unshift (O(n) vs O(n²)).
      state.supply = addedCount ? added.concat(state.supply) : state.supply;

      state.importBatches = state.importBatches || [];
      state.importBatches.unshift({
        id: batchId,
        at,
        source: sourceLabel,
        added: addedCount,
        skipped: skippedCount,
        skipped_detail: skippedSample,
        total_drafts: totalDrafts,
      });
      state.importBatches = state.importBatches.slice(0, 40);
      audit("批次导入产品总库", `${batchId} · 新增 ${addedCount} · 跳过 ${skippedCount}`);

      ui.toast = `正在保存到本机（${addedCount} 条）…`;
      {
        const toastEl = document.getElementById("toast");
        if (toastEl) {
          toastEl.hidden = false;
          toastEl.textContent = ui.toast;
        }
      }
      await new Promise((r) => setTimeout(r, 0));
      await save();

      let catalogMsg = "";
      if (
        addedCount
        && autoSyncCatalog
        && window.CatalogPro
        && typeof window.CatalogPro.importFromHubSupply === "function"
      ) {
        try {
          const sync = window.CatalogPro.importFromHubSupply(added, { silent: true });
          catalogMsg = `；Catalog Pro 新增 ${sync.added}${sync.skipped ? `、跳过 ${sync.skipped}` : ""}`;
          audit("同步 Catalog Pro", `新增 ${sync.added} · 跳过 ${sync.skipped}`);
          await save();
        } catch (syncErr) {
          console.error(syncErr);
          catalogMsg = "；Catalog Pro 同步失败（总库已保存）";
        }
      } else if (addedCount && !autoSyncCatalog) {
        catalogMsg = "；数量较大，已跳过自动同步 Catalog Pro，请稍后手动同步";
      }

      // Free import drafts before re-render so DOM/memory stay small.
      resetImportWizard();
      ui.importOpen = false;
      ui.importBusy = false;
      ui.supplyPage = 1;
      const ms = Math.round(performance.now() - t0);
      toast(`已入库 ${addedCount} 个产品${skippedCount ? `，跳过重复 ${skippedCount}` : ""}（${ms}ms）${catalogMsg}`);
      render();
      return true;
    } catch (err) {
      console.error(err);
      state.supply = before;
      ui.importBusy = false;
      const quota = /quota|exceeded|存储|IndexedDB/i.test(String(err?.name || "") + String(err?.message || ""));
      toast(
        quota
          ? "入库失败：本机存储写入失败。请减少单次导入数量，或先清除本机数据后再试。"
          : `入库失败：${err?.message || "未知错误"}（未写入半截数据）`,
      );
      render();
      return false;
    }
  }

  function parseIntake(text) {
    const rows = parseTable(text);
    state.intakeRows = rows;
    audit("目录入库解析", `${rows.length} 行`);
    save();
    toast(`已解析 ${rows.length} 行`);
  }

  function onAct(ev) {
    const el = ev.currentTarget;
    const act = el.getAttribute("data-act");
    const id = el.getAttribute("data-id");
    if (act === "seed") return seedTest();
    if (act === "clear") return clearTest();
    if (act === "menu") {
      ui.menuOpen = !ui.menuOpen;
      return render();
    }
    if (act === "sidebar-collapse") {
      ui.sidebarCollapsed = !ui.sidebarCollapsed;
      if (!ui.sidebarCollapsed) ui.menuOpen = false;
      persistSidebarCollapsed();
      return render();
    }
    if (act === "etsy-toggle") {
      const nid = Number(id);
      ui.etsyExpanded[nid] = !ui.etsyExpanded[nid];
      return render();
    }
    if (act === "etsy-select") {
      const nid = Number(id);
      ui.etsySelectedId = nid;
      const node = window.EtsyCatalog?.get(nid);
      if (node) {
        for (const pid of node.path_ids.slice(0, -1)) ui.etsyExpanded[pid] = true;
      }
      if (ui.route !== "#/hub/market/etsy-1688") location.hash = "#/hub/market/etsy-1688";
      return render();
    }
    if (act === "etsy-jump") {
      const nid = Number(id);
      ui.etsySelectedId = nid;
      ui.etsyExpanded[nid] = true;
      location.hash = "#/hub/market/etsy-1688";
      return;
    }
    if (act === "etsy-clear") {
      ui.etsySelectedId = null;
      return render();
    }
    if (act === "copy-brief") {
      const text = document.getElementById("etsy-brief")?.value || "";
      navigator.clipboard?.writeText(text).catch(() => {});
      return toast(text ? `已复制短指令（${text.length} 字）` : "没有可复制的指令");
    }
    if (act === "copy-text") {
      navigator.clipboard?.writeText(el.getAttribute("data-text") || "").catch(() => {});
      return toast("已复制草稿，请人工发送");
    }
    if (act === "import-open") {
      ui.importOpen = true;
      ui.importStep = 1;
      return render();
    }
    if (act === "import-close") {
      resetImportWizard();
      ui.importOpen = false;
      return render();
    }
    if (act === "import-queue-clear") {
      pendingImportFiles = [];
      ui.importQueueTick += 1;
      return render();
    }
    if (act === "import-queue-remove") {
      const idx = Number(el.getAttribute("data-idx"));
      if (Number.isFinite(idx) && idx >= 0 && idx < pendingImportFiles.length) {
        pendingImportFiles.splice(idx, 1);
        ui.importQueueTick += 1;
      }
      return render();
    }
    if (act === "import-queue-start") {
      if (!pendingImportFiles.length) return toast("请先添加表格文件");
      const files = pendingImportFiles.slice();
      return beginImportFromFiles(files).then((ok) => {
        if (ok) {
          pendingImportFiles = [];
          ui.importQueueTick += 1;
        }
      });
    }
    if (act === "import-parse-paste") return beginImportFromPaste();
    if (act === "import-step") {
      const step = Number(el.getAttribute("data-step") || "1");
      ui.importStep = step;
      return render();
    }
    if (act === "import-build-preview") return buildImportPreview();
    if (act === "import-select-all") {
      ui.importDrafts.forEach((d) => {
        d.selected = d.check_status !== "不可导入";
      });
      return render();
    }
    if (act === "import-commit") {
      if (ui.importBusy) return toast("正在写入，请稍候…");
      commitImportBatch();
      return;
    }
    if (act === "toggle-filters") {
      ui.filtersOpen = !ui.filtersOpen;
      return render();
    }
    if (act === "supply-page") {
      const page = Number(el.getAttribute("data-page") || "1");
      if (Number.isFinite(page) && page >= 1) ui.supplyPage = Math.floor(page);
      return render();
    }
    if (act === "sync-catalog-pro") {
      if (!window.CatalogPro || typeof window.CatalogPro.importFromHubSupply !== "function") {
        return toast("Catalog Pro 未加载");
      }
      if (!state.supply.length) return toast("产品总库为空");
      try {
        const sync = window.CatalogPro.importFromHubSupply(state.supply, { silent: true });
        audit("同步 Catalog Pro", `新增 ${sync.added} · 跳过 ${sync.skipped} · 画册共 ${sync.total}`);
        save();
        return toast(`已同步到 Catalog Pro：新增 ${sync.added}，跳过 ${sync.skipped}，画册共 ${sync.total}`);
      } catch (err) {
        console.error(err);
        return toast("同步 Catalog Pro 失败");
      }
    }
    if (act === "parse-intake") return parseIntake(ui.intakePaste || document.getElementById("intake-paste")?.value || "");
    if (act === "intake-import") {
      const row = state.intakeRows.find((r) => r.id === id);
      if (!row) return;
      if (row.fit === "不推荐") return toast("不推荐项不写入正式产品");
      state.products.push(
        product(uid("prd"), row.offer_id, row.title, row.title, row.l3 || "未归类", row.craft, "待核实", row.price, row.price, row.shop),
      );
      audit("目录写入核实", row.title);
      save();
      return toast("已写入产品核实");
    }
    if (act === "verify" || act === "approve" || act === "list") {
      const p = state.products.find((x) => x.id === id);
      if (!p) return;
      p.catalog_status = act === "verify" ? "已核实" : act === "approve" ? "已批准" : "已上架";
      audit("产品状态", `${p.name_cn} → ${p.catalog_status}`);
      save();
      return toast(`已标为${p.catalog_status}`);
    }
    if (act === "inq-status") {
      const q = state.inquiries.find((x) => x.id === id);
      if (q) q.status = "已发送";
      audit("询盘", "标为已发送（人工）");
      save();
      return toast("已记录为人工发送");
    }
    if (act === "make-ad") {
      const p = state.products.find((x) => x.id === id);
      if (!p) return;
      state.ads.unshift({
        id: uid("ad"),
        platform: "Facebook",
        headline: `${p.name_en} for your Etsy shop`,
        body: `Ready catalog piece in ${p.subcategory}. Ask for the seller catalog.`,
        cta: "Reply to request the catalog",
      });
      audit("广告草稿", p.name_cn);
      save();
      return toast("已生成 Facebook 草稿");
    }
    if (act === "make-etsy-ad") {
      state.ads.unshift({
        id: uid("ad"),
        platform: "Etsy",
        headline: "Curated supply catalog for Etsy sellers",
        body: "Handmade-friendly pieces, category grouped, shared after you ask.",
        cta: "人工发布",
      });
      audit("广告草稿", "Etsy 合作广告");
      save();
      return toast("已生成文案草稿");
    }
    if (act === "print") return window.print();
    if (act === "follow-done") {
      const f = state.followups.find((x) => x.id === id);
      if (f) f.status = "已完成";
      save();
      return toast("跟进已完成");
    }
    if (act === "confirm-class") {
      const p = state.products.find((x) => x.id === id);
      if (p && p.classification) p.classification.review_status = "已确认";
      audit("分类确认", p ? p.name_cn : id);
      save();
      return toast("分类已确认");
    }
    if (act === "assign") {
      const storeId = document.getElementById("assign-store")?.value || ui.assignStore;
      return assignProduct(id, storeId);
    }
    if (act === "transfer") {
      const storeId = document.getElementById("assign-store")?.value || ui.assignStore;
      if (!confirm("确认把该产品转移到所选店铺？")) return;
      return transferProduct(id, storeId);
    }
    if (act === "asset-seller") return markAssetSeller(id);
    if (act === "evidence-ok") {
      const e = state.evidence.find((x) => x.id === id);
      if (e) e.status = "已通过";
      save();
      return toast("证据已通过");
    }
    if (act === "export") {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "chinasupply-hub-backup.json";
      a.click();
      URL.revokeObjectURL(a.href);
      return toast("已导出备份");
    }
  }

  function onForm(ev) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const kind = form.getAttribute("data-form");
    const data = formData(form);
    if (kind === "supplier") state.suppliers.push({ id: uid("sup"), name: data.name, city: data.city || "", contact: "", note: data.note || "" });
    if (kind === "inquiry") state.inquiries.unshift({ id: uid("inq"), supplier: data.supplier, subject: data.subject, status: "草稿", body: data.body });
    if (kind === "quote") state.quotes.unshift({ id: uid("q"), product: data.product, supplier: data.supplier, unit: data.unit, moq: data.moq, lead: data.lead });
    if (kind === "cost") state.costs.unshift({ id: uid("c"), product: data.product, purchase: data.purchase, shipping: data.shipping, fee: data.fee, sell: data.sell });
    if (kind === "lead") state.leads.unshift({ id: uid("lead"), name: data.name, country: data.country, email: data.email, whatsapp: "", source: data.source, status: "新线索" });
    if (kind === "survey") {
      const customer = {
        id: uid("cus"),
        name: data.name,
        country: data.country,
        email: data.email,
        whatsapp: data.whatsapp || "",
        channel: data.whatsapp ? "whatsapp" : "email",
        note: data.note || "问卷登记",
      };
      state.customers.unshift(customer);
      state.leads.unshift({ id: uid("lead"), name: data.name, country: data.country, email: data.email, whatsapp: data.whatsapp || "", source: "合作问卷", status: "已登记" });
      audit("问卷登记", data.name);
      save();
      return toast("已登记并转入客户");
    }
    if (kind === "push") {
      if (!data.customer) return toast("请先登记客户");
      state.pushes.unshift({ id: uid("push"), customer: data.customer, channel: data.channel, status: "已人工发送", at: new Date().toISOString() });
    }
    if (kind === "follow") {
      if (!data.customer) return toast("请先登记客户");
      state.followups.unshift({ id: uid("fu"), customer: data.customer, note: data.note, status: "待跟进" });
    }
    if (kind === "market") state.markets.push({ market_id: uid("mkt"), name: data.name, l3: data.l3, positioning: data.positioning, audience: data.audience, review_status: "待审核" });
    if (kind === "store") {
      state.stores.push(store(uid("store"), data.name_en, data.name_zh, data.market_label || "", String(data.sections || "").split(/[、,，]/).map((s) => s.trim()).filter(Boolean)));
    }
    if (kind === "asset") {
      state.assets.unshift({
        asset_id: uid("asset"),
        product_id: data.product_id,
        filename: data.filename,
        category: data.category,
        license_status: data.license_status,
        status: "可内部参考",
        allow_reseller: data.allow_reseller === "yes",
        is_real_photo: data.category === "Real Product",
        is_ai_assisted: false,
      });
    }
    if (kind === "brand") {
      const s = state.stores.find((x) => x.store_id === data.store_id);
      if (s) Object.assign(s, data);
    }
    if (kind === "settings") state.settings = { operator: data.operator, note: data.note };
    if (kind === "evidence") state.evidence.unshift({ id: uid("ev"), title: data.title, note: data.note, status: "待审核" });
    if (kind === "competitor") state.competitors.unshift({ id: uid("cp"), name: data.name, category: data.category, note: data.note });
    if (kind === "opportunity") state.opportunities.unshift({ id: uid("op"), title: data.title, note: data.note });
    if (kind === "craft") state.crafts.unshift({ id: uid("cr"), name: data.name, note: data.note });
    audit("保存", kind);
    save();
    toast("已保存");
  }

  loadSidebarCollapsed();

  window.addEventListener("hashchange", () => {
    ui.menuOpen = false;
    render();
  });
  if (!location.hash) location.hash = "#/";
  (async () => {
    try {
      await hydrateSupplyStorage();
    } catch (err) {
      console.warn("supply hydrate failed", err);
    }
    render();
  })();
})();
