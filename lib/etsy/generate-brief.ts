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

/**
 * Craft hints from leaf + parent wording.
 * Do NOT match bare root "Accessories" — that forced 滴胶 onto almost every
 * costume/accessory leaf (masks, wands, bags, etc.).
 */
function craftsFromNode(node: EtsyCategoryNode): string[] {
  const leaf = `${node.name_en} ${node.name_zh}`.toLowerCase();
  const parent = (node.path_en.at(-2) || "").toLowerCase();
  const focus = `${parent} ${leaf}`;
  const path = node.path_en.join(" ").toLowerCase();

  if (/mask|面具|prosthetic|prosthetics|义肢/.test(focus)) {
    return ["注塑", "喷涂"];
  }
  if (/wand|魔杖|weapon|weapons|武器|sword|刀|blade/.test(focus)) {
    return ["注塑", "喷涂"];
  }
  if (
    /tail|尾巴|horn|角|ear|ears|耳/.test(focus) &&
    /costume|cosplay|配件/.test(path)
  ) {
    return ["车缝", "手工组装"];
  }
  if (/facial hair|beard|mustache|须|胡须|wig|假发/.test(focus)) {
    return ["粘合", "手工组装"];
  }
  if (/candy bag|treat bag|袋|pouch|pack/.test(focus) && /costume|party|halloween/.test(path)) {
    return ["车缝", "印花"];
  }
  if (/cloth|dress|gown|suit|apparel|服装|裙|纱|衫|costume clothing/.test(focus)) {
    return ["车缝", "刺绣"];
  }
  if (/shoe|heel|靴|鞋/.test(focus)) return ["车缝", "粘合"];
  if (/jewel|ring|necklace|earring|bracelet|首饰|戒|项链|手链/.test(focus)) {
    return ["镶嵌", "电镀"];
  }
  if (/paper|invitation|card|请柬|纸|座位卡|菜单/.test(focus)) {
    return ["印刷", "烫金"];
  }
  if (/decor|sign|摆件|迎宾|桌卡|wall art/.test(focus)) {
    return ["激光切割", "UV打印"];
  }
  if (/bag|purse|手包|托特/.test(focus)) return ["车缝", "印花"];
  // 滴胶 only when the leaf itself looks resin / hair / floral accessory
  if (
    /resin|epoxy|滴胶|brooch|胸花|boutonniere|hair pin|hair clip|发夹|发簪|headband|头饰|hair accessory/.test(
      focus,
    )
  ) {
    return ["手工组装", "滴胶"];
  }
  if (/keychain|钥匙扣|charm|吊坠挂件/.test(focus)) {
    return ["金属铸造", "电镀"];
  }
  return ["现货组装", "可定制"];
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
