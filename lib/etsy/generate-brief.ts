import type { EtsyCategoryNode } from "@/lib/etsy/types";

export type BriefResult =
  | {
      ok: true;
      text: string;
      keywords: string[];
      craft_directions: string[];
      blocked: false;
    }
  | {
      ok: true;
      text: string;
      keywords: string[];
      craft_directions: string[];
      blocked: true;
      block_reason: string;
    }
  | { ok: false; text: string; reason: string };

type Rule = {
  match: (path: string[], name: string) => boolean;
  keywords: string[];
  structures: string[];
  materials: string[];
  crafts: string[];
  customization: string[];
  supplier: string[];
};

const RULES: Rule[] = [
  {
    match: (p, n) =>
      p[0] === "Jewelry" || /necklace|earring|bracelet|ring|pendant/i.test(n),
    keywords: [
      "个性定制项链吊坠",
      "925银耳钉批发",
      "树脂干花首饰",
      "木质雕刻手链",
      "镶嵌宝石戒指小批量",
    ],
    structures: ["项链", "耳环", "手链", "戒指", "吊坠套装"],
    materials: ["925银", "不锈钢", "黄铜", "木质", "树脂", "天然石"],
    crafts: ["镶嵌", "雕刻", "电镀", "浇注", "编织"],
    customization: ["刻字", "名字定制", "生日石", "包装卡"],
    supplier: ["首饰工厂", "有实物图与材质说明的厂家"],
  },
  {
    match: (p, n) =>
      p[0] === "Weddings" || /wedding|bridal|boutonni/i.test(n + p.join(" ")),
    keywords: [
      "婚礼欢迎立牌定制",
      "亚克力婚礼桌卡",
      "木质婚礼装饰摆件",
      "婚礼回礼小礼物",
      "个性化婚礼标识",
    ],
    structures: ["迎宾牌", "桌面装饰", "回礼", "花门配件", "座位卡"],
    materials: ["木质", "亚克力", "纸品", "金属", "布艺"],
    crafts: ["激光切割", "UV打印", "烫金", "雕刻", "丝带包装"],
    customization: ["姓名日期", "多语言文案", "配色定制"],
    supplier: ["婚礼工艺品厂", "支持小批量打样的厂家"],
  },
  {
    match: (p, n) =>
      /wall decor|wall hanging|home decor|signs?/i.test(n + " " + p.join(" ")) ||
      (p[0] === "Home & Living" && /decor|wall|sign/i.test(p.join(" "))),
    keywords: [
      "木质墙面装饰挂件",
      "金属墙饰壁挂",
      "亚克力字母墙贴",
      "陶瓷家居摆件",
      "个性化门牌标识",
    ],
    structures: ["挂墙饰", "桌面摆件", "标识牌", "画框类装饰"],
    materials: ["木材", "金属", "亚克力", "陶瓷", "帆布"],
    crafts: ["激光切割", "丝网印刷", "浮雕", "手绘", "烤漆"],
    customization: ["文字定制", "尺寸改版", "季节主题"],
    supplier: ["家居饰品厂", "有跨境包装经验的厂家"],
  },
  {
    match: (p) => p[0] === "Craft Supplies & Tools",
    keywords: [
      "手工DIY材料包",
      "激光雕刻空白耗材",
      "缝纫辅料小包装",
      "滴胶模具材料",
      "手工工具套装批发",
    ],
    structures: ["材料包", "空白半成品", "工具", "辅料配件", "耗材"],
    materials: ["木材空白件", "亚克力板", "布料", "金属配件", "硅胶模具"],
    crafts: ["切割", "冲压", "注塑", "印刷", "分装"],
    customization: ["按色号分装", "小批量混装", "贴牌包装"],
    supplier: ["手工耗材厂", "支持一件代发分装的供应商"],
  },
  {
    match: (p) => p[0] === "Pet Supplies",
    keywords: [
      "宠物身份牌定制",
      "宠物纪念相框摆件",
      "宠物衣服小批量",
      "宠物牵引绳配件",
      "个性化宠物碗垫",
    ],
    structures: ["身份牌", "项圈配件", "服饰", "纪念摆件", "玩具"],
    materials: ["不锈钢", "皮革", "棉布", "木质", "硅胶"],
    crafts: ["激光刻字", "刺绣", "缝制", "滴胶"],
    customization: ["宠物名字", "肖像图案", "纪念日期"],
    supplier: ["宠物用品厂", "可提供材质与安全说明的厂家"],
  },
  {
    match: (p) => p[0] === "Clothing",
    keywords: [
      "个性化印花T恤小批量",
      "刺绣卫衣定制",
      "纯棉基础款服装OEM",
      "婴童服装空白衫",
      "扎染手工服装",
    ],
    structures: ["T恤", "卫衣", "连衣裙", "配饰服装", "空白衫"],
    materials: ["棉", "涤棉", "毛织", "亚麻"],
    crafts: ["数码印花", "刺绣", "热转印", "水洗"],
    customization: ["图案印制", "尺码齐全", "吊牌包装"],
    supplier: ["服装加工厂", "有印绣能力的成衣厂"],
  },
  {
    match: (p) => p[0] === "Bags & Purses",
    keywords: [
      "帆布托特包定制",
      "真皮手包小批量",
      "刺绣斜挎包",
      "亚麻购物袋印花",
      "化妆包收纳袋OEM",
    ],
    structures: ["托特包", "斜挎包", "钱包", "收纳袋"],
    materials: ["帆布", "真皮", "PU", "亚麻", "棉布"],
    crafts: ["车缝", "印花", "刺绣", "五金装配"],
    customization: ["印字", "内衬色", "五金颜色"],
    supplier: ["箱包厂", "可打样的箱包作坊"],
  },
  {
    match: (p) => p[0] === "Bath & Beauty",
    keywords: [
      "天然手工皂小批量",
      "香薰蜡烛礼盒",
      "护肤空瓶包装材料",
      "浴盐礼品套装",
      "木质肥皂托盘",
    ],
    structures: ["皂类", "蜡烛", "护肤包材", "浴用配件", "礼盒"],
    materials: ["植物油脂", "蜂蜡", "玻璃", "木质", "纸盒"],
    crafts: ["冷制皂", "灌装", "贴标", "组装"],
    customization: ["香味配方", "标签设计", "礼盒组合"],
    supplier: ["日化厂/蜡烛厂", "有成分说明能力的厂家"],
  },
  {
    match: (p) => p[0] === "Paper & Party Supplies",
    keywords: [
      "派对装饰拉旗定制",
      "请柬印刷小批量",
      "生日纸质桌面装饰",
      "烫金贺卡批发",
      "纸质礼品标签",
    ],
    structures: ["请柬", "拉旗", "桌卡", "包装纸", "贴纸标签"],
    materials: ["卡纸", "特种纸", "烫金箔", "PVC贴纸"],
    crafts: ["数码印刷", "烫金", "模切", "压纹"],
    customization: ["主题文字", "配色", "套装组合"],
    supplier: ["印刷包装厂", "支持短单的印刷店"],
  },
  {
    match: (p) => p[0] === "Toys & Games",
    keywords: [
      "木质益智玩具",
      "毛绒玩偶小批量",
      "拼图定制印刷",
      "桌面游戏配件",
      "儿童积木套装",
    ],
    structures: ["益智玩具", "毛绒", "拼图", "桌游配件"],
    materials: ["实木", "棉绒", "卡纸", "塑料件"],
    crafts: ["CNC", "缝制", "印刷", "喷涂"],
    customization: ["图案定制", "年龄段标注", "彩盒"],
    supplier: ["玩具厂", "能提供检测报告意向的厂家"],
  },
  {
    match: (p) => p[0] === "Shoes",
    keywords: [
      "手工皮鞋小批量",
      "儿童学步鞋OEM",
      "刺绣布鞋定制",
      "凉鞋鞋面加工",
      "鞋垫印刷定制",
    ],
    structures: ["皮鞋", "布鞋", "凉鞋", "拖鞋", "鞋配件"],
    materials: ["真皮", "帆布", "橡胶底", "EVA"],
    crafts: ["车缝", "硫化", "刺绣", "粘合"],
    customization: ["尺码", "鞋面图案", "鞋盒"],
    supplier: ["鞋厂", "可打样鞋企"],
  },
  {
    match: (p) => p[0] === "Electronics & Accessories",
    keywords: [
      "手机壳定制UV打印",
      "耳机收纳包",
      "充电线收纳配件",
      "平板保护套",
      "创意电子周边壳套",
    ],
    structures: ["保护壳", "收纳包", "线材配件", "支架"],
    materials: ["TPU", "PC", "硅胶", "绒布"],
    crafts: ["注塑", "UV打印", "贴合", "车缝"],
    customization: ["图案打印", "型号适配", "包装"],
    supplier: ["数码配件厂", "有模具能力的厂家"],
  },
  {
    match: (p) => p[0] === "Art & Collectibles",
    keywords: [
      "手绘装饰画小批量",
      "树脂艺术摆件",
      "金属雕塑小件",
      "摄影画芯印刷",
      "陶瓷艺术花瓶",
    ],
    structures: ["画作/印刷品", "摆件", "雕塑小件", "收藏装饰"],
    materials: ["画布", "树脂", "金属", "陶瓷", "纸基"],
    crafts: ["印刷", "手绘", "浇注", "烧制"],
    customization: ["尺寸", "主题", "签名版"],
    supplier: ["工艺品厂/工作室工作室", "有实拍图的供应方"],
  },
  {
    match: (p) => p[0] === "Accessories",
    keywords: [
      "发饰发箍定制",
      "钥匙扣金属吊牌",
      "丝巾印花小批量",
      "刺绣补丁贴章",
      "个性胸针徽章",
    ],
    structures: ["发饰", "围巾", "钥匙扣", "胸针", "帽饰"],
    materials: ["金属", "布艺", "亚克力", "皮革"],
    crafts: ["冲压", "刺绣", "印花", "滴胶"],
    customization: ["刻字", "图案", "颜色"],
    supplier: ["饰品配件厂", "支持小单的作坊"],
  },
  {
    match: (p) => p[0] === "Books, Movies & Music",
    keywords: [
      "空白笔记本定制封面",
      "手账本内页印刷",
      "黑胶周边包装",
      "乐谱夹文具",
      "收藏向印刷册",
    ],
    structures: ["笔记本", "印刷品", "周边包装", "文具配件"],
    materials: ["纸张", "纸板", "布面", "塑料封套"],
    crafts: ["印刷", "装订", "烫金"],
    customization: ["封面设计", "内页", "套装"],
    supplier: ["印刷装订厂", "文创礼品厂"],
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

export function generate1688Brief(
  node: EtsyCategoryNode,
  regenSeed = 0,
): BriefResult {
  const pathStr = node.path_en.join(" > ");
  const title = `${node.name_en}（${node.name_zh}）`;

  if (node.suitability === "digital_non_physical") {
    const text = [
      "【适用性提示】",
      node.suitability_note_zh ||
        "非实物（数字下载/电子文件/服务类），不生成普通1688实物采购指令。",
      "",
      "【Etsy类目】",
      `${title}`,
      `路径：${pathStr}`,
      "",
      "【说明】",
      "该类目不适合走常规 1688 实物选品流程。请改用数字商品/服务合作路径，或另选实物类目。",
    ].join("\n");
    return {
      ok: true,
      text,
      keywords: [],
      craft_directions: [],
      blocked: true,
      block_reason: node.suitability_note_zh,
    };
  }

  if (node.suitability === "restricted_dev") {
    const text = [
      "【适用性提示】",
      node.suitability_note_zh || "当前不进入采购开发流程。",
      "",
      "【Etsy类目】",
      `${title}`,
      `路径：${pathStr}`,
      "",
      "【说明】",
      "类目仍保留在完整库中，但本阶段不自动生成实物采购指令。如需开发请人工合规评估后再处理。",
    ].join("\n");
    return {
      ok: true,
      text,
      keywords: [],
      craft_directions: [],
      blocked: true,
      block_reason: node.suitability_note_zh,
    };
  }

  if (node.suitability === "vintage_review") {
    // still can generate but with warning header
  }

  const rule = pickRule(node);
  if (!rule) {
    const text = [
      "【Etsy类目】",
      `${title}`,
      `路径：${pathStr}`,
      "",
      "【提示】",
      "该类目采购规则待补充，暂不编造工艺与关键词。请选择更具体的末级类目，或等待规则库更新。",
    ].join("\n");
    return { ok: false, text, reason: "该类目采购规则待补充" };
  }

  const keywords = rotate(rule.keywords, regenSeed).slice(0, 5);
  // refine last keyword with leaf name hint (Chinese mixed ok)
  const leafHint = node.name_zh.includes("待核实")
    ? node.name_en
    : node.name_zh.replace(/（部分待核实）/g, "");
  if (keywords.length > 0) {
    keywords[keywords.length - 1] = `${leafHint} 小批量现货`;
  }
  const materials = rotate(rule.materials, regenSeed).slice(0, 4);
  const crafts = rotate(rule.crafts, regenSeed + 1).slice(0, 4);
  const structures = rotate(rule.structures, regenSeed + 2).slice(0, 4);
  const customization = rotate(rule.customization, regenSeed).slice(0, 3);

  const lines: string[] = [];
  if (node.suitability === "vintage_review") {
    lines.push("【适用性提示】");
    lines.push(
      node.suitability_note_zh ||
        "Vintage：需单独核实商品来源与合规性。",
    );
    lines.push("");
  }

  lines.push(
    "【Etsy类目】",
    `${title}`,
    `路径：${pathStr}`,
    "",
    "【1688搜索关键词】",
    ...keywords.map((k, i) => `${i + 1}. ${k}`),
    "",
    "【产品筛选要求】",
    `- 产品方向：${structures.join("、")}（需贴合类目「${node.name_en}」）`,
    `- 材质方向：${materials.join("、")}`,
    `- 工艺方向：${crafts.join("、")}`,
    `- 个性化：${customization.join("、")}`,
    "- 符合欧美市场需求。",
    "- 优先产品案例清晰、图片完整的商品。",
    "- 优先现货、小批量、支持定制的产品。",
    "- 优先适合跨境运输、不易破损的产品。",
    "- 优先具有合理零售利润空间的产品。",
    "- 未公开的信息标记「未披露」，不得编造。",
    "",
    "【供应商要求】",
    `- 优先类型：${rule.supplier.join("、")}`,
    "- 优先生产厂家。",
    "- 优先有实际产品案例的供应商。",
    "- 记录定制能力、MOQ、交期。",
    "- 不得把贸易商冒充工厂。",
    "",
    "【返回字段】",
    "产品图片、产品名称、1688链接、公开价格、材质、工艺、定制能力、MOQ、供应商名称。",
    "（缺失项填写：未披露）",
    "",
    "【数量限制】",
    "每个搜索关键词最多返回 20 款产品。",
    "只做初步筛选，不联系供应商、不发送询价、不下单。",
  );

  return {
    ok: true,
    text: lines.join("\n"),
    keywords,
    craft_directions: crafts,
    blocked: false,
  };
}
