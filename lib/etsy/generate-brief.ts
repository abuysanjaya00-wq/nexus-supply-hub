import { getEtsyNode } from "@/lib/etsy/catalog";
import {
  formatPricingBriefLine,
  getCategoryPricingGuide,
  type CategoryPriceOption,
} from "@/lib/etsy/category-pricing";
import type { EtsyCategoryNode } from "@/lib/etsy/types";

/** Soft cap for 1688采购助手 input — longer text often fails or hangs. */
export const BRIEF_MAX_CHARS = 220;

export type BriefResult =
  | {
      ok: true;
      text: string;
      keywords: string[];
      craft_directions: string[];
      blocked: false;
      char_count: number;
    }
  | {
      ok: true;
      text: string;
      keywords: string[];
      craft_directions: string[];
      blocked: true;
      block_reason: string;
      char_count: number;
    }
  | { ok: false; text: string; reason: string; char_count: number };

function trimChars(text: string, max = BRIEF_MAX_CHARS) {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1))}…`;
}

/** Prefer verified Chinese label; never keep “待核实：English”. */
function labelZh(node: EtsyCategoryNode): string {
  const raw = (node.name_zh || "").trim();
  if (!raw || raw.startsWith("待核实") || /待核实：/.test(raw)) {
    return node.name_en.trim();
  }
  return raw
    .replace(/（部分待核实）/g, "")
    .replace(/（待核实）/g, "")
    .trim();
}

function labelEn(node: EtsyCategoryNode): string {
  return node.name_en.trim();
}

/** Path labels from root → leaf, using each node's own name. */
function pathLabels(node: EtsyCategoryNode): { zh: string[]; en: string[] } {
  const zh: string[] = [];
  const en: string[] = [];
  for (const id of node.path_ids) {
    const n = getEtsyNode(id) ?? (id === node.id ? node : null);
    if (!n) continue;
    zh.push(labelZh(n));
    en.push(labelEn(n));
  }
  if (zh.length === 0) {
    zh.push(...node.path_en.map((s) => s));
    en.push(...node.path_en);
  }
  return { zh, en };
}

function uniqKeepOrder(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const t = item.replace(/\s+/g, " ").trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

function clipPhrase(s: string, max = 18): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  if (sp >= 8) return cut.slice(0, sp);
  return cut;
}

/**
 * Build search phrases ONLY from the selected category path/leaf.
 * No sibling/parent template products (acrylic cards must not appear for Clothing).
 */
function keywordsFromNode(
  node: EtsyCategoryNode,
  regenSeed: number,
): string[] {
  const { zh, en } = pathLabels(node);
  const leafZh = zh[zh.length - 1] || labelZh(node);
  const leafEn = en[en.length - 1] || labelEn(node);
  const parentZh = zh.length >= 2 ? zh[zh.length - 2] : "";
  const rootZh = zh[0] || "";
  const leafIsLatin = /^[A-Za-z0-9]/.test(leafZh);

  // Chinese path compound: 婚礼服装 / 婚礼服装连衣裙
  const pathPhraseZh = zh
    .slice(-3)
    .filter((p) => p && !/^[A-Za-z]/.test(p))
    .join("");

  // English path compound when ZH missing: "wedding clothing"
  const pathPhraseEn = en
    .slice(-3)
    .map((p) => p.toLowerCase())
    .join(" ");

  const candidates = leafIsLatin
    ? [
        pathPhraseEn,
        `${leafEn.toLowerCase()} wholesale`,
        en.length >= 2
          ? `${en[en.length - 2].toLowerCase()} ${leafEn.toLowerCase()}`
          : "",
        `${leafEn.toLowerCase()} bulk`,
      ]
    : [
        pathPhraseZh,
        parentZh && parentZh !== leafZh ? `${parentZh}${leafZh}` : "",
        `${leafZh}批发`,
        `${leafZh}定制`,
        `${leafZh}小批量`,
        rootZh && rootZh !== leafZh ? `${rootZh}${leafZh}` : "",
      ];

  const rotated = (() => {
    const base = uniqKeepOrder(candidates.filter(Boolean));
    if (base.length === 0) return [pathPhraseEn || `${leafEn} wholesale`];
    const i = regenSeed % base.length;
    return [...base.slice(i), ...base.slice(0, i)];
  })();

  return rotated.map((k) => clipPhrase(k, 18)).slice(0, 3);
}

/** Light craft hint from THIS leaf/path wording only — not from sibling rules. */
function craftsFromNode(node: EtsyCategoryNode): string[] {
  const blob = `${node.path_en.join(" ")} ${node.name_en} ${node.name_zh}`.toLowerCase();
  if (/cloth|dress|gown|suit|apparel|服装|裙|纱|衫/.test(blob)) {
    return ["车缝", "刺绣"];
  }
  if (/shoe|heel|靴|鞋/.test(blob)) return ["车缝", "粘合"];
  if (/jewel|ring|necklace|earring|首饰|戒|项链/.test(blob)) {
    return ["镶嵌", "电镀"];
  }
  if (/paper|invitation|card|请柬|纸|座位卡|菜单/.test(blob)) {
    return ["印刷", "烫金"];
  }
  if (/decor|sign|摆件|装饰|迎宾|桌卡/.test(blob)) {
    return ["激光切割", "UV打印"];
  }
  if (/bag|purse|包/.test(blob)) return ["车缝", "印花"];
  if (/accessories|头饰|配饰|胸花/.test(blob)) return ["手工组装", "滴胶"];
  return ["可定制"];
}

/**
 * Precise short 1688 prompt for the exact selected Etsy node.
 * Keywords are derived from that node's path/leaf only.
 */
export function generate1688Brief(
  node: EtsyCategoryNode,
  regenSeed = 0,
  priceOptionId?: CategoryPriceOption["id"],
): BriefResult {
  const { zh, en } = pathLabels(node);
  const leaf = zh[zh.length - 1] || labelZh(node);
  const pathShow = en.join(" > ");
  const pricing = getCategoryPricingGuide(node);

  if (node.suitability === "digital_non_physical") {
    const text = trimChars(`停：非实物类目「${leaf}」，不搜1688实物。`);
    return {
      ok: true,
      text,
      keywords: [],
      craft_directions: [],
      blocked: true,
      block_reason: node.suitability_note_zh,
      char_count: text.length,
    };
  }

  if (node.suitability === "restricted_dev") {
    const text = trimChars(`停：类目「${leaf}」暂不开发，不生成采购指令。`);
    return {
      ok: true,
      text,
      keywords: [],
      craft_directions: [],
      blocked: true,
      block_reason: node.suitability_note_zh,
      char_count: text.length,
    };
  }

  const keywords = keywordsFromNode(node, regenSeed);
  if (!keywords.length) {
    const text = trimChars(`类目「${leaf}」无法生成检索词，请换一个类目节点。`);
    return {
      ok: false,
      text,
      reason: "无法从类目生成检索词",
      char_count: text.length,
    };
  }

  const crafts = craftsFromNode(node);
  const vintage =
    node.suitability === "vintage_review" ? "注意Vintage来源；" : "";
  const leafHint = node.is_leaf ? "" : "尽量选末级类目再搜；";
  const priceLine = formatPricingBriefLine(pricing, priceOptionId);

  const text = trimChars(
    [
      `类：${pathShow}`,
      `搜：${keywords.join("；")}`,
      priceLine,
      `要：${vintage}${leafHint}只找「${leaf}」相关现货小批量可定制；${crafts.join("/")}；实拍清晰；适合跨境`,
      `回：图、名、链接、价、材质、MOQ（缺写未披露）`,
      `限：每词≤20款；只筛选，不询价不下单`,
    ].join("\n"),
  );

  return {
    ok: true,
    text,
    keywords,
    craft_directions: crafts,
    blocked: false,
    char_count: text.length,
  };
}
