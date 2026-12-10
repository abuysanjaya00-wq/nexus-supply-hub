export const SALES_KPIS = [
  { label: "本月 GMV", value: "$186.4K", delta: "+18.2%", tone: "up" as const },
  { label: "订单数", value: "2,418", delta: "+9.4%", tone: "up" as const },
  { label: "客单价", value: "$77.1", delta: "+3.1%", tone: "up" as const },
  { label: "退货率", value: "4.6%", delta: "-0.8%", tone: "down" as const },
];

export const SALES_SERIES = [
  { week: "W1", gmv: 28, orders: 380 },
  { week: "W2", gmv: 34, orders: 420 },
  { week: "W3", gmv: 41, orders: 510 },
  { week: "W4", gmv: 48, orders: 560 },
  { week: "W5", gmv: 52, orders: 610 },
  { week: "W6", gmv: 61, orders: 690 },
];

export const CHANNEL_SPLIT = [
  { channel: "Amazon", share: 38, color: "#0F6B5C" },
  { channel: "Shopify", share: 27, color: "#1F4E79" },
  { channel: "TikTok Shop", share: 21, color: "#8B4A3A" },
  { channel: "Etsy", share: 14, color: "#5C6B63" },
];

export const TOP_SKUS = [
  {
    sku: "WFG-DRS-2408",
    name: "Satin Slip Midi Dress",
    units: 426,
    gmv: "$38.2K",
    margin: "41%",
  },
  {
    sku: "WFG-BLZ-1180",
    name: "Cropped Linen Blazer",
    units: 312,
    gmv: "$29.7K",
    margin: "38%",
  },
  {
    sku: "WFG-KNT-0902",
    name: "Ribbed Mock-Neck Knit",
    units: 288,
    gmv: "$18.4K",
    margin: "46%",
  },
  {
    sku: "WFG-PNT-3311",
    name: "Wide-Leg Tailored Pants",
    units: 241,
    gmv: "$21.1K",
    margin: "39%",
  },
];

export const RESEARCH_TRENDS = [
  {
    tag: "Quiet Luxury Knit",
    demand: 92,
    competition: 61,
    note: "北美搜索量 4 周环比 +34%，面料以美利奴与真丝混纺为主。",
    markets: ["US", "CA", "UK"],
  },
  {
    tag: "Butter Soft Lounge Set",
    demand: 88,
    competition: 74,
    note: "TikTok Shop 直播转化高，同质化严重，需差异化剪裁。",
    markets: ["US", "AU"],
  },
  {
    tag: "Office Soft Suiting",
    demand: 81,
    competition: 48,
    note: "通勤场景回暖，半松版西装裤 + 短西装成套需求明确。",
    markets: ["UK", "DE", "US"],
  },
  {
    tag: "Coastal Sheer Cover-up",
    demand: 76,
    competition: 55,
    note: "度假季前置备货窗口打开，透明罩衫与泳装搭配走量。",
    markets: ["US", "AU", "ES"],
  },
];

export const SELECTION_MATRIX = [
  {
    name: "Satin Slip Midi Dress",
    score: 91,
    demand: 9.2,
    margin: 8.8,
    supply: 8.5,
    risk: 2.1,
    verdict: "优先上架",
  },
  {
    name: "Cropped Linen Blazer",
    score: 84,
    demand: 8.1,
    margin: 8.4,
    supply: 7.9,
    risk: 3.0,
    verdict: "小批量测款",
  },
  {
    name: "Sheer Tie Cover-up",
    score: 72,
    demand: 7.6,
    margin: 7.0,
    supply: 8.8,
    risk: 4.2,
    verdict: "观察竞品",
  },
  {
    name: "Velvet Evening Skirt",
    score: 63,
    demand: 6.4,
    margin: 7.8,
    supply: 6.1,
    risk: 5.5,
    verdict: "暂缓",
  },
];

export const COMPETITORS = [
  {
    brand: "Atelier North",
    focus: "通勤西装套装",
    price: "$68–$145",
    ads: "高",
    review: 4.6,
    gap: "缺真丝吊带连衣裙矩阵",
  },
  {
    brand: "Soft Form Studio",
    focus: "针织家居套装",
    price: "$42–$89",
    ads: "中",
    review: 4.4,
    gap: "主图场景单一，缺办公室穿搭",
  },
  {
    brand: "Harbor & Thread",
    focus: "度假罩衫",
    price: "$36–$78",
    ads: "中高",
    review: 4.3,
    gap: "尺码表不完整，退货偏高",
  },
  {
    brand: "Linea Muse",
    focus: "缎面礼服裙",
    price: "$79–$168",
    ads: "高",
    review: 4.7,
    gap: "颜色只有黑香槟，可做莫兰迪扩展",
  },
];

