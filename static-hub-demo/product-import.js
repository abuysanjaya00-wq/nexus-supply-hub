(() => {
  /**
   * Product library import helpers (field aliases, mapping, quality checks).
   * Does not touch localStorage; Hub app.js owns persistence.
   */
  const TARGET_FIELDS = [
    { key: "product_name", label: "产品名称", required: true },
    { key: "image", label: "产品主图", required: false },
    { key: "detail_images", label: "详情图片", required: false },
    { key: "product_url", label: "商品链接", required: false },
    { key: "supplier_name", label: "供应商名称", required: false },
    { key: "supplier_url", label: "供应商链接", required: false },
    { key: "price", label: "采购价格", required: false },
    { key: "category", label: "产品类目", required: false },
    { key: "craft", label: "工艺", required: false },
    { key: "material", label: "材质", required: false },
    { key: "specs", label: "规格", required: false },
    { key: "moq", label: "起订量", required: false },
    { key: "sales", label: "销量", required: false },
    { key: "ship_from", label: "发货地", required: false },
    { key: "weight", label: "重量", required: false },
    { key: "package_size", label: "包装尺寸", required: false },
    { key: "dropship", label: "一件代发", required: false },
    { key: "customization", label: "定制能力", required: false },
    { key: "sku", label: "货号/SKU", required: false },
    { key: "_skip", label: "（跳过此列）", required: false },
  ];

  const ALIASES = {
    product_name: [
      "产品名称", "商品名称", "商品标题", "产品标题", "标题", "名称", "品名",
      "product name", "product_name", "title", "name", "item name",
    ],
    image: [
      "产品主图", "主图", "商品图片", "图片", "图片地址", "图片链接", "主图链接",
      "image", "image url", "img", "pic", "photo", "picture", "main image",
    ],
    detail_images: [
      "详情图片", "详情图", "图片列表", "附图", "detail images", "detail image",
      "gallery", "images", "image list",
    ],
    product_url: [
      "1688链接", "商品链接", "产品链接", "宝贝链接", "采购链接", "货源链接", "详情链接",
      "product link", "product url", "url", "link", "item url",
    ],
    supplier_name: [
      "供应商名称", "供应商", "商家名称", "店铺名称", "店铺", "厂家", "商家",
      "supplier", "shop", "vendor", "store", "seller",
    ],
    supplier_url: [
      "供应商链接", "店铺链接", "商家链接", "supplier url", "shop url", "store url", "vendor url",
    ],
    price: [
      "采购价格", "价格", "批发价", "起批价", "代发价", "拿货价", "成本价", "进价", "单价", "售价",
      "price", "wholesale price", "cost", "unit price",
    ],
    category: [
      "产品类目", "类目", "分类", "一级类目", "二级类目", "category", "categories",
    ],
    craft: ["工艺", "生产工艺", "craft", "process", "technique"],
    material: ["材质", "材料", "material", "materials"],
    specs: ["规格", "尺寸", "颜色", "规格尺寸", "size", "color", "colour", "spec", "specs", "dimension"],
    moq: ["起订量", "起批量", "moq", "min order", "minimum order"],
    sales: ["销量", "已售", "sales", "sold", "orders"],
    ship_from: ["发货地", "产地", "shipping from", "ship from", "origin", "location"],
    weight: ["重量", "净重", "毛重", "weight", "net weight"],
    package_size: ["包装尺寸", "包裹尺寸", "package size", "packing size", "package"],
    dropship: ["一件代发", "代发", "支持代发", "dropshipping", "dropship", "drop shipping"],
    customization: ["定制能力", "定制", "个性化", "customization", "custom", "personalization"],
    sku: ["货号", "sku", "商品id", "产品id", "offer", "offer id", "item id"],
  };

  function normHeader(h) {
    return String(h ?? "")
      .trim()
      .toLowerCase()
      .replace(/[\s_\-：:（）()【】\[\]]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchField(header) {
    const n = normHeader(header);
    if (!n) return null;
    let best = null;
    let bestScore = 0;
    for (const [key, aliases] of Object.entries(ALIASES)) {
      for (const alias of aliases) {
        const a = normHeader(alias);
        if (!a) continue;
        let score = 0;
        if (n === a) score = 100;
        else if (n.includes(a) || a.includes(n)) score = 70 + Math.min(a.length, 20);
        if (score > bestScore) {
          bestScore = score;
          best = key;
        }
      }
    }
    return bestScore >= 70 ? best : null;
  }

  function autoMapHeaders(headers) {
    const used = new Set();
    const mapping = {};
    const unmatched = [];
    headers.forEach((h, i) => {
      const key = `c${i}`;
      const matched = matchField(h);
      if (matched && !used.has(matched)) {
        mapping[key] = matched;
        used.add(matched);
      } else {
        mapping[key] = "_skip";
        if (String(h ?? "").trim()) unmatched.push({ index: i, header: h, suggested: matched });
      }
    });
    return { mapping, unmatched, used: [...used] };
  }

  function cellText(v) {
    if (v == null) return "";
    return String(v).trim();
  }

  function parsePrice(raw) {
    if (raw == null || raw === "") return { value: null, raw: "" };
    if (typeof raw === "number") {
      return Number.isFinite(raw) ? { value: raw, raw: String(raw) } : { value: null, raw: String(raw) };
    }
    const s = String(raw).trim();
    const m = s.replace(/[¥$￥,，\s]/g, "").match(/-?\d+(?:\.\d+)?/);
    if (!m) return { value: null, raw: s };
    return { value: Number(m[0]), raw: s };
  }

  function extractUrl(raw) {
    if (!raw) return "";
    const s = String(raw).trim();
    if (!s) return "";
    if (/^data:image\//i.test(s)) return s;
    const m = s.match(/https?:\/\/[^\s"'<>]+/i);
    return m ? m[0].replace(/[),.;]+$/, "") : "";
  }

  function extractImg(raw) {
    if (!raw) return "";
    const s = String(raw).trim();
    if (!s) return "";
    if (/^data:image\//i.test(s)) return s;
    const m = s.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp|gif|avif|bmp)(?:\?[^\s"'<>]*)?/i);
    if (m) return m[0];
    return extractUrl(s);
  }

  function splitImageList(raw) {
    if (!raw) return [];
    return String(raw)
      .split(/[\n|;；,，\s]+/)
      .map(extractImg)
      .filter(Boolean);
  }

  function truthyFlag(raw) {
    const s = String(raw ?? "").trim().toLowerCase();
    if (!s) return "";
    if (/^(是|支持|有|yes|y|true|1|可|能)$/i.test(s)) return "是";
    if (/^(否|不支持|无|no|n|false|0|不能)$/i.test(s)) return "否";
    return s;
  }

  function matrixFromText(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((l) => l.replace(/\u00a0/g, " ").trimEnd())
      .filter((l) => l.trim());
    if (!lines.length) return [];
    const delim = lines[0].includes("\t")
      ? "\t"
      : lines[0].includes(",")
        ? ","
        : lines[0].includes(";")
          ? ";"
          : null;
    if (!delim) return lines.map((l) => [l.trim()]);
    return lines.map((line) => {
      if (delim === ",") {
        // simple CSV split respecting quotes
        const out = [];
        let cur = "";
        let q = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            if (q && line[i + 1] === '"') {
              cur += '"';
              i++;
            } else q = !q;
          } else if (ch === "," && !q) {
            out.push(cur.trim());
            cur = "";
          } else cur += ch;
        }
        out.push(cur.trim());
        return out;
      }
      return line.split(delim).map((c) => c.trim());
    });
  }

  function headersAndRows(matrix) {
    const cleaned = (matrix || [])
      .map((row) => (Array.isArray(row) ? row : [row]).map(cellText))
      .filter((cols) => cols.some((c) => c));
    if (!cleaned.length) return { headers: [], rows: [], hasHeader: false };
    const header = cleaned[0];
    const hasHeader = header.some((h) => matchField(h) || /名称|标题|价格|price|title|name|图片|image|类目|供应商|店铺/i.test(h));
    if (!hasHeader) {
      const synthetic = header.map((_, i) => `列${i + 1}`);
      return { headers: synthetic, rows: cleaned, hasHeader: false };
    }
    return { headers: header, rows: cleaned.slice(1), hasHeader: true };
  }

  function buildDrafts({ headers, rows, mapping, imagesByExcelRow, existingSupply }) {
    const existingLinks = new Map();
    (existingSupply || []).forEach((p) => {
      const link = extractUrl(p.link1688 || p.product_url || "");
      if (link) existingLinks.set(link.toLowerCase(), p);
      const combo = `${(p.shop || p.supplier_name || "").toLowerCase()}|${link.toLowerCase()}`;
      if (link) existingLinks.set(`combo:${combo}`, p);
    });

    const batchLinkSeen = new Map();
    const drafts = [];

    rows.forEach((cols, i) => {
      const raw = {};
      headers.forEach((h, hi) => {
        raw[h || `列${hi + 1}`] = cols[hi] ?? "";
      });

      const get = (field) => {
        const entry = Object.entries(mapping).find(([, v]) => v === field);
        if (!entry) return "";
        const idx = Number(entry[0].replace(/^c/, ""));
        return cols[idx] ?? "";
      };

      const excelRow = i + 1; // header at 0
      const name = cellText(get("product_name"));
      const priceParsed = parsePrice(get("price"));
      const productUrl = extractUrl(get("product_url"));
      let image = extractImg(get("image")) || (imagesByExcelRow && imagesByExcelRow[excelRow]) || "";
      const detailImages = splitImageList(get("detail_images"));
      if (!image && detailImages.length) image = detailImages[0];

      const supplierName = cellText(get("supplier_name"));
      const supplierUrl = extractUrl(get("supplier_url"));
      const category = cellText(get("category"));
      const craft = cellText(get("craft"));
      const material = cellText(get("material"));
      const specs = cellText(get("specs"));
      const moq = cellText(get("moq"));
      const salesRaw = cellText(get("sales"));
      const sales = salesRaw ? Number(String(salesRaw).replace(/[^\d.]/g, "")) || 0 : 0;
      const shipFrom = cellText(get("ship_from"));
      const weight = cellText(get("weight"));
      const packageSize = cellText(get("package_size"));
      const dropship = truthyFlag(get("dropship"));
      const customization = truthyFlag(get("customization"));
      const sku = cellText(get("sku"));

      const unmappedRaw = {};
      Object.entries(mapping).forEach(([ck, field]) => {
        if (field !== "_skip") return;
        const idx = Number(ck.replace(/^c/, ""));
        const h = headers[idx] || ck;
        if (cellText(cols[idx])) unmappedRaw[h] = cols[idx];
      });

      const checks = [];
      if (!name) checks.push({ level: "error", code: "empty_name", message: "产品名称为空" });
      if (!productUrl) checks.push({ level: "warn", code: "empty_url", message: "商品链接为空" });
      if (priceParsed.value == null || !(priceParsed.value > 0)) {
        checks.push({ level: "warn", code: "bad_price", message: "采购价格无效或缺失" });
      } else if (priceParsed.value > 50000 || priceParsed.value < 0.01) {
        checks.push({ level: "warn", code: "odd_price", message: "价格异常，请人工核实" });
      }
      if (!image) checks.push({ level: "warn", code: "missing_image", message: "产品图片缺失" });
      if (!supplierName) checks.push({ level: "warn", code: "missing_supplier", message: "供应商缺失" });
      if (!category) checks.push({ level: "warn", code: "missing_category", message: "类目缺失" });
      if (!dropship) checks.push({ level: "info", code: "dropship_pending", message: "一件代发待确认" });
      if (!customization) checks.push({ level: "info", code: "custom_pending", message: "定制能力待确认" });
      if (Object.keys(unmappedRaw).length) {
        checks.push({ level: "info", code: "unmapped_fields", message: `有 ${Object.keys(unmappedRaw).length} 个未映射列保留在原始数据` });
      }

      let dupOf = null;
      let dupHint = "";
      if (productUrl) {
        const key = productUrl.toLowerCase();
        if (existingLinks.has(key)) {
          dupOf = existingLinks.get(key);
          dupHint = "与总库已有商品链接重复";
          checks.push({ level: "error", code: "dup_existing", message: dupHint });
        } else if (batchLinkSeen.has(key)) {
          dupOf = batchLinkSeen.get(key);
          dupHint = "本批次内商品链接重复";
          checks.push({ level: "error", code: "dup_batch", message: dupHint });
        } else {
          batchLinkSeen.set(key, true);
        }
        const combo = `combo:${supplierName.toLowerCase()}|${key}`;
        if (!dupOf && existingLinks.has(combo)) {
          dupOf = existingLinks.get(combo);
          dupHint = "供应商+链接组合与总库重复";
          checks.push({ level: "warn", code: "dup_combo", message: dupHint });
        }
      }

      // soft name+image similarity hint only
      if (!dupOf && name && image) {
        const soft = (existingSupply || []).find(
          (p) =>
            (p.title || "").trim() === name &&
            (p.image || "") &&
            (p.image || "").slice(0, 80) === image.slice(0, 80),
        );
        if (soft) {
          checks.push({ level: "info", code: "similar_name_image", message: "名称与图片与已有产品相似（仅提示，不自动删除）" });
        }
      }

      const hasError = checks.some((c) => c.level === "error");
      const verifyBits = [];
      if (!image) verifyBits.push("待补充图片");
      if (!name || priceParsed.value == null) verifyBits.push("待核实");
      if (!dropship) verifyBits.push("代发待确认");
      if (!customization) verifyBits.push("定制待确认");
      const checkStatus = hasError
        ? "不可导入"
        : verifyBits.length
          ? verifyBits[0]
          : "可导入";

      drafts.push({
        draft_id: `draft-${i}-${Math.random().toString(36).slice(2, 7)}`,
        selected: !hasError,
        product_name: name,
        image,
        detail_images: detailImages,
        product_url: productUrl,
        supplier_name: supplierName,
        supplier_url: supplierUrl,
        price: priceParsed.value,
        price_raw: priceParsed.raw,
        category,
        craft,
        material,
        specs,
        moq,
        sales,
        ship_from: shipFrom,
        weight,
        package_size: packageSize,
        dropship: dropship || "待确认",
        customization: customization || "待确认",
        sku,
        raw,
        unmapped_raw: unmappedRaw,
        checks,
        check_status: checkStatus,
        image_status: image ? (/^data:image\//i.test(image) || /^https?:\/\//i.test(image) ? "有图" : "待核实") : "待补充",
        dup_of_product_id: dupOf ? dupOf.product_id || dupOf.id : "",
        dup_hint: dupHint,
        excel_row: excelRow,
      });
    });

    return drafts;
  }

  function summarizeDrafts(drafts) {
    const total = drafts.length;
    const selected = drafts.filter((d) => d.selected).length;
    const errors = drafts.filter((d) => d.checks.some((c) => c.level === "error")).length;
    const warns = drafts.filter((d) => d.checks.some((c) => c.level === "warn")).length;
    const withImage = drafts.filter((d) => d.image).length;
    return { total, selected, errors, warns, withImage };
  }

  window.ProductImport = {
    TARGET_FIELDS,
    ALIASES,
    matchField,
    autoMapHeaders,
    matrixFromText,
    headersAndRows,
    buildDrafts,
    summarizeDrafts,
    extractUrl,
    extractImg,
    parsePrice,
    cellText,
  };
})();
