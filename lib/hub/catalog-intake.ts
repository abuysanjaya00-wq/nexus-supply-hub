import type { ProductCategoryTag } from "@/lib/hub/types";

export type IntakeCandidate = {
  key: string;
  name_cn: string;
  name_en: string;
  category: ProductCategoryTag;
  source_1688_url: string;
  image_url: string;
  notes: string;
  format_hint: "csv" | "tsv" | "json" | "url_list" | "unknown";
  /** Heuristic: whether ChinaSupply can likely fulfill */
  recommend: "可做" | "待核实" | "不建议";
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
  if (/wedding|新娘|婚礼|bouquet/.test(t)) return "Wedding";
  if (/pet|dog|cat|memorial|宠物|纪念/.test(t)) return "Pet Memorial";
  if (/jewel|ring|necklace|耳环|首饰/.test(t)) return "Jewelry";
  if (/baby|infant|新生儿|童/.test(t)) return "Baby";
  if (/wood|wooden|木质|雕刻/.test(t)) return "Wood Craft";
  if (/decor|home|家居|摆件/.test(t)) return "Home Decor";
  return "Other";
}

function scoreRecommend(row: {
  name: string;
  url: string;
  image: string;
  notes: string;
}): { recommend: IntakeCandidate["recommend"]; reason: string } {
  const blob = `${row.name} ${row.notes}`.toLowerCase();
  if (/digital download|instant download|nft|虚拟|纯电子/.test(blob)) {
    return { recommend: "不建议", reason: "偏数字下载/非实物，不适合工厂采购闭环" };
  }
  if (/vintage only|古董孤品/.test(blob)) {
    return { recommend: "不建议", reason: "Vintage 孤品难稳定复供" };
  }
  if (!row.url && !row.image) {
    return { recommend: "待核实", reason: "缺 1688 链接与图片，需补证据后再做" };
  }
  if (/custom|定制|engraved|激光|木|树脂|亚克力|ceramic|陶瓷/.test(blob)) {
    return { recommend: "可做", reason: "含常见可定制工艺关键词" };
  }
  if (row.url.includes("1688.com") || row.url.includes("detail.1688")) {
    return { recommend: "可做", reason: "已有 1688 链接，可进入询盘核实" };
  }
  return { recommend: "待核实", reason: "信息不足，建议人工看图后再决定" };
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
    // naive CSV split respecting simple quotes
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

/**
 * Parse pasted catalog text (CSV/TSV/JSON array/URL list) into screened candidates.
 * PPT/图片无法在浏览器可靠解析时，请先导出表格或粘贴链接清单。
 */
export function parseCatalogIntake(raw: string): IntakeCandidate[] {
  const text = raw.trim();
  if (!text) return [];

  // JSON array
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
          CATEGORIES.find((c) => c === row.category) ||
          guessCategory(`${name} ${notes}`);
        const scored = scoreRecommend({ name, url, image, notes });
        return {
          key: `json-${i}-${name.slice(0, 12)}`,
          name_cn: name,
          name_en: String(row.name_en || ""),
          category,
          source_1688_url: url,
          image_url: image,
          notes,
          format_hint: "json" as const,
          ...scored,
        };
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
    return rows.map((r, i) => {
      const url = r[0];
      const scored = scoreRecommend({
        name: `1688候选 ${i + 1}`,
        url,
        image: "",
        notes: "url_list",
      });
      return {
        key: `url-${i}`,
        name_cn: `1688候选 ${i + 1}`,
        name_en: "",
        category: "Other" as ProductCategoryTag,
        source_1688_url: url,
        image_url: "",
        notes: "链接清单导入",
        format_hint: "url_list" as const,
        ...scored,
      };
    });
  }

  // Detect header
  const header = rows[0]?.map((h) => h.toLowerCase()) ?? [];
  const hasHeader = header.some((h) =>
    /name|名称|title|sku|url|link|image|类目|category/.test(h),
  );
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const idx = (names: string[]) =>
    header.findIndex((h) => names.some((n) => h.includes(n)));

  const iName = hasHeader
    ? Math.max(0, idx(["name_cn", "name", "title", "名称", "品名"]))
    : 0;
  const iEn = hasHeader ? idx(["name_en", "english"]) : -1;
  const iUrl = hasHeader
    ? idx(["1688", "url", "link", "采购", "链接"])
    : Math.min(1, (rows[0]?.length ?? 1) - 1);
  const iImg = hasHeader ? idx(["image", "img", "图片", "图"]) : -1;
  const iCat = hasHeader ? idx(["category", "类目"]) : -1;
  const iNotes = hasHeader ? idx(["note", "备注", "pod", "format", "格式"]) : -1;

  const delimHint = text.includes("\t") ? "tsv" : "csv";

  return dataRows
    .filter((r) => r.some((c) => c.trim()))
    .map((r, i) => {
      const name = (r[iName] || `导入款${i + 1}`).trim();
      const url = (iUrl >= 0 ? r[iUrl] : "").trim();
      const image = (iImg >= 0 ? r[iImg] : "").trim();
      const notes = (iNotes >= 0 ? r[iNotes] : "").trim();
      const catRaw = (iCat >= 0 ? r[iCat] : "").trim();
      const category =
        CATEGORIES.find((c) => c.toLowerCase() === catRaw.toLowerCase()) ||
        guessCategory(`${name} ${notes}`);
      const scored = scoreRecommend({ name, url, image, notes });
      return {
        key: `row-${i}-${name.slice(0, 12)}`,
        name_cn: name,
        name_en: (iEn >= 0 ? r[iEn] : "").trim(),
        category,
        source_1688_url: url,
        image_url: image,
        notes,
        format_hint: delimHint as "csv" | "tsv",
        ...scored,
      };
    });
}
