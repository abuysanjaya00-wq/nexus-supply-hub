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

type Rule = {
  match: (path: string[], name: string) => boolean;
  /** Short search phrases only (prefer ≤12 Chinese chars each). */
  keywords: string[];
  crafts: string[];
};

const RULES: Rule[] = [
  {
    match: (p, n) =>
      p[0] === "Jewelry" || /necklace|earring|bracelet|ring|pendant/i.test(n),
    keywords: ["定制项链吊坠", "925银耳钉", "树脂干花首饰", "木质手链"],
    crafts: ["镶嵌", "雕刻", "电镀"],
  },
  {
    match: (p, n) =>
      p[0] === "Weddings" || /wedding|bridal|boutonni/i.test(n + p.join(" ")),
    keywords: ["婚礼迎宾牌", "亚克力桌卡", "木质婚礼摆件", "婚礼回礼"],
    crafts: ["激光切割", "UV打印", "雕刻"],
  },
  {
    match: (p, n) =>
      /wall decor|wall hanging|home decor|signs?/i.test(n + " " + p.join(" ")) ||
      (p[0] === "Home & Living" && /decor|wall|sign/i.test(p.join(" "))),
    keywords: ["木质墙饰", "金属壁挂", "亚克力墙贴", "陶瓷摆件"],
    crafts: ["激光切割", "丝印", "烤漆"],
  },
  {
    match: (p) => p[0] === "Craft Supplies & Tools",
    keywords: ["DIY材料包", "激光空白件", "滴胶模具", "手工辅料"],
    crafts: ["切割", "分装", "印刷"],
  },
  {
    match: (p) => p[0] === "Pet Supplies",
    keywords: ["宠物身份牌", "宠物纪念摆件", "宠物服饰", "牵引配件"],
    crafts: ["激光刻字", "刺绣", "缝制"],
  },
  {
    match: (p) => p[0] === "Clothing",
    keywords: ["印花T恤", "刺绣卫衣", "空白衫OEM", "婴童服装"],
    crafts: ["印花", "刺绣", "热转印"],
  },
  {
    match: (p) => p[0] === "Bags & Purses",
    keywords: ["帆布托特包", "斜挎包定制", "化妆包OEM", "印花购物袋"],
    crafts: ["车缝", "印花", "刺绣"],
  },
  {
    match: (p) => p[0] === "Bath & Beauty",
    keywords: ["手工皂", "香薰蜡烛", "浴盐礼盒", "护肤空瓶"],
    crafts: ["灌装", "贴标", "组装"],
  },
  {
    match: (p) => p[0] === "Paper & Party Supplies",
    keywords: ["派对拉旗", "请柬印刷", "烫金贺卡", "礼品标签"],
    crafts: ["印刷", "烫金", "模切"],
  },
  {
    match: (p) => p[0] === "Toys & Games",
    keywords: ["木质益智玩具", "毛绒玩偶", "拼图定制", "积木套装"],
    crafts: ["CNC", "缝制", "印刷"],
  },
  {
    match: (p) => p[0] === "Shoes",
    keywords: ["手工皮鞋", "学步鞋OEM", "刺绣布鞋", "定制鞋垫"],
    crafts: ["车缝", "刺绣", "粘合"],
  },
  {
    match: (p) => p[0] === "Electronics & Accessories",
    keywords: ["手机壳UV打印", "耳机收纳包", "平板保护套", "线材配件"],
    crafts: ["注塑", "UV打印", "车缝"],
  },
  {
    match: (p) => p[0] === "Art & Collectibles",
    keywords: ["装饰画印刷", "树脂摆件", "金属小雕塑", "陶瓷花瓶"],
    crafts: ["印刷", "浇注", "烧制"],
  },
  {
    match: (p) => p[0] === "Accessories",
    keywords: ["发饰发箍", "钥匙扣吊牌", "丝巾印花", "胸针徽章"],
    crafts: ["冲压", "刺绣", "滴胶"],
  },
  {
    match: (p) => p[0] === "Books, Movies & Music",
    keywords: ["定制笔记本", "手账本印刷", "乐谱夹", "文创册"],
    crafts: ["印刷", "装订", "烫金"],
  },
];

function pickRule(node: EtsyCategoryNode): Rule | null {
  const path = node.path_en;
  const name = node.name_en;
  for (const rule of RULES) {
    if (rule.match(path, name)) return rule;
  }
  return null;
}

function rotate<T>(arr: T[], seed: number): T[] {
  if (arr.length === 0) return arr;
  const i = seed % arr.length;
  return [...arr.slice(i), ...arr.slice(0, i)];
}

function trimChars(text: string, max = BRIEF_MAX_CHARS) {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1))}…`;
}

function shortLeaf(node: EtsyCategoryNode) {
  const zh = node.name_zh.replace(/（部分待核实）/g, "").trim();
  if (zh && !zh.includes("待核实") && zh.length <= 16) return zh;
  return node.name_en.slice(0, 24);
}

/**
 * Ultra-short 1688采购助手 prompt.
 * Long instructions hang / cannot be pasted into 1688 — keep under BRIEF_MAX_CHARS.
 */
export function generate1688Brief(
  node: EtsyCategoryNode,
  regenSeed = 0,
): BriefResult {
  const leaf = shortLeaf(node);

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

  const rule = pickRule(node);
  if (!rule) {
    const text = trimChars(
      `类目「${leaf}」规则待补，请选更细末级类目后再生成。`,
    );
    return {
      ok: false,
      text,
      reason: "该类目采购规则待补充",
      char_count: text.length,
    };
  }

  const keywords = rotate(rule.keywords, regenSeed).slice(0, 3);
  // Keep leaf hint short — one compact phrase, not a long path dump
  if (keywords.length > 0 && leaf.length <= 12) {
    keywords[keywords.length - 1] = `${leaf}小批量`;
  }
  const crafts = rotate(rule.crafts, regenSeed + 1).slice(0, 2);
  const vintage =
    node.suitability === "vintage_review" ? "注意Vintage来源；" : "";

  // Compact single block — no multi-section essay
  const text = trimChars(
    [
      `搜：${keywords.join("；")}`,
      `要：${vintage}现货小批量可定制；${crafts.join("/")}；实拍清晰；适合跨境`,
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
