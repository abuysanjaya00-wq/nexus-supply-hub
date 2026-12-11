import * as XLSX from "xlsx";
import {
  getAllEtsyNodes,
  getEtsyNode,
} from "@/lib/etsy/catalog";
import type { EtsyCategoryNode } from "@/lib/etsy/types";
import type {
  SupplyListProduct,
  EtsyShopTemplate,
  EtsyListingTemplate,
} from "@/lib/hub/types";

/** Minimum SKUs in one L3+craft bucket to suggest opening a shop. */
export const SHOP_READY_MIN = 8;

const HEADER_ALIASES: Record<string, string[]> = {
  seq: ["序号", "序号id", "no", "index"],
  title: ["商品标题", "标题", "品名", "产品名称", "name", "title"],
  offer_id: ["宝贝id", "商品id", "offerid", "offer_id", "id"],
  offer_url: ["宝贝链接", "商品链接", "链接", "url", "link"],
  image_url: ["图片地址", "主图", "图片", "image", "img"],
  price: ["价格", "售价", "单价", "price"],
  dropship_price: ["代发价", "批发价", "供货价", "dropship"],
  sales: ["销量", "总销量", "sales"],
  reviews: ["评论数", "评价数", "reviews"],
  monthly_orders: ["月成交笔数", "月成交", "月销量"],
  monthly_dropship: ["月代销", "代销量"],
  ship_time: ["发货时间", "发货", "交期"],
  listed_at: ["上架时间", "上架日期"],
  source_category: ["类目", "分类", "category"],
  tags: ["标签", "关键词", "tags", "tag"],
};

function normHeader(h: string) {
  return h
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-]/g, "");
}

function mapHeaderIndex(headers: string[]): Record<string, number> {
  const mapped: Record<string, number> = {};
  const normalized = headers.map(normHeader);
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const idx = normalized.findIndex((h) =>
      aliases.some((a) => h === normHeader(a) || h.includes(normHeader(a))),
    );
    if (idx >= 0) mapped[field] = idx;
  }
  return mapped;
}

function cell(row: string[], idx: number | undefined) {
  if (idx === undefined || idx < 0) return "";
  return String(row[idx] ?? "").trim();
}

function splitCsvLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes && ch === delim) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function detectDelim(headerLine: string) {
  const commas = (headerLine.match(/,/g) || []).length;
  const tabs = (headerLine.match(/\t/g) || []).length;
  const semis = (headerLine.match(/;/g) || []).length;
  if (tabs >= commas && tabs >= semis && tabs > 0) return "\t";
  if (semis > commas) return ";";
  return ",";
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s&>/-]/gu, " ")
    .split(/[\s/>&,-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

type CatIndex = {
  node: EtsyCategoryNode;
  tokens: string[];
  blob: string;
};

let catIndexCache: CatIndex[] | null = null;

/** Prefer finished-goods L3 niches over raw-material lookalikes. */
const PRODUCT_L3_HINTS: Array<{
  test: RegExp;
  pathIncludes: string[];
  boost: number;
}> = [
  {
    test: /席位卡|桌卡|place\s*card|座位卡/,
    pathIncludes: ["place cards"],
    boost: 40,
  },
  {
    test: /迎宾牌|欢迎牌|welcome\s*sign|桌号|table\s*number/,
    pathIncludes: ["table numbers", "signs", "wedding"],
    boost: 36,
  },
  {
    test: /冰箱贴|磁贴|refrigerator\s*magnet|fridge\s*magnet/,
    pathIncludes: ["refrigerator magnets", "magnets", "kitchen decor"],
    boost: 40,
  },
  {
    test: /钥匙扣|keychain|key\s*ring|钥匙链/,
    pathIncludes: ["keychains"],
    boost: 40,
  },
  {
    test: /蛋糕插牌|cake\s*topper|蛋糕装饰/,
    pathIncludes: ["cake toppers"],
    boost: 40,
  },
  {
    test: /挂件|ornament|圣诞挂|树挂/,
    pathIncludes: ["ornaments"],
    boost: 32,
  },
  {
    test: /婚礼|bridal|wedding/,
    pathIncludes: ["weddings"],
    boost: 12,
  },
  {
    test: /家居|home\s*decor|墙饰|wall\s*decor/,
    pathIncludes: ["home decor", "wall decor"],
    boost: 10,
  },
];

/** Map a deep match back to its level-3 ancestor. */
function toL3Node(node: EtsyCategoryNode): EtsyCategoryNode {
  if (node.level <= 3) return node;
  const l3Id = node.path_ids[2];
  return (l3Id != null ? getEtsyNode(l3Id) : undefined) ?? node;
}

function buildCatIndex(): CatIndex[] {
  if (catIndexCache) return catIndexCache;
  // Index L3+ leaves/nodes, then score against L3 buckets for browsing.
  const nodes = getAllEtsyNodes().filter(
    (n) => n.level >= 3 && n.suitability !== "digital_non_physical",
  );
  catIndexCache = nodes.map((node) => {
    const l3 = toL3Node(node);
    const zhClean = (node.name_zh || "").replace(/^待核实[：:]/, "");
    const pathZh = node.path_ids
      .map((id) => {
        const n = getEtsyNode(id);
        return (n?.name_zh || "").replace(/^待核实[：:]/, "");
      })
      .filter(Boolean);
    const blob = [
      ...node.path_en,
      node.name_en,
      zhClean,
      ...pathZh,
      ...l3.path_en,
      l3.name_en,
    ]
      .join(" ")
      .toLowerCase();
    return {
      node: l3,
      tokens: tokenize(blob),
      blob,
    };
  });
  return catIndexCache;
}

/** Infer primary craft from title / tags / 1688 category. */
export function inferCraft(blob: string): string {
  const t = blob.toLowerCase();
  if (/滴胶|树脂|resin|epoxy/.test(t)) return "滴胶树脂";
  if (/激光|laser|engraved|雕刻|镂空/.test(t)) return "激光切割";
  if (/uv打印|uv印刷|热转印|sublimation/.test(t)) return "UV/热转印";
  if (/刺绣|embroid/.test(t)) return "刺绣";
  if (/车缝|缝纫|sewn|棉麻|布艺|纺织/.test(t)) return "车缝布艺";
  if (/注塑|塑料|abs|pvc|亚克力板/.test(t) && !/亚克力/.test(t))
    return "注塑";
  if (/亚克力|acrylic/.test(t)) return "亚克力加工";
  if (/木|bamboo|木质|实木|pine|oak/.test(t)) return "木质工艺";
  if (/金属|合金|不锈钢|铜|铁|锌合|电镀|casting/.test(t)) return "金属铸造";
  if (/陶瓷|ceramic|瓷器/.test(t)) return "陶瓷";
  if (/蜡烛|香薰|soy wax|烛/.test(t)) return "蜡烛香薰";
  if (/首饰|项链|耳环|手链|戒指|jewel/.test(t)) return "首饰装配";
  if (/印刷|烫金|纸艺|请柬|卡片/.test(t)) return "纸品印刷";
  if (/手工组装|手工|handmade|diy配件/.test(t)) return "手工组装";
  return "现货组装";
}

export function mapToEtsyL3(input: {
  title: string;
  source_category: string;
  tags: string;
}): {
  etsy_l1_id: number | null;
  etsy_l2_id: number | null;
  etsy_l3_id: number | null;
  etsy_path_en: string[];
  etsy_path_zh: string[];
  confidence: SupplyListProduct["confidence"];
  score: number;
} {
  const index = buildCatIndex();
  const query = `${input.title} ${input.source_category} ${input.tags}`;
  const qTokens = tokenize(query);
  const qLower = query.toLowerCase();

  let best: CatIndex | null = null;
  let bestScore = 0;

  for (const entry of index) {
    let score = 0;
    for (const tok of qTokens) {
      if (entry.blob.includes(tok)) score += tok.length >= 4 ? 3 : 2;
    }
    // Strong boost when 1688 category phrase hits leaf/path
    if (input.source_category) {
      const cat = input.source_category.toLowerCase();
      if (entry.blob.includes(cat)) score += 12;
      for (const part of cat.split(/[/>\-]/)) {
        const p = part.trim();
        if (p.length >= 2 && entry.blob.includes(p)) score += 4;
      }
    }
    // Exact leaf name hit
    if (
      entry.node.name_en &&
      qLower.includes(entry.node.name_en.toLowerCase())
    ) {
      score += 10;
    }
    const zh = (entry.node.name_zh || "").replace(/^待核实[：:]/, "");
    if (zh && qLower.includes(zh.toLowerCase())) score += 10;

    // Penalize raw-material buckets when title looks like a finished SKU
    if (
      /raw materials|glue & adhesives/.test(entry.blob) &&
      /卡|牌|贴|扣|挂|饰|定制|gift|decor|sign|card|magnet|keychain/.test(
        qLower,
      )
    ) {
      score -= 18;
    }
    // Prefer finished Art painting "Acrylic" less when product is acrylic goods
    if (
      /painting/.test(entry.blob) &&
      /亚克力|acrylic/.test(qLower) &&
      /卡|牌|架|盒|摆|桌/.test(qLower)
    ) {
      score -= 20;
    }

    for (const hint of PRODUCT_L3_HINTS) {
      if (!hint.test.test(qLower)) continue;
      if (hint.pathIncludes.some((p) => entry.blob.includes(p))) {
        score += hint.boost;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (!best || bestScore < 4) {
    return {
      etsy_l1_id: null,
      etsy_l2_id: null,
      etsy_l3_id: null,
      etsy_path_en: [],
      etsy_path_zh: [],
      confidence: "low",
      score: bestScore,
    };
  }

  const path_ids = best.node.path_ids;
  const path_en = best.node.path_en;
  const path_zh = path_ids.map((id) => {
    const n = getEtsyNode(id);
    return (n?.name_zh || n?.name_en || "").replace(/^待核实[：:]/, "");
  });

  return {
    etsy_l1_id: path_ids[0] ?? null,
    etsy_l2_id: path_ids[1] ?? null,
    etsy_l3_id: path_ids[2] ?? best.node.id,
    etsy_path_en: path_en.slice(0, 3),
    etsy_path_zh: path_zh.slice(0, 3),
    confidence: bestScore >= 16 ? "high" : bestScore >= 8 ? "medium" : "low",
    score: bestScore,
  };
}

export function parseSupplyProductTable(
  raw: string,
  opts?: { shop_label?: string; batch_id?: string },
): SupplyListProduct[] {
  const text = raw.replace(/^\uFEFF/, "").trim();
  if (!text) return [];
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];

  const delim = detectDelim(lines[0]);
  const headers = splitCsvLine(lines[0], delim);
  const col = mapHeaderIndex(headers);
  if (col.title === undefined && col.offer_url === undefined) {
    // try first non-empty as title column 1
    if (headers.length < 2) return [];
  }

  const batch = opts?.batch_id || `batch-${Date.now().toString(36)}`;
  const shop = opts?.shop_label?.trim() || "未命名店铺";
  const now = new Date().toISOString();
  const out: SupplyListProduct[] = [];

  for (let i = 1; i < lines.length; i++) {
    const row = splitCsvLine(lines[i], delim);
    if (row.every((c) => !c.trim())) continue;
    const title =
      cell(row, col.title) ||
      cell(row, 1) ||
      `未命名商品${i}`;
    const source_category = cell(row, col.source_category);
    const tags = cell(row, col.tags);
    const mapped = mapToEtsyL3({ title, source_category, tags });
    const craft = inferCraft(`${title} ${source_category} ${tags}`);

    out.push({
      id: `spl-${batch}-${i}`,
      batch_id: batch,
      shop_label: shop,
      seq: cell(row, col.seq) || String(i),
      title,
      offer_id: cell(row, col.offer_id),
      offer_url: cell(row, col.offer_url),
      image_url: cell(row, col.image_url),
      price: cell(row, col.price),
      dropship_price: cell(row, col.dropship_price),
      sales: cell(row, col.sales),
      reviews: cell(row, col.reviews),
      monthly_orders: cell(row, col.monthly_orders),
      monthly_dropship: cell(row, col.monthly_dropship),
      ship_time: cell(row, col.ship_time),
      listed_at: cell(row, col.listed_at),
      source_category,
      tags,
      etsy_l1_id: mapped.etsy_l1_id,
      etsy_l2_id: mapped.etsy_l2_id,
      etsy_l3_id: mapped.etsy_l3_id,
      etsy_path_en: mapped.etsy_path_en,
      etsy_path_zh: mapped.etsy_path_zh,
      craft,
      confidence: mapped.confidence,
      imported_at: now,
    });
  }

  return out;
}

/** Parse first sheet of workbook ArrayBuffer into SupplyListProduct[]. */
export function parseSupplyProductWorkbook(
  buffer: ArrayBuffer,
  opts?: { shop_label?: string; batch_id?: string; filename?: string },
): SupplyListProduct[] {
  const wb = XLSX.read(buffer, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const sheet = wb.Sheets[sheetName];
  const csv = XLSX.utils.sheet_to_csv(sheet);
  return parseSupplyProductTable(csv, {
    shop_label: opts?.shop_label || opts?.filename || "导入店铺",
    batch_id: opts?.batch_id,
  });
}

function clipTag(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 20);
}

function uniqueTags(candidates: string[], fillers: string[]) {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const c of [...candidates, ...fillers]) {
    const tag = clipTag(c);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length === 13) break;
  }
  return tags;
}

function englishishTitle(product: SupplyListProduct): string {
  const leaf = product.etsy_path_en[2] || product.etsy_path_en[1] || "Handmade";
  const craftEn =
    product.craft === "滴胶树脂"
      ? "Resin"
      : product.craft === "激光切割"
        ? "Laser Cut"
        : product.craft === "亚克力加工"
          ? "Acrylic"
          : product.craft === "木质工艺"
            ? "Wood"
            : product.craft === "金属铸造"
              ? "Metal"
              : product.craft === "车缝布艺"
                ? "Textile"
                : product.craft === "首饰装配"
                  ? "Jewelry"
                  : "Handmade";
  const base = `${craftEn} ${leaf} — Gift Ready Wholesale Style`;
  return base.slice(0, 140);
}

function buildListing(product: SupplyListProduct): EtsyListingTemplate {
  const path = product.etsy_path_en.join(" > ") || "Uncategorized";
  const leaf = product.etsy_path_en[2] || "Handmade item";
  const title = englishishTitle(product);
  const description = [
    `${leaf} listing draft generated from your supply store catalog.`,
    "",
    `Source title: ${product.title}`,
    product.source_category ? `Source category: ${product.source_category}` : "",
    `Suggested craft: ${product.craft}`,
    product.dropship_price
      ? `Reference dropship price (CNY): ${product.dropship_price}`
      : product.price
        ? `Reference price (CNY): ${product.price}`
        : "",
    "",
    "Listing tips",
    "• Lead with lifestyle + detail photos (not only white-bg factory shots)",
    "• State size, material, customization, and processing time clearly",
    "• Keep title scene + material + gift intent; avoid keyword stuffing",
    "",
    "This is a shop-opening template for review — edit before publishing on Etsy.",
  ]
    .filter(Boolean)
    .join("\n");

  const tags = uniqueTags(
    [
      leaf,
      product.etsy_path_en[1] || "",
      product.craft,
      "handmade gift",
      "wholesale ready",
      ...(product.tags || "").split(/[,，/;|]/).slice(0, 6),
    ],
    [
      "etsy seller",
      "unique gift",
      "gift for her",
      "home accent",
      "wedding gift",
      "custom gift",
      "small business",
      "artisan made",
      "boho decor",
      "minimalist gift",
      "housewarming",
    ],
  );

  const materials = [product.craft, leaf].filter(Boolean).slice(0, 4);

  return {
    product_id: product.id,
    title,
    description,
    tags,
    materials,
    category_path: path,
    price_note: product.dropship_price || product.price || "",
    image_url: product.image_url,
    offer_url: product.offer_url,
  };
}

function shopNameFor(pathEn: string[], craft: string) {
  const leaf = pathEn[2] || pathEn[1] || "Studio";
  const craftBit =
    craft === "滴胶树脂"
      ? "Resin"
      : craft === "激光切割"
        ? "Laser"
        : craft === "木质工艺"
          ? "Wood"
          : craft === "亚克力加工"
            ? "Acrylic"
            : craft === "金属铸造"
              ? "Metal"
              : craft === "车缝布艺"
                ? "Textile"
                : "Craft";
  if (leaf.toLowerCase().includes(craftBit.toLowerCase())) {
    return `${leaf} Studio`.slice(0, 40);
  }
  return `${craftBit} ${leaf} Co.`.slice(0, 40);
}

/**
 * Group products by Etsy L3 + craft. Buckets with enough SKUs become
 * shop-ready templates with listing drafts.
 */
export function buildShopTemplates(
  products: SupplyListProduct[],
): EtsyShopTemplate[] {
  const groups = new Map<string, SupplyListProduct[]>();
  for (const p of products) {
    if (!p.etsy_l3_id) continue;
    const key = `${p.etsy_l3_id}::${p.craft}`;
    const list = groups.get(key);
    if (list) list.push(p);
    else groups.set(key, [p]);
  }

  const now = new Date().toISOString();
  const templates: EtsyShopTemplate[] = [];

  for (const [, items] of groups) {
    const sample = items[0];
    const pathEn = sample.etsy_path_en;
    const pathZh = sample.etsy_path_zh;
    const craft = sample.craft;
    const count = items.length;
    const ready = count >= SHOP_READY_MIN;
    const listings = items.slice(0, 40).map(buildListing);
    const name = shopNameFor(pathEn, craft);
    const tagline = `${pathEn[2] || pathEn[1] || "Handmade"} · ${craft} · ${count} SKUs`;
    const about = [
      `This shop template focuses on ${pathEn.join(" > ") || "mixed crafts"}.`,
      `Primary process: ${craft}. Catalog depth: ${count} SKUs from your supply import.`,
      ready
        ? `Ready to open: ${count} ≥ ${SHOP_READY_MIN} SKUs in one third-level Etsy niche with a shared craft language.`
        : `Not ready yet: need ${SHOP_READY_MIN - count} more SKUs in this L3 + craft bucket (current ${count}).`,
      "Use the listing drafts below as starting points — verify photos, size charts, and compliance before publishing.",
    ].join("\n");

    templates.push({
      id: `shop-${sample.etsy_l3_id}-${craft.replace(/\s+/g, "")}`,
      etsy_l3_id: sample.etsy_l3_id!,
      etsy_l1_id: sample.etsy_l1_id,
      etsy_l2_id: sample.etsy_l2_id,
      etsy_path_en: pathEn,
      etsy_path_zh: pathZh,
      craft,
      product_ids: items.map((p) => p.id),
      product_count: count,
      shop_name: name,
      shop_tagline: tagline,
      about,
      listing_templates: listings,
      ready,
      reason: ready
        ? `同类目同工艺已有 ${count} 款，适合作为垂直店铺起步模板`
        : `仅 ${count} 款（阈值 ${SHOP_READY_MIN}），可继续补货或合并相近类目`,
      created_at: now,
    });
  }

  return templates.sort((a, b) => {
    if (a.ready !== b.ready) return a.ready ? -1 : 1;
    return b.product_count - a.product_count;
  });
}

export type L3BucketSummary = {
  etsy_l3_id: number;
  path_en: string[];
  path_zh: string[];
  count: number;
  crafts: Record<string, number>;
  ready: boolean;
};

export function summarizeByL3(products: SupplyListProduct[]): L3BucketSummary[] {
  const map = new Map<number, L3BucketSummary>();
  for (const p of products) {
    if (!p.etsy_l3_id) continue;
    let row = map.get(p.etsy_l3_id);
    if (!row) {
      row = {
        etsy_l3_id: p.etsy_l3_id,
        path_en: p.etsy_path_en,
        path_zh: p.etsy_path_zh,
        count: 0,
        crafts: {},
        ready: false,
      };
      map.set(p.etsy_l3_id, row);
    }
    row.count += 1;
    row.crafts[p.craft] = (row.crafts[p.craft] || 0) + 1;
  }
  for (const row of map.values()) {
    row.ready = Object.values(row.crafts).some((n) => n >= SHOP_READY_MIN);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}
