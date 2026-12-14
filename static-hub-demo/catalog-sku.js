/* Internal SKU table + 店小秘 import workbook.
   Loaded before catalog-pro-app.js. Does not touch IndexedDB or other storage keys. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CatalogSku = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  /**
   * Header text copied from the user's 店小秘 template (row 1 only).
   * Fullwidth colon in the URL notes, halfwidth "(g)" on 申报重量,
   * and the space inside M-PID's parenthesis are part of the template.
   */
  var HEADERS = [
    "*SKU\n(必填)",
    "平台SKU",
    "识别码",
    "中文名称",
    "英文名称",
    "分类ID",
    "图片URL\n（必须以http://或https：//开头）",
    "商品净重\n（g）",
    "采购参考价\n（RMB）",
    "采购员\n（输入子账号姓名或名称）",
    "长（cm）",
    "宽（cm）",
    "高（cm）",
    "来源URL\n（必须以http://或https：//开头）",
    "备注",
    "英文报关名",
    "中文报关名",
    "申报重量\n(g)",
    "申报金额\n（USD）",
    "出口申报金额（USD）",
    "危险运输品",
    "材质",
    "用途",
    "海关编码",
    "开发员\n（输入子账号姓名或名称）",
    "销售方式",
    "销售员\n（输入子账号姓名或名称）",
    "M-PID\n（ 商家产品识别码）",
    "NS-PID\n（制造商产品识别码）",
    "S-PID\n（国际标准商品编码）",
  ];

  var COLUMN_KEYS = [
    "sku", "platformSku", "barcode", "nameZh", "nameEn", "categoryId", "imageUrl",
    "netWeightG", "purchasePriceRmb", "buyer", "lengthCm", "widthCm", "heightCm",
    "sourceUrl", "remark", "customsNameEn", "customsNameZh", "declareWeightG",
    "declareAmountUsd", "exportDeclareAmountUsd", "dangerous", "material", "usage",
    "hsCode", "developer", "saleMode", "salesperson", "mpid", "nspid", "spid",
  ];

  var NUMBER_KEYS = {
    netWeightG: true,
    purchasePriceRmb: true,
    lengthCm: true,
    widthCm: true,
    heightCm: true,
    declareWeightG: true,
    declareAmountUsd: true,
    exportDeclareAmountUsd: true,
    dangerous: true,
    saleMode: true,
  };

  var UI_LABELS = [
    "SKU*", "平台SKU", "识别码", "中文名称", "英文名称", "分类ID", "图片URL",
    "净重(g)", "采购参考价(RMB)", "采购员", "长(cm)", "宽(cm)", "高(cm)",
    "来源URL", "备注", "英文报关名", "中文报关名", "申报重量(g)", "申报金额(USD)",
    "出口申报(USD)", "危险运输品", "材质", "用途", "海关编码", "开发员", "销售方式",
    "销售员", "M-PID", "NS-PID", "S-PID",
  ];

  var UNFILLED_NOTE = "未能从目录自动填写、因此留空：分类ID（必须是店小秘里已经导出的分类编号）、平台SKU、识别码（原始条码）、英文/中文报关名、申报重量、申报金额、出口申报金额、海关编码、采购员、开发员、销售员、危险运输品、销售方式、用途、M-PID、NS-PID、S-PID。材质只有源数据里本来有材质时才填写。报关名称、申报重量、申报金额四项要同时有才会写入。";

  function emptyRow() {
    var row = { id: "", dirty: false };
    COLUMN_KEYS.forEach(function (key) { row[key] = ""; });
    return row;
  }

  function text(v) {
    if (v == null) return "";
    return String(v).trim();
  }

  function hasChinese(s) {
    return /[\u4e00-\u9fff]/.test(String(s || ""));
  }

  function roundSmart(n) {
    if (!isFinite(n)) return "";
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return r;
  }

  function asPositive(v) {
    if (v == null || v === "") return 0;
    if (typeof v === "number") return isFinite(v) && v > 0 ? v : 0;
    var s = String(v).replace(/[,，\s]/g, "");
    var m = s.match(/\d+(?:\.\d+)?/);
    if (!m) return 0;
    var n = parseFloat(m[0]);
    return isFinite(n) && n > 0 ? n : 0;
  }

  /** Catalog weights are kilograms. 店小秘 商品净重 is grams. */
  function kgToGrams(kg) {
    var n = typeof kg === "number" ? kg : asPositive(kg);
    if (!(n > 0)) return "";
    return roundSmart(n * 1000);
  }

  function parseWeightToKg(raw) {
    if (raw == null || raw === "") return 0;
    if (typeof raw === "number") return raw > 50 ? raw / 1000 : raw;
    var s = String(raw).trim().toLowerCase();
    var m = s.match(/(\d+(?:\.\d+)?)/);
    if (!m) return 0;
    var v = parseFloat(m[1]);
    if (!isFinite(v) || v <= 0) return 0;
    if (/g(?!\w)|克/.test(s) && !/kg|千克/.test(s)) return v / 1000;
    return v > 50 ? v / 1000 : v;
  }

  function httpUrl(raw) {
    var s = text(raw);
    if (!s) return "";
    if (s.indexOf("//") === 0) s = "https:" + s;
    if (!/^https?:\/\//i.test(s)) return "";
    return s;
  }

  function looksLikeDims(raw) {
    return /(\d+(?:\.\d+)?)\s*[*x×X]\s*(\d+(?:\.\d+)?)/.test(String(raw || ""));
  }

  function isUsdText(s) {
    return /(?:US\s*\$|USD|\$)/i.test(s) && !/[¥￥]|元/.test(s);
  }

  function isGenericPriceLabel(label) {
    return /^(价格|代发价|拿货价|成本价|进价|单价|售价|批发价|采购价|price|cost|dropship)$/i.test(text(label));
  }

  function cleanSpec(label) {
    return text(label).replace(/^[;；|,\s]+|[;；|,\s]+$/g, "").slice(0, 80);
  }

  function offer(spec, price, raw, sku) {
    var n = typeof price === "number" ? price : asPositive(price);
    if (!(n > 0)) return null;
    return {
      sku: text(sku),
      spec: cleanSpec(spec),
      priceRmb: roundSmart(n),
      priceRaw: raw == null ? String(n) : String(raw).trim(),
    };
  }

  function readJsonOffer(obj) {
    if (!obj || typeof obj !== "object") return null;
    var price = obj.price != null ? obj.price : (obj.priceRmb != null ? obj.priceRmb : obj.采购价);
    var spec = obj.spec || obj.name || obj.skuName || obj.color || obj.规格 || obj.颜色 || obj.variant || "";
    var sku = obj.sku || obj.skuCode || obj.货号 || "";
    return offer(spec, price, obj.priceRaw || price, sku);
  }

  function isRangeText(s) {
    return /[¥￥$]?\s*\d+(?:\.\d+)?\s*(?:元|rmb|RMB)?\s*[-~～—–至到]\s*[¥￥$]?\s*\d+(?:\.\d+)?/.test(String(s || ""));
  }

  function parseAttrGroups(textValue) {
    var chunks = String(textValue || "").split(/[|｜\n\r]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (chunks.length < 2 && String(textValue).indexOf("价格") === -1) return [];
    var groups = [];
    chunks.forEach(function (chunk) {
      var priceMatch = chunk.match(/(?:价格|单价|代发价|采购价)\s*[:：]\s*[¥￥]?\s*(\d+(?:\.\d+)?)/);
      if (!priceMatch) return;
      var attrs = [];
      var re = /(?:颜色分类|颜色|规格|尺码|款式|SKU名称|变体)\s*[:：]\s*([^;；|]+)/g;
      var m;
      while ((m = re.exec(chunk))) {
        var bit = cleanSpec(m[1]);
        if (bit && !isGenericPriceLabel(bit)) attrs.push(bit);
      }
      var row = offer(attrs.join(" / "), priceMatch[1], chunk, "");
      if (row) groups.push(row);
    });
    if (groups.length >= 2) return groups;
    if (groups.length === 1 && groups[0].spec) return groups;
    return [];
  }

  function parseLabeledParts(textValue) {
    var parts = String(textValue || "").split(/[;；|\n\r]+| \/ /).map(function (s) { return s.trim(); }).filter(Boolean);
    if (parts.length < 2 && !/[:：]/.test(textValue) && !/\s+\d/.test(textValue)) return [];
    var rows = [];
    parts.forEach(function (part) {
      if (!part || isRangeText(part)) return;
      var m = part.match(/^(.{1,60}?)[:：]\s*[¥￥]?\s*(\d+(?:\.\d+)?)\s*(?:元|rmb|RMB)?$/i);
      if (!m) m = part.match(/^(.{1,60}?)\s+[¥￥]\s*(\d+(?:\.\d+)?)\s*(?:元)?$/);
      if (!m) m = part.match(/^([\u4e00-\u9fffA-Za-z][^0-9]{0,40}?)\s+(\d+(?:\.\d+)?)\s*(?:元|rmb|RMB)?$/i);
      if (!m) return;
      var label = cleanSpec(m[1]);
      if (!label || isGenericPriceLabel(label) || /^\d/.test(label)) return;
      var row = offer(label, m[2], part, "");
      if (row) rows.push(row);
    });
    if (rows.length >= 2) return rows;
    if (rows.length === 1 && rows[0].spec) return rows;
    return [];
  }

  /**
   * Read a price cell.
   * Labeled variants become one offer each.
   * A bare range (12.5-28.8) is NOT split into fake variants.
   * A lone number is one price, not a variant list.
   */
  function parsePriceCell(raw) {
    if (raw == null || raw === "") return { offers: [], range: null, usd: false };
    if (typeof raw === "number" && isFinite(raw)) {
      var single = offer("", raw, String(raw), "");
      return { offers: single ? [single] : [], range: null, usd: false };
    }
    var value = String(raw).trim();
    if (!value) return { offers: [], range: null, usd: false };
    if (isUsdText(value)) return { offers: [], range: null, usd: true, text: value };

    if (value.charAt(0) === "[" || value.charAt(0) === "{") {
      try {
        var data = JSON.parse(value);
        var arr = Array.isArray(data) ? data : [data];
        var fromJson = arr.map(readJsonOffer).filter(Boolean);
        if (fromJson.length) return { offers: fromJson, range: null, usd: false };
      } catch (e) { /* not json */ }
    }

    var grouped = parseAttrGroups(value);
    if (grouped.length) return { offers: grouped, range: null, usd: false };
    var labeled = parseLabeledParts(value);
    if (labeled.length) return { offers: labeled, range: null, usd: false };

    if (isRangeText(value) || (extractPlainNumbers(value).length >= 2 && !/[:：]/.test(value))) {
      var nums = extractPlainNumbers(value);
      if (nums.length >= 2) {
        return {
          offers: [],
          range: {
            min: roundSmart(Math.min.apply(null, nums)),
            max: roundSmart(Math.max.apply(null, nums)),
            text: value,
          },
          usd: false,
          ambiguous: !isRangeText(value),
        };
      }
    }

    var one = extractPlainNumbers(value);
    if (one.length === 1) {
      var row = offer("", one[0], value, "");
      return { offers: row ? [row] : [], range: null, usd: false };
    }
    return { offers: [], range: null, usd: false, text: value };
  }

  function extractPlainNumbers(s) {
    var out = [];
    var re = /\d+(?:\.\d+)?/g;
    var src = String(s || "").replace(/[,，]/g, "");
    var m;
    while ((m = re.exec(src))) {
      var n = parseFloat(m[0]);
      if (isFinite(n)) out.push(n);
    }
    return out;
  }

  function mergeOfferLists(lists) {
    var out = [];
    var seen = {};
    (lists || []).forEach(function (list) {
      (list || []).forEach(function (rawOffer) {
        if (!rawOffer) return;
        var row = offer(rawOffer.spec || rawOffer.label || "", rawOffer.priceRmb != null ? rawOffer.priceRmb : rawOffer.price, rawOffer.priceRaw, rawOffer.sku);
        if (!row && text(rawOffer.sku || rawOffer.spec || rawOffer.label)) {
          row = {
            sku: text(rawOffer.sku),
            spec: cleanSpec(rawOffer.spec || rawOffer.label || ""),
            priceRmb: 0,
            priceRaw: text(rawOffer.priceRaw),
          };
        }
        if (!row) return;
        var key = [row.sku.toLowerCase(), row.spec.toLowerCase(), String(row.priceRmb)].join("\u0001");
        if (seen[key]) return;
        seen[key] = true;
        out.push(row);
      });
    });
    return out;
  }

  function distinctOffers(list) {
    return mergeOfferLists([list]);
  }

  function collectOffersForMerge(item) {
    if (!item) return [];
    if (item.priceDetail === "range") return [];
    if (Array.isArray(item.skuOffers) && item.skuOffers.length) return item.skuOffers.slice();
    var parsed = parsePriceCell(item.priceRaw || item.price_raw || "");
    if (parsed.usd) return [];
    if (parsed.range) return [];
    if (parsed.offers.length >= 2) return parsed.offers;
    if (parsed.offers.length === 1 && parsed.offers[0].spec) return parsed.offers;
    var price = asPositive(item.rawPrice);
    var spec = looksLikeDims(item.specText) ? "" : text(item.specText);
    var sku = text(item.skuCode || item.baby_id || "");
    if (!(price > 0) && !spec && !sku) return [];
    var row = {
      sku: sku,
      spec: spec,
      priceRmb: price > 0 ? roundSmart(price) : 0,
      priceRaw: text(item.priceRaw || item.price_raw) || (price > 0 ? String(price) : ""),
    };
    return [row];
  }

  /** Keep every distinct variant price when catalog dedupe collapses rows. */
  function mergeSkuMeta(keep, other) {
    if (!keep || !other) return keep;
    var offers = distinctOffers(collectOffersForMerge(keep).concat(collectOffersForMerge(other)));
    if (offers.length >= 2) {
      keep.skuOffers = offers;
      keep.priceDetail = "variants";
      if (offers.every(function (o) { return o.priceRmb > 0; })) delete keep.priceRange;
    }
    var keepRange = keep.priceDetail === "range" || keep.priceRange;
    var otherRange = other.priceDetail === "range" || other.priceRange;
    if ((keepRange || otherRange) && !(keep.skuOffers && keep.skuOffers.length >= 2)) {
      keep.priceDetail = "range";
      keep.priceRange = keep.priceRange || other.priceRange || null;
      if (!keep.priceRaw && other.priceRaw) keep.priceRaw = other.priceRaw;
    } else if (!keep.priceDetail && other.priceDetail && offers.length < 2) {
      keep.priceDetail = other.priceDetail;
    }
    if (!text(keep.skuCode) && text(other.skuCode)) keep.skuCode = other.skuCode;
    if (!text(keep.specText) && text(other.specText) && !looksLikeDims(other.specText)) keep.specText = other.specText;
    if (!text(keep.material) && text(other.material)) keep.material = other.material;
    if (!text(keep.priceRaw) && text(other.priceRaw)) keep.priceRaw = other.priceRaw;
    if (!text(keep.link1688) && text(other.link1688)) keep.link1688 = other.link1688;
    return keep;
  }

  function annotateCatalogItem(item, extra) {
    if (!item) return item;
    extra = extra || {};
    if (text(extra.skuCode)) item.skuCode = text(extra.skuCode);
    if (text(extra.specText) && !looksLikeDims(extra.specText)) item.specText = text(extra.specText).slice(0, 120);
    if (text(extra.material)) item.material = text(extra.material).slice(0, 80);
    if (extra.priceRaw != null) item.priceRaw = text(extra.priceRaw).slice(0, 500);
    else if (item.priceRaw == null) item.priceRaw = "";

    var parsed = parsePriceCell(item.priceRaw);
    if (parsed.usd) {
      item.priceDetail = "usd";
      delete item.skuOffers;
      delete item.priceRange;
      return item;
    }
    if (parsed.offers.length >= 2 || (parsed.offers.length === 1 && parsed.offers[0].spec)) {
      item.skuOffers = parsed.offers.map(function (o) {
        return {
          sku: o.sku || text(item.skuCode),
          spec: o.spec || (parsed.offers.length === 1 ? text(item.specText) : ""),
          priceRmb: o.priceRmb,
          priceRaw: o.priceRaw,
        };
      });
      item.priceDetail = parsed.offers.length >= 2 ? "variants" : "single";
      delete item.priceRange;
      return item;
    }
    if (parsed.range) {
      item.priceDetail = "range";
      item.priceRange = parsed.range;
      delete item.skuOffers;
      return item;
    }
    if (text(item.priceRaw) || asPositive(item.rawPrice) > 0) {
      item.priceDetail = "single";
      delete item.priceRange;
      if (!(item.skuOffers && item.skuOffers.length >= 2)) delete item.skuOffers;
    }
    return item;
  }

  function offerIdFromUrl(url) {
    var s = String(url || "");
    var m = s.match(/offer\/(\d{5,})/i) || s.match(/[?&]offerId=(\d{5,})/i);
    return m ? m[1] : "";
  }

  function sourceUrlsOf(item) {
    var list = [];
    function push(raw) {
      String(raw || "").split(/[\n\r]+/).forEach(function (line) {
        var u = httpUrl(line);
        if (!u) return;
        if (list.indexOf(u) === -1) list.push(u);
      });
    }
    push(item && item.link1688);
    push(item && item.product_url);
    push(item && item.sourceUrl);
    if (item && Array.isArray(item.sourceUrls)) item.sourceUrls.forEach(push);
    return list.slice(0, 5);
  }

  function gramsOf(item) {
    var kg = Number(item && item.weightKg);
    if (isFinite(kg) && kg > 0) return kgToGrams(kg);
    if (item && item.weight) {
      var parsed = parseWeightToKg(item.weight);
      if (parsed > 0) return kgToGrams(parsed);
    }
    return "";
  }

  function dimsOf(item) {
    var dims = item && item.dimsCm;
    if (!Array.isArray(dims) || dims.length < 3) return ["", "", ""];
    return dims.slice(0, 3).map(function (n) {
      var x = Number(n);
      return isFinite(x) && x > 0 ? roundSmart(x) : "";
    });
  }

  function namesOf(item) {
    var title = text(item && item.title);
    var zh = text(item && (item.titleZh || item.name_zh || item.nameZh));
    var nameZh = hasChinese(zh) ? zh : (hasChinese(title) ? title : "");
    var nameEn = title && !hasChinese(title) ? title : "";
    return { nameZh: nameZh.slice(0, 200), nameEn: nameEn.slice(0, 200) };
  }

  function dropshipUsdOnly(item) {
    if (!item) return false;
    if (asPositive(item.rawPrice) > 0) return false;
    var custom = item.customPrices || {};
    return asPositive(custom.dropship) > 0 || asPositive(item.drop) > 0;
  }

  function baseRow(item, index) {
    var row = emptyRow();
    var names = namesOf(item);
    var dims = dimsOf(item);
    var urls = sourceUrlsOf(item);
    var material = text(item && item.material);
    if (!material || material === "未标注") material = "";
    row.id = "sku-" + index;
    row.sourceIndex = index;
    row.nameZh = names.nameZh;
    row.nameEn = names.nameEn;
    row.imageUrl = httpUrl(item && item.src) || httpUrl(item && item.image);
    row.netWeightG = gramsOf(item);
    row.lengthCm = dims[0];
    row.widthCm = dims[1];
    row.heightCm = dims[2];
    row.sourceUrl = urls.join("\n");
    row.material = material;
    row._supplier = text(item && (item.supplier || item.supplier_name || item.shop));
    return row;
  }

  function remarkParts(parts) {
    var out = [];
    parts.forEach(function (p) {
      var s = text(p);
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out.join("；").slice(0, 500);
  }

  function assignSku(row, item, offerRow, siblingCount) {
    var own = text(offerRow && offerRow.sku) || (siblingCount === 1 ? text(item.skuCode || item.baby_id) : "");
    if (own && !/^pid[-_]/i.test(own)) {
      row.sku = own.slice(0, 80);
      row._skuFrom = "source";
      return;
    }
    var offerId = offerIdFromUrl(item && item.link1688);
    var spec = text(offerRow && offerRow.spec);
    if (siblingCount === 1 && offerId) {
      row.sku = offerId;
      row._skuFrom = "offerId";
      return;
    }
    if (siblingCount > 1 && offerId && spec) {
      row.sku = (offerId + "-" + spec).slice(0, 80);
      row._skuFrom = "offerIdSpec";
      return;
    }
    row.sku = "";
    row._skuFrom = "missing";
  }

  function purchaseOfOffer(offerRow) {
    if (offerRow && offerRow.priceRmb > 0) return offerRow.priceRmb;
    return "";
  }

  function legacySinglePrice(item) {
    var n = asPositive(item && item.rawPrice);
    return n > 0 ? roundSmart(n) : "";
  }

  function singleRmbFromRaw(item) {
    var parsed = parsePriceCell(item && (item.priceRaw || item.price_raw) || "");
    if (parsed.usd || parsed.range || parsed.offers.length !== 1) return "";
    return parsed.offers[0].priceRmb || "";
  }

  /**
   * One catalog product → one or more SKU rows.
   * Never invents variant names. A price range without names stays one row
   * and does not keep only the cheap end as 采购参考价.
   */
  function expandItem(item, index) {
    var stats = {
      withVariants: 0,
      variantRows: 0,
      singlePrice: 0,
      rangeOnly: 0,
      noVariantDetail: 0,
      missingSku: 0,
      skuFromOfferId: 0,
      unnamedMultiPrice: 0,
      noRmbPrice: 0,
      ignoredDropshipUsd: 0,
    };
    var rows = [];
    if (!item) return { rows: rows, stats: stats };

    var detail = item.priceDetail || "";
    var offers = Array.isArray(item.skuOffers) ? distinctOffers(item.skuOffers) : [];
    if (!detail) {
      var parsed = parsePriceCell(item.priceRaw || item.price_raw || "");
      if (parsed.usd) detail = "usd";
      else if (parsed.range) detail = "range";
      else if (parsed.offers.length >= 2) {
        detail = "variants";
        offers = parsed.offers;
      } else if (parsed.offers.length === 1 && parsed.offers[0].spec) {
        detail = "single";
        offers = parsed.offers;
      } else detail = "unknown";
    }
    if (detail === "variants" && offers.length < 2 && Array.isArray(item.skuOffers)) {
      offers = distinctOffers(item.skuOffers);
    }

    var catNote = text([item.categoryL1, item.categoryL2].filter(Boolean).join(" / "));
    var supplier = text(item.supplier || item.supplier_name || item.shop);
    if (supplier === "未标注供应链") supplier = "";

    function finish(offerRow, siblingCount, mode) {
      var row = baseRow(item, index);
      row.id = "sku-" + index + "-" + rows.length;
      assignSku(row, item, offerRow, siblingCount);
      var notes = [];
      if (supplier) notes.push("供应商 " + supplier);
      if (offerRow && offerRow.spec) notes.push("变体 " + offerRow.spec);
      if (catNote) notes.push("画册类目 " + catNote + "（不是店小秘分类ID）");
      if (mode === "range") {
        var rangeText = (item.priceRange && item.priceRange.text) || item.priceRaw || "";
        notes.push("源价格区间 " + rangeText + "，没有变体名称，未拆行，采购参考价留空");
        row.purchasePriceRmb = "";
        stats.rangeOnly += 1;
      } else if (mode === "variants") {
        row.purchasePriceRmb = purchaseOfOffer(offerRow);
        if (!(offerRow && offerRow.spec)) {
          notes.push("源数据有多个价格但没有变体名，已按价格拆行，未编造规格名");
          stats.unnamedMultiPrice += 1;
        }
        if (row.purchasePriceRmb === "") stats.noRmbPrice += 1;
      } else if (mode === "usd") {
        row.purchasePriceRmb = "";
        notes.push("源价格带美元符号，未当作人民币采购参考价");
        stats.ignoredDropshipUsd += 1;
      } else if (mode === "unknown") {
        var unknownPrice = legacySinglePrice(item);
        if (unknownPrice === "") unknownPrice = singleRmbFromRaw(item);
        if (unknownPrice === "" && dropshipUsdOnly(item)) {
          row.purchasePriceRmb = "";
          notes.push("目录只有美元 Dropship 价，未写入采购参考价");
          stats.ignoredDropshipUsd += 1;
        } else {
          row.purchasePriceRmb = unknownPrice;
          notes.push("已保存的数据没有变体明细，未编造变体");
          stats.noVariantDetail += 1;
          if (row.purchasePriceRmb === "") stats.noRmbPrice += 1;
          else stats.singlePrice += 1;
        }
      } else {
        var price = purchaseOfOffer(offerRow);
        if (price === "") price = legacySinglePrice(item);
        if (price === "") price = singleRmbFromRaw(item);
        row.purchasePriceRmb = price;
        if (price === "" && dropshipUsdOnly(item)) {
          notes.push("目录只有美元 Dropship 价，未写入采购参考价");
          stats.ignoredDropshipUsd += 1;
        }
        if (price === "") stats.noRmbPrice += 1;
        else stats.singlePrice += 1;
        if (!item.priceRaw && !item.price_raw && detail !== "single") {
          notes.push("已保存的数据没有变体明细，未编造变体");
          stats.noVariantDetail += 1;
        }
      }
      row.remark = remarkParts(notes);
      if (!text(row.sku)) stats.missingSku += 1;
      else if (row._skuFrom === "offerId" || row._skuFrom === "offerIdSpec") stats.skuFromOfferId += 1;
      rows.push(row);
    }

    if (detail === "variants" && offers.length >= 2) {
      stats.withVariants += 1;
      offers.forEach(function (o) { finish(o, offers.length, "variants"); });
      stats.variantRows += offers.length;
    } else if (detail === "range" || (item.priceRange && item.priceRange.text && offers.length < 2)) {
      finish(null, 1, "range");
    } else if (detail === "usd") {
      finish(null, 1, "usd");
    } else if (detail === "unknown") {
      finish(offers[0] || null, 1, "unknown");
    } else {
      finish(offers[0] || null, 1, "single");
    }
    return { rows: rows, stats: stats };
  }

  function rowsFromCatalogItems(items) {
    var list = Array.isArray(items) ? items : [];
    var rows = [];
    var report = {
      products: 0,
      rows: 0,
      withVariants: 0,
      variantRows: 0,
      singlePrice: 0,
      rangeOnly: 0,
      noVariantDetail: 0,
      missingSku: 0,
      skuFromOfferId: 0,
      unnamedMultiPrice: 0,
      noRmbPrice: 0,
      ignoredDropshipUsd: 0,
    };
    list.forEach(function (item, index) {
      if (!item || !text(item.title || item.nameEn || item.nameZh)) return;
      report.products += 1;
      var expanded = expandItem(item, index);
      expanded.rows.forEach(function (row) { rows.push(row); });
      Object.keys(report).forEach(function (key) {
        if (key === "products" || key === "rows") return;
        report[key] += expanded.stats[key] || 0;
      });
    });
    report.rows = rows.length;
    report.unfilled = UNFILLED_NOTE;
    report.summary = formatReport(report);
    return { rows: rows, report: report };
  }

  function formatReport(report) {
    var lines = [];
    lines.push("已从 " + report.products + " 个目录商品生成 " + report.rows + " 行 SKU。");
    if (report.withVariants) {
      lines.push(report.withVariants + " 个商品带有多个变体或多种价格，拆成 " + report.variantRows + " 行，每个价格单独保留。");
    }
    if (report.unnamedMultiPrice) {
      lines.push(report.unnamedMultiPrice + " 行只有价格、没有变体名，已按价格拆开，没有编造颜色或规格。");
    }
    if (report.rangeOnly) {
      lines.push(report.rangeOnly + " 个商品只有价格区间、没有变体明细，未拆成多行；采购参考价留空，区间写在备注里。");
    }
    if (report.noVariantDetail) {
      lines.push(report.noVariantDetail + " 个商品的已保存数据里没有变体明细，只生成一行，没有编造变体。若 1688 原表有多个变体价，请重新导入后再生成。");
    }
    if (report.singlePrice) {
      lines.push(report.singlePrice + " 行写入了单一人民币采购/代发价。");
    }
    if (report.ignoredDropshipUsd) {
      lines.push(report.ignoredDropshipUsd + " 行没有可用的人民币采购价（目录上的美元 Dropship 价没有拿来当采购参考价）。");
    }
    if (report.skuFromOfferId) {
      lines.push(report.skuFromOfferId + " 行的 SKU 用了 1688 商品 ID（多个变体时加上规格），导出前请核对。");
    }
    if (report.missingSku) {
      lines.push(report.missingSku + " 行缺少 SKU。导出时会拦住，不会生成带空 SKU 的文件。");
    }
    lines.push("重量已从目录的千克换算成克。");
    lines.push(UNFILLED_NOTE);
    return lines.join("\n");
  }

  function cellNumber(value) {
    if (value == null || value === "") return null;
    if (typeof value === "number") return isFinite(value) ? value : NaN;
    var s = String(value).trim().replace(/[,，]/g, "");
    if (!s) return null;
    if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
    return Number(s);
  }

  function validateForExport(rows) {
    var list = Array.isArray(rows) ? rows : [];
    var errors = [];
    if (!list.length) {
      return { ok: false, message: "SKU 表是空的，没有可导出的行。", errors: [{ code: "empty" }] };
    }
    var seen = {};
    list.forEach(function (row, index) {
      var sku = text(row && row.sku);
      var line = index + 1;
      if (!sku) {
        errors.push({ index: index, code: "sku", message: "第 " + line + " 行缺少 SKU" });
      } else if (seen[sku]) {
        errors.push({ index: index, code: "sku-dup", message: "第 " + line + " 行 SKU「" + sku + "」与第 " + seen[sku] + " 行重复" });
      } else {
        seen[sku] = line;
      }
      var image = text(row && row.imageUrl);
      if (image && !httpUrl(image)) {
        errors.push({ index: index, code: "image", message: "第 " + line + " 行图片 URL 必须以 http:// 或 https:// 开头" });
      }
      var sourceLines = String(row && row.sourceUrl || "").split(/[\n\r]+/).map(text).filter(Boolean);
      if (sourceLines.length > 5) {
        errors.push({ index: index, code: "source", message: "第 " + line + " 行来源 URL 超过 5 条" });
      }
      sourceLines.forEach(function (lineUrl) {
        if (!httpUrl(lineUrl)) {
          errors.push({ index: index, code: "source", message: "第 " + line + " 行来源 URL 必须以 http:// 或 https:// 开头" });
        }
      });
      COLUMN_KEYS.forEach(function (key) {
        if (!NUMBER_KEYS[key]) return;
        var raw = row ? row[key] : "";
        if (raw == null || raw === "") return;
        var n = cellNumber(raw);
        if (!isFinite(n)) {
          errors.push({ index: index, code: "number", message: "第 " + line + " 行「" + key + "」必须是数字" });
        }
      });
      var customs = ["customsNameEn", "customsNameZh", "declareWeightG", "declareAmountUsd"];
      var filled = customs.filter(function (key) {
        return text(row && row[key]);
      });
      if (filled.length && filled.length < 4) {
        errors.push({
          index: index,
          code: "customs",
          message: "第 " + line + " 行报关名称、申报重量、申报金额需要四项一起填",
        });
      }
    });
    if (!errors.length) return { ok: true, message: "", errors: [], rows: list };
    var missing = errors.filter(function (e) { return e.code === "sku"; }).length;
    var head = missing
      ? "有 " + missing + " 行缺少 SKU，已停止导出，没有生成文件。"
      : "导出前还有需要修改的格子，已停止导出，没有生成文件。";
    var preview = errors.slice(0, 6).map(function (e) { return e.message; }).join("；");
    if (errors.length > 6) preview += "；另有 " + (errors.length - 6) + " 条";
    return { ok: false, message: head + preview, errors: errors, rows: list };
  }

  function xmlEscape(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function colName(index) {
    var n = index + 1;
    var name = "";
    while (n > 0) {
      var rem = (n - 1) % 26;
      name = String.fromCharCode(65 + rem) + name;
      n = Math.floor((n - 1) / 26);
    }
    return name;
  }

  function cellXml(ref, value, styleId) {
    var style = styleId ? " s=\"" + styleId + "\"" : "";
    if (value == null || value === "") return "";
    if (typeof value === "number" && isFinite(value)) {
      return "<c r=\"" + ref + "\"" + style + "><v>" + value + "</v></c>";
    }
    var str = String(value);
    return "<c r=\"" + ref + "\"" + style + " t=\"inlineStr\"><is><t xml:space=\"preserve\">" + xmlEscape(str) + "</t></is></c>";
  }

  function exportValue(row, key) {
    var raw = row ? row[key] : "";
    if (NUMBER_KEYS[key]) {
      if (raw == null || raw === "") return "";
      return cellNumber(raw);
    }
    if (key === "imageUrl") return httpUrl(raw) || "";
    if (key === "sourceUrl") {
      return String(raw || "").split(/[\n\r]+/).map(httpUrl).filter(Boolean).slice(0, 5).join("\n");
    }
    return raw == null ? "" : String(raw);
  }

  function sheetXml(rows) {
    var cols = "<cols>"
      + "<col min=\"1\" max=\"1\" width=\"18\" customWidth=\"1\"/>"
      + "<col min=\"2\" max=\"6\" width=\"22\" customWidth=\"1\"/>"
      + "<col min=\"7\" max=\"7\" width=\"28\" customWidth=\"1\"/>"
      + "<col min=\"8\" max=\"14\" width=\"16\" customWidth=\"1\"/>"
      + "<col min=\"15\" max=\"15\" width=\"28\" customWidth=\"1\"/>"
      + "<col min=\"16\" max=\"30\" width=\"16\" customWidth=\"1\"/>"
      + "</cols>";
    var headerCells = HEADERS.map(function (header, i) {
      var style = i === 0 ? 1 : 2;
      return cellXml(colName(i) + "1", header, style);
    }).join("");
    var body = "";
    rows.forEach(function (row, r) {
      var cells = "";
      COLUMN_KEYS.forEach(function (key, c) {
        cells += cellXml(colName(c) + (r + 2), exportValue(row, key), 0);
      });
      if (cells) body += "<row r=\"" + (r + 2) + "\">" + cells + "</row>";
    });
    return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
      + "<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">"
      + "<sheetViews><sheetView workbookViewId=\"0\"><pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/></sheetView></sheetViews>"
      + "<sheetFormatPr defaultRowHeight=\"18\"/>"
      + cols
      + "<sheetData>"
      + "<row r=\"1\" ht=\"70\" customHeight=\"1\">" + headerCells + "</row>"
      + body
      + "</sheetData>"
      + "</worksheet>";
  }

  function contentTypesXml() {
    return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
      + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
      + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
      + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
      + "<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>"
      + "<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>"
      + "<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>"
      + "</Types>";
  }

  function stylesXml() {
    return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
      + "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">"
      + "<fonts count=\"3\">"
      + "<font><sz val=\"11\"/><name val=\"Calibri\"/></font>"
      + "<font><sz val=\"14\"/><color rgb=\"FFFF0000\"/><name val=\"宋体\"/></font>"
      + "<font><sz val=\"11\"/><name val=\"宋体\"/></font>"
      + "</fonts>"
      + "<fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill></fills>"
      + "<borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders>"
      + "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>"
      + "<cellXfs count=\"3\">"
      + "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/>"
      + "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyAlignment=\"1\"><alignment wrapText=\"1\" vertical=\"center\"/></xf>"
      + "<xf numFmtId=\"0\" fontId=\"2\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyAlignment=\"1\"><alignment wrapText=\"1\" vertical=\"center\"/></xf>"
      + "</cellXfs>"
      + "</styleSheet>";
  }

  function loadJsZip() {
    if (typeof JSZip !== "undefined") return JSZip;
    if (typeof require === "function") return require("jszip");
    throw new Error("JSZip missing");
  }

  function buildXlsx(rows) {
    var check = validateForExport(rows);
    if (!check.ok) {
      var err = new Error(check.message || "SKU 导出未通过检查");
      err.validation = check;
      return Promise.reject(err);
    }
    var JSZipLib = loadJsZip();
    var zip = new JSZipLib();
    zip.file("[Content_Types].xml", contentTypesXml());
    zip.file("_rels/.rels", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
      + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
      + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>"
      + "</Relationships>");
    zip.file("xl/workbook.xml", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
      + "<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">"
      + "<sheets><sheet name=\"工作表1\" sheetId=\"1\" r:id=\"rId1\"/></sheets></workbook>");
    zip.file("xl/_rels/workbook.xml.rels", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
      + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
      + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/>"
      + "<Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>"
      + "</Relationships>");
    zip.file("xl/worksheets/sheet1.xml", sheetXml(check.rows));
    zip.file("xl/styles.xml", stylesXml());
    return zip.generateAsync({ type: "uint8array" });
  }

  return {
    HEADERS: HEADERS,
    COLUMN_KEYS: COLUMN_KEYS,
    UI_LABELS: UI_LABELS,
    NUMBER_KEYS: NUMBER_KEYS,
    UNFILLED_NOTE: UNFILLED_NOTE,
    emptyRow: emptyRow,
    parsePriceCell: parsePriceCell,
    kgToGrams: kgToGrams,
    parseWeightToKg: parseWeightToKg,
    mergeSkuMeta: mergeSkuMeta,
    mergeOfferLists: mergeOfferLists,
    annotateCatalogItem: annotateCatalogItem,
    rowsFromCatalogItems: rowsFromCatalogItems,
    validateForExport: validateForExport,
    buildXlsx: buildXlsx,
    httpUrl: httpUrl,
    looksLikeDims: looksLikeDims,
  };
});
