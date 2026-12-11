import type { ProductCategoryTag } from "@/lib/hub/types";

export type EtsyFitLabel = "推荐" | "不推荐" | "待核实";

export type IntakeCandidate = {
  key: string;
  name_cn: string;
  name_en: string;
  category: ProductCategoryTag;
  source_1688_url: string;
  image_url: string;
  notes: string;
  format_hint: "csv" | "tsv" | "json" | "url_list" | "excel" | "pdf" | "pptx" | "unknown";
  /** Etsy 平台销售适合度（启发式，需人工复核） */
  recommend: EtsyFitLabel;
  reason: string;
};

const CATEGORIES: ProductCategoryTag[] = [
  "Wedding",
  "Home Decor",
  "Pet Memorial",
  "Jewelry",
  "Baby",
  "Wood Craft",
  "Other",
];

function guessCategory(text: string): ProductCategoryTag {
  const t = text.toLowerCase();
  if (/wedding|新娘|婚礼|bouquet|bridal/.test(t)) return "Wedding";
  if (/pet|dog|cat|memorial|宠物|纪念/.test(t)) return "Pet Memorial";
  if (/jewel|ring|necklace|耳环|首饰|bracelet/.test(t)) return "Jewelry";
  if (/baby|infant|新生儿|童装|kids|children/.test(t)) return "Baby";
  if (/wood|wooden|木质|雕刻|acrylic|亚克力/.test(t)) return "Wood Craft";
  if (/decor|home|家居|摆件|wall/.test(t)) return "Home Decor";
  return "Other";
}

/**
 * Heuristic Etsy fit: 推荐 = 适合上架合作的实物可复供款；
 * 不推荐 = 明显不合规/非实物/难履约；待核实 = 信息不足。
 */
export function scoreEtsyFit(row: {
  name: string;
  url: string;
  image: string;
  notes: string;
}): { recommend: EtsyFitLabel; reason: string } {
  const blob = `${row.name} ${row.notes}`.toLowerCase();

  if (
    /digital download|instant download|nft|虚拟商品|纯电子|pdf pattern only|printable only/.test(
      blob,
    )
  ) {
    return { recommend: "不推荐", reason: "数字下载/非实物，不适合工厂供货上架 Etsy" };
  }
  if (/live plant|活体|鲜切花仅|perishable food|生鲜食品|酒类|酒精/.test(blob)) {
    return { recommend: "不推荐", reason: "易腐/活体/酒类，跨境履约与合规成本高" };
  }
  if (/prescription|医疗器械|药品|cbd|含烟|烟草/.test(blob)) {
    return { recommend: "不推荐", reason: "医疗/药品/管制类，平台与清关风险高" };
  }
  if (/real firearm|实弹|管制刀具|pepper spray/.test(blob)) {
    return { recommend: "不推荐", reason: "武器/管制品，Etsy 与物流均高风险" };
  }
  if (/vintage only|古董孤品|one of a kind only|仅孤品/.test(blob)) {
    return { recommend: "不推荐", reason: "孤品难稳定复供，不适合目录化合作" };
  }
  if (/品牌授权不明|counterfeit|高仿|盗版IP|disney官方以外未授权/.test(blob)) {
    return { recommend: "不推荐", reason: "疑似 IP/仿牌风险" };
  }

  const etsyFriendly =
    /custom|定制|personalized|engraved|激光|木|树脂|亚克力|ceramic|陶瓷|wedding|婚礼|gift|礼品|home decor|家居|jewelry|首饰|pet memorial|宠物纪念|baby|童|sign|牌|ornament|挂件|candle|香薰|textile|刺绣/.test(
      blob,
    );

  if (!row.url && !row.image && blob.length < 4) {
    return { recommend: "待核实", reason: "名称与证据过少，无法判断是否适合 Etsy" };
  }
  if (!row.url && !row.image) {
    return {
      recommend: "待核实",
      reason: "缺链接与图片；若确认为可定制实物，补证据后可改推荐",
    };
  }
  if (etsyFriendly) {
    return {
      recommend: "推荐",
      reason: "偏实物可定制/礼品向，较符合 Etsy 卖家合作目录",
    };
  }
  if (row.url.includes("1688.com") || row.url.includes("detail.1688")) {
    return {
      recommend: "推荐",
      reason: "有货源链接的实物候选，建议入库后人工核图与类目",
    };
  }
  if (row.image) {
    return {
      recommend: "待核实",
      reason: "有图但品类信号弱，建议人工确认是否适合 Etsy 上架",
    };
  }
  return { recommend: "待核实", reason: "信息不足，建议人工看样后再决定" };
}

/** @deprecated use scoreEtsyFit */
export function scoreRecommend(row: {
  name: string;
  url: string;
  image: string;
  notes: string;
}) {
  return scoreEtsyFit(row);
}

function splitTable(raw: string): string[][] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const delim = lines[0].includes("\t")
    ? "\t"
    : lines[0].includes(",")
      ? ","
      : null;
  if (!delim) return lines.map((l) => [l]);
  return lines.map((line) => {
    const cells: string[] = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        q = !q;
        continue;
      }
      if (!q && ch === delim) {
        cells.push(cur.trim());
        cur = "";
        continue;
      }
      cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  });
}

function looksLikeUrl(s: string) {
  return /^https?:\/\//i.test(s.trim());
}

