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
  /** Higher = preferred when multiple rules could match (leaf/product type > top department). */
  priority: number;
  match: (path: string[], name: string) => boolean;
  /** Short search phrases only (prefer ≤12 Chinese chars each). */
  keywords: string[];
  crafts: string[];
};

function pathHas(path: string[], ...needles: string[]) {
  const joined = path.join(" ").toLowerCase();
  return needles.some((n) => joined.includes(n.toLowerCase()));
}

const RULES: Rule[] = [
  // Product-type rules first (work under Weddings / Home / etc.)
  {
    priority: 80,
    match: (p, n) =>
      pathHas(p, "Jewelry") ||
      /necklace|earring|bracelet|ring|pendant|jewelry/i.test(n),
    keywords: ["定制项链吊坠", "925银耳钉", "婚礼首饰套装", "新娘手链"],
    crafts: ["镶嵌", "电镀", "雕刻"],
  },
  {
    priority: 90,
    match: (p, n) =>
      pathHas(p, "Weddings") &&
      (pathHas(p, "Clothing") ||
        /dress|gown|apparel|clothing|robe|suit/i.test(n)),
    keywords: ["新娘礼服", "婚礼伴娘裙", "定制婚纱", "婚礼披肩"],
    crafts: ["车缝", "刺绣", "印花"],
  },
  {
    priority: 80,
    match: (p, n) =>
      pathHas(p, "Clothing") ||
      /dress|gown|apparel|clothing|robe|suit/i.test(n),
    keywords: ["印花T恤", "刺绣卫衣", "空白衫OEM", "成衣小批量"],
    crafts: ["印花", "刺绣", "热转印"],
  },
  {
    priority: 90,
    match: (p, n) =>
      pathHas(p, "Weddings") &&
      (pathHas(p, "Shoes") || /shoe|heel|sandal|boot/i.test(n)),
    keywords: ["新娘婚鞋", "婚礼高跟鞋", "定制婚纱鞋", "伴娘鞋"],
    crafts: ["车缝", "粘合", "刺绣"],
  },
  {
    priority: 80,
    match: (p, n) =>
      pathHas(p, "Shoes") || /shoe|heel|sandal|boot/i.test(n),
    keywords: ["手工皮鞋", "学步鞋OEM", "刺绣布鞋", "定制鞋垫"],
    crafts: ["车缝", "刺绣", "粘合"],
  },
  {
    priority: 90,
    match: (p, n) =>
      pathHas(p, "Weddings") &&
      (pathHas(p, "Bags") || /purse|clutch|handbag|tote/i.test(n)),
    keywords: ["新娘手包", "婚礼晚宴包", "定制手拿包", "伴娘包"],
    crafts: ["车缝", "刺绣", "印花"],
  },
  {
    priority: 80,
    match: (p, n) =>
      pathHas(p, "Bags & Purses", "Bags") ||
      /purse|clutch|handbag|tote/i.test(n),
    keywords: ["帆布托特包", "斜挎包定制", "化妆包OEM", "印花购物袋"],
    crafts: ["车缝", "印花", "刺绣"],
  },
  {
    priority: 90,
    match: (p, n) =>
      pathHas(p, "Weddings") &&
      (pathHas(p, "Accessories") ||
        /hair piece|hair vine|tiara|boutonniere|garter|sash/i.test(n)),
    keywords: ["新娘头饰", "婚礼胸花", "发箍发簪", "婚礼腰带"],
    crafts: ["手工组装", "刺绣", "滴胶"],
  },
  {
    priority: 80,
    match: (p, n) =>
      pathHas(p, "Accessories") ||
      /hair piece|hair vine|tiara|boutonniere|garter|sash/i.test(n),
    keywords: ["发饰发箍", "钥匙扣吊牌", "丝巾印花", "胸针徽章"],
    crafts: ["冲压", "刺绣", "滴胶"],
  },
  {
    priority: 75,
    match: (p, n) =>
      pathHas(p, "Invitations", "Paper") ||
      /invitation|stationery|program|menu card|place card/i.test(
        n + " " + p.join(" "),
      ),
    keywords: ["婚礼请柬", "座位卡印刷", "菜单卡烫金", "婚礼贴纸"],
    crafts: ["印刷", "烫金", "模切"],
  },
  {
    priority: 70,
    match: (p, n) =>
      /wall decor|wall hanging|home decor|signs?/i.test(n + " " + p.join(" ")) ||
      (pathHas(p, "Home & Living") && /decor|wall|sign/i.test(p.join(" "))),
    keywords: ["木质墙饰", "金属壁挂", "亚克力墙贴", "陶瓷摆件"],
    crafts: ["激光切割", "丝印", "烤漆"],
  },
  {
    priority: 60,
    match: (p) => pathHas(p, "Craft Supplies"),
    keywords: ["DIY材料包", "激光空白件", "滴胶模具", "手工辅料"],
    crafts: ["切割", "分装", "印刷"],
  },
  {
    priority: 60,
    match: (p) => pathHas(p, "Pet Supplies"),
    keywords: ["宠物身份牌", "宠物纪念摆件", "宠物服饰", "牵引配件"],
    crafts: ["激光刻字", "刺绣", "缝制"],
  },
  {
    priority: 60,
    match: (p) => pathHas(p, "Bath & Beauty"),
    keywords: ["手工皂", "香薰蜡烛", "浴盐礼盒", "护肤空瓶"],
    crafts: ["灌装", "贴标", "组装"],
  },
  {
    priority: 60,
    match: (p) => pathHas(p, "Toys & Games"),
    keywords: ["木质益智玩具", "毛绒玩偶", "拼图定制", "积木套装"],
    crafts: ["CNC", "缝制", "印刷"],
  },
  {
    priority: 60,
    match: (p) => pathHas(p, "Electronics"),
    keywords: ["手机壳UV打印", "耳机收纳包", "平板保护套", "线材配件"],
    crafts: ["注塑", "UV打印", "车缝"],
  },
  {
    priority: 60,
    match: (p) => pathHas(p, "Art & Collectibles"),
    keywords: ["装饰画印刷", "树脂摆件", "金属小雕塑", "陶瓷花瓶"],
    crafts: ["印刷", "浇注", "烧制"],
  },
  {
    priority: 60,
    match: (p) => pathHas(p, "Books, Movies"),
    keywords: ["定制笔记本", "手账本印刷", "乐谱夹", "文创册"],
    crafts: ["印刷", "装订", "烫金"],
  },
  // Weddings department fallback — only when no product-type rule matched
  {
    priority: 20,
    match: (p, n) =>
      pathHas(p, "Weddings") || /wedding|bridal/i.test(n + p.join(" ")),
    keywords: ["婚礼迎宾牌", "亚克力桌卡", "木质婚礼摆件", "婚礼回礼"],
    crafts: ["激光切割", "UV打印", "雕刻"],
  },
  // Top-level Clothing (non-wedding) fallback already covered by Clothing rule via pathHas
];

function pickRule(node: EtsyCategoryNode): Rule | null {
  const path = node.path_en;
  const name = node.name_en;
  let best: Rule | null = null;
  for (const rule of RULES) {
    if (!rule.match(path, name)) continue;
    if (!best || rule.priority > best.priority) best = rule;
  }
  return best;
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
 * Matching prefers leaf product type (Clothing/Jewelry/…) over parent department (Weddings).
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

  // All keywords stay on the matched product type; optionally pin leaf as 1st term
  const keywords = rotate(rule.keywords, regenSeed).slice(0, 3);
  if (leaf && leaf !== "服装" && leaf.length <= 10) {
    keywords[0] = `${leaf}批发`;
  } else if (leaf === "服装" || /clothing/i.test(node.name_en)) {
    // Keep clothing-specific set; don't inject wedding-decor leaf noise
    keywords[0] = keywords[0] || "新娘礼服";
  }

  const crafts = rotate(rule.crafts, regenSeed + 1).slice(0, 2);
  const vintage =
    node.suitability === "vintage_review" ? "注意Vintage来源；" : "";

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