export const PRODUCT_ROWS = [
  {
    sku: "WFG-DRS-2408",
    title: "Satin Slip Midi Dress",
    status: "在售",
    stock: 860,
    channels: ["Amazon", "Shopify"],
    price: "$89",
  },
  {
    sku: "WFG-BLZ-1180",
    title: "Cropped Linen Blazer",
    status: "在售",
    stock: 420,
    channels: ["Shopify", "Etsy"],
    price: "$118",
  },
  {
    sku: "WFG-KNT-0902",
    title: "Ribbed Mock-Neck Knit",
    status: "补货中",
    stock: 64,
    channels: ["TikTok Shop"],
    price: "$54",
  },
  {
    sku: "WFG-PNT-3311",
    title: "Wide-Leg Tailored Pants",
    status: "在售",
    stock: 510,
    channels: ["Amazon", "Shopify"],
    price: "$76",
  },
  {
    sku: "WFG-CVR-5520",
    title: "Sheer Tie Cover-up",
    status: "草稿",
    stock: 0,
    channels: [],
    price: "$48",
  },
];

export const AFTER_SALES = [
  {
    id: "AS-10482",
    order: "AMZ-992184",
    issue: "尺码偏小",
    sku: "WFG-DRS-2408",
    status: "处理中",
    priority: "高",
    opened: "2026-03-08",
  },
  {
    id: "AS-10471",
    order: "SHP-441902",
    issue: "色差投诉",
    sku: "WFG-BLZ-1180",
    status: "待回复",
    priority: "中",
    opened: "2026-03-07",
  },
  {
    id: "AS-10455",
    order: "TT-220188",
    issue: "物流延误",
    sku: "WFG-KNT-0902",
    status: "已补偿",
    priority: "低",
    opened: "2026-03-05",
  },
  {
    id: "AS-10440",
    order: "ETY-118822",
    issue: "线头 / 质检",
    sku: "WFG-PNT-3311",
    status: "已关闭",
    priority: "中",
    opened: "2026-03-02",
  },
];

export const DESIGN_BOARDS = [
  {
    name: "City Soft Tailoring",
    season: "SS26",
    palette: ["#1C2420", "#C9B7A6", "#F2EEE8", "#0F6B5C"],
    fabrics: ["亚麻", "薄羊毛", "醋酸缎"],
    notes: "半松版型 + 利落肩线，服务通勤与差旅场景。",
  },
  {
    name: "Quiet Evening",
    season: "AW26",
    palette: ["#2A1F24", "#8B4A3A", "#E8D5C8", "#F7F3EF"],
    fabrics: ["真丝缎", "双绉", "微弹网纱"],
    notes: "低饱和晚宴色，主推吊带与裹身裙。",
  },
  {
    name: "Coastal Air",
    season: "SS26",
    palette: ["#E7EEF0", "#7A9EAE", "#D8C3A5", "#24343A"],
    fabrics: ["天丝", "薄棉纱", "再生尼龙"],
    notes: "轻透罩衫与沙滩裙，强调透气与防晒。",
  },
];

export const CS_TERMS = [
  {
    term: "Pre-order",
    zh: "预售 / 预订",
    reply:
      "This style is currently on pre-order. Production ships within 10–14 business days, and tracking will be emailed automatically.",
  },
  {
    term: "True to size",
    zh: "尺码标准",
    reply:
      "This piece is designed true to size. If you prefer a relaxed fit, we recommend sizing up once. Please check the size chart in the listing photos.",
  },
  {
    term: "Color difference",
    zh: "色差说明",
    reply:
      "We photograph under daylight-balanced lighting. Slight color variation may occur across screens; the fabric swatch photo is the closest reference.",
  },
  {
    term: "Return window",
    zh: "退货窗口",
    reply:
      "Unworn items with original tags can be returned within 30 days of delivery. Customized or intimate apparel is final sale.",
  },
  {
    term: "Fabric care",
    zh: "面料护理",
    reply:
      "Please cold hand wash or dry clean only. Do not tumble dry. Hang or lay flat to keep the silhouette.",
  },
  {
    term: "Restock ETA",
    zh: "补货时效",
    reply:
      "We are restocking this SKU now. Expected warehouse arrival is 7–10 days; turn on restock alerts on the product page to get notified.",
  },
];

export const MAIN_IMAGE_PRESETS = [
  {
    id: "studio-clean",
    label: "纯净棚拍",
    prompt:
      "Women's satin midi dress on seamless warm-gray backdrop, soft key light, full-body front view, e-commerce hero crop",
  },
  {
    id: "street-editorial",
    label: "街拍编辑风",
    prompt:
      "Model in cropped linen blazer walking city sidewalk, natural daylight, shallow depth, fashion lookbook framing",
  },
  {
    id: "detail-macro",
    label: "面料细节",
    prompt:
      "Macro fabric detail of ribbed knit, elegant drape folds, soft side light, premium texture close-up for PDP gallery",
  },
];