function toCandidate(
  partial: Omit<IntakeCandidate, "recommend" | "reason" | "category"> & {
    category?: ProductCategoryTag;
  },
): IntakeCandidate {
  const category =
    partial.category ||
    guessCategory(`${partial.name_cn} ${partial.notes} ${partial.name_en}`);
  const scored = scoreEtsyFit({
    name: partial.name_cn,
    url: partial.source_1688_url,
    image: partial.image_url,
    notes: `${partial.notes} ${partial.name_en}`,
  });
  return { ...partial, category, ...scored };
}

/**
 * Parse pasted catalog text (CSV/TSV/JSON array/URL list) into screened candidates.
 */
export function parseCatalogIntake(
  raw: string,
  formatHint: IntakeCandidate["format_hint"] = "unknown",
): IntakeCandidate[] {
  const text = raw.trim();
  if (!text) return [];

  if (text.startsWith("[")) {
    try {
      const arr = JSON.parse(text) as Array<Record<string, unknown>>;
      return arr.map((row, i) => {
        const name = String(
          row.name_cn || row.name || row.title || row.sku || `导入款${i + 1}`,
        );
        const url = String(
          row.source_1688_url || row.url || row.link || row.purchase_url || "",
        );
        const image = String(row.image_url || row.image || row.img || "");
        const notes = String(row.notes || row.format || row.pod || "");
        const category =
          CATEGORIES.find((c) => c === row.category) || undefined;
        return toCandidate({
          key: `json-${i}-${name.slice(0, 12)}`,
          name_cn: name,
          name_en: String(row.name_en || ""),
          category,
          source_1688_url: url,
          image_url: image,
          notes,
          format_hint: formatHint === "unknown" ? "json" : formatHint,
        });
      });
    } catch {
      /* fall through */
    }
  }

  const rows = splitTable(text);
  const urlOnly = rows.every(
    (r) => r.length === 1 && looksLikeUrl(r[0] || ""),
  );
  if (urlOnly) {
    return rows.map((r, i) =>
      toCandidate({
        key: `url-${i}`,
        name_cn: `货源候选 ${i + 1}`,
        name_en: "",
        source_1688_url: r[0],
        image_url: "",
        notes: "链接清单导入",
        format_hint: "url_list",
      }),
    );
  }

  const header = rows[0]?.map((h) => h.toLowerCase()) ?? [];
  const hasHeader = header.some((h) =>
    /name|名称|title|sku|url|link|image|类目|category|品名/.test(h),
  );
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const idx = (names: string[]) =>
    header.findIndex((h) => names.some((n) => h.includes(n)));

  const iName = hasHeader
    ? Math.max(0, idx(["name_cn", "name", "title", "名称", "品名", "产品"]))
    : 0;
  const iEn = hasHeader ? idx(["name_en", "english", "英文"]) : -1;
  const iUrl = hasHeader
    ? idx(["1688", "url", "link", "采购", "链接"])
    : Math.min(1, (rows[0]?.length ?? 1) - 1);
  const iImg = hasHeader ? idx(["image", "img", "图片", "图"]) : -1;
  const iCat = hasHeader ? idx(["category", "类目"]) : -1;
  const iNotes = hasHeader
    ? idx(["note", "备注", "pod", "format", "格式", "描述", "desc"])
    : -1;

  const delimHint: IntakeCandidate["format_hint"] =
    formatHint !== "unknown"
      ? formatHint
      : text.includes("\t")
        ? "tsv"
        : "csv";

  return dataRows
    .filter((r) => r.some((c) => c.trim()))
    .map((r, i) => {
      const name = (r[iName] || `导入款${i + 1}`).trim();
      const url = (iUrl >= 0 ? r[iUrl] : "").trim();
      const image = (iImg >= 0 ? r[iImg] : "").trim();
      const notes = (iNotes >= 0 ? r[iNotes] : "").trim();
      const catRaw = (iCat >= 0 ? r[iCat] : "").trim();
      const category = CATEGORIES.find(
        (c) => c.toLowerCase() === catRaw.toLowerCase(),
      );
      return toCandidate({
        key: `row-${i}-${name.slice(0, 12)}`,
        name_cn: name,
        name_en: (iEn >= 0 ? r[iEn] : "").trim(),
        category,
        source_1688_url: looksLikeUrl(url) ? url : "",
        image_url: looksLikeUrl(image) ? image : image,
        notes: notes || (looksLikeUrl(url) ? "" : url),
        format_hint: delimHint,
      });
    });
}

/** Turn free-form extracted PDF/PPT text into rough line candidates. */
export function parseLooseCatalogText(
  raw: string,
  formatHint: IntakeCandidate["format_hint"],
): IntakeCandidate[] {
  const structured = parseCatalogIntake(raw, formatHint);
  if (structured.length >= 3) return structured;

  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 2 && l.length <= 120)
    .filter((l) => !/^(page|slide|版权|confidential)\b/i.test(l));

  const uniq: string[] = [];
  for (const line of lines) {
    if (uniq.some((u) => u === line)) continue;
    if (/^https?:\/\//i.test(line)) continue;
    uniq.push(line);
    if (uniq.length >= 80) break;
  }

  if (uniq.length < 2) return structured;

  return uniq.map((name, i) =>
    toCandidate({
      key: `loose-${formatHint}-${i}`,
      name_cn: name,
      name_en: "",
      source_1688_url: "",
      image_url: "",
      notes: `从${formatHint}文本抽行`,
      format_hint: formatHint,
    }),
  );
}
