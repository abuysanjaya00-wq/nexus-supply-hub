/** ChinaSupply Hub domain types — local-first business state */

export type ProductLifecycleStatus =
  | "待研究"
  | "待询盘"
  | "询盘中"
  | "待核实"
  | "已核价"
  | "已自测"
  | "可上架"
  | "淘汰";

export type ProductCategoryTag =
  | "Wedding"
  | "Home Decor"
  | "Pet Memorial"
  | "Jewelry"
  | "Baby"
  | "Wood Craft"
  | "Other";

export type InquiryStatus =
  | "草稿"
  | "待审核"
  | "已批准"
  | "已发送"
  | "已回复"
  | "已入库"
  | "已关闭";

export type InquiryChannel = "手动复制" | "邮件草稿" | "线下微信";

export type LeadSource =
  | "Etsy合作广告"
  | "Facebook广告"
  | "WhatsApp主动咨询"
  | "邮箱主动咨询"
  | "转介绍"
  | "其他";

export type CooperationStage =
  | "线索"
  | "首次沟通"
  | "需求确认"
  | "目录已推送"
  | "样品/报价"
  | "合作中"
  | "暂停"
  | "流失";

export type AuditAction =
  | "create"
  | "update"
  | "approve"
  | "reject"
  | "send"
  | "import"
  | "push"
  | "status_change"
  | "consent_change"
  | "delete";

export type Supplier = {
  id: string;
  name: string;
  contact: string;
  wechat: string;
  phone: string;
  email: string;
  region: string;
  categories: ProductCategoryTag[];
  crafts: string[];
  moq_typical: number;
  lead_days_typical: number;
  notes: string;
  verified: boolean;
  created_at: string;
  updated_at: string;
};

/** Partner catalog development type (seller-facing). */
export type PartnerDevType = "ORIGINAL" | "STOCK" | "MODIFIED" | "BUNDLE";

/**
 * Partner publish workflow — approve ≠ list.
 * 未提交 → 待审核 → 已批准 → 已上架 (or 已暂停 / 已淘汰)
 */
export type CatalogPublishStatus =
  | "未提交"
  | "待审核"
  | "已批准"
  | "已上架"
  | "已暂停"
  | "已淘汰";

export type HubProduct = {
  id: string;
  sku: string;
  name_cn: string;
  name_en: string;
  category: ProductCategoryTag;
  craft_notes: string;
  status: ProductLifecycleStatus;
  supplier_ids: string[];
  source_1688_url: string;
  /** Internal only — never expose in partner catalog */
  purchase_link_internal: string;
  image_url: string;
  /** AI-generated imagery must be labeled in UI */
  image_ai_generated?: boolean;
  materials: string;
  customization: string;
  packaging: string;
  /** Legacy flag — kept in sync with catalog_status ≥ 已批准 */
  approved_for_partner_catalog: boolean;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
  /** Partner catalog enrichment (optional on old localStorage) */
  dev_type?: PartnerDevType;
  catalog_status?: CatalogPublishStatus;
  subcategory?: string;
  specs?: string;
  weight_g?: number | null;
  packaging_dims?: string;
  moq?: number | null;
  lead_days?: number | null;
  shipping_methods?: string;
  highlights?: string;
  description_en?: string;
  etsy_use_cases?: string;
  etsy_listing_tips?: string;
  gallery_urls?: string[];
  video_url?: string;
  image_source_note?: string;
  /** Public visitor may see teaser card when listed */
  public_teaser?: boolean;

  /**
   * Raw supply-export snapshot. Never overwritten by classification/AI.
   * offer_id is the primary dedupe key when present.
   */
  source_raw?: ProductSourceRaw;
  /** Rule/model classification — separate from source_raw / materials. */
  classification?: ProductClassification;
  /** Formal store assignment (single store only). */
  assigned_store_id?: string | null;
  assigned_section_id?: string | null;
  assignment_status?: ProductAssignmentStatus;
  /** Non-binding recommended store ids (suggestions only). */
  proposed_store_ids?: string[];
};

/** Immutable-ish import fields from 1688-style store export. */
export type ProductSourceRaw = {
  title: string;
  offer_id: string;
  offer_url: string;
  image_url: string;
  price: string;
  dropship_price: string;
  sales: string;
  reviews: string;
  monthly_orders: string;
  monthly_dropship: string;
  ship_time: string;
  listed_at: string;
  source_category: string;
  tags: string;
};

export type ClassificationReviewStatus =
  | "未分类"
  | "待分析"
  | "待审核"
  | "已确认"
  | "需修正"
  | "已淘汰";

export type ProductClassification = {
  l1: string;
  l2: string;
  l3: string;
  use_case: string;
  scene: string;
  audience: string;
  style: string;
  material: string;
  craft: string;
  personalized: "是" | "否" | "未核实";
  customizable: "是" | "否" | "未核实";
  bundle_fit: "是" | "否" | "未核实";
  logistics: string;
  confidence: "high" | "medium" | "low" | "";
  rationale: string;
  pending_fields: string[];
  review_status: ClassificationReviewStatus;
  /** Explicit engine label — never claim AI when rules-only. */
  engine: "rules-v0" | "manual" | "model";
  engine_version: string;
  analyzed_at: string | null;
  history: Array<{
    at: string;
    by: string;
    note: string;
    snapshot: Partial<ProductClassification>;
  }>;
};

export type ProductAssignmentStatus =
  | "unassigned"
  | "proposed"
  | "assigned"
  | "blocked";

export type MarketReviewStatus =
  | "草稿"
  | "待审核"
  | "已确认"
  | "已暂停"
  | "已合并";

export type PortfolioMarket = {
  market_id: string;
  name: string;
  positioning: string;
  audience: string;
  l1: string;
  l2: string;
  l3: string;
  product_ids: string[];
  analysis_notes: string;
  review_status: MarketReviewStatus;
  created_at: string;
  updated_at: string;
  is_test?: boolean;
};

export type PortfolioStoreStatus =
  | "候选"
  | "规划中"
  | "已确认"
  | "已暂停";

export type PortfolioStoreSection = {
  section_id: string;
  name: string;
  notes: string;
};

export type PortfolioStore = {
  store_id: string;
  name_en: string;
  name_zh: string;
  positioning: string;
  market_id: string | null;
  market_label: string;
  audience: string;
  style: string;
  etsy_primary_category: string;
  sections: PortfolioStoreSection[];
  target_listings: number;
  logo_note: string;
  banner_note: string;
  brand_color: string;
  font_style: string;
  about_en: string;
  brand_story: string;
  status: PortfolioStoreStatus;
  created_at: string;
  updated_at: string;
  is_test?: boolean;
};

export type PortfolioAssignmentEvent = {
  event_id: string;
  product_id: string;
  from_store_id: string | null;
  to_store_id: string | null;
  from_section_id: string | null;
  to_section_id: string | null;
  action: "assign" | "transfer" | "unassign" | "reject";
  reason: string;
  operator: string;
  at: string;
};

export type MediaAssetCategory =
  | "Original"
  | "Real Product"
  | "Main Image"
  | "Detail"
  | "Angle"
  | "Size"
  | "Lifestyle"
  | "Personalization"
  | "Packaging"
  | "Bundle"
  | "Process"
  | "Video";

export type MediaLicenseStatus =
  | "未核实"
  | "待供应商确认"
  | "已授权"
  | "限制使用"
  | "未授权"
  | "已过期";

export type MediaAssetStatus =
  | "待收集"
  | "待授权"
  | "待审核"
  | "可内部参考"
  | "可提供给合作卖家"
  | "不可使用";

export type ProductMediaAsset = {
  asset_id: string;
  product_id: string;
  filename: string;
  category: MediaAssetCategory;
  media_type: "image" | "video";
  source: string;
  source_url: string;
  supplier_note: string;
  license_status: MediaLicenseStatus;
  license_note: string;
  allow_commercial: boolean;
  allow_edit: boolean;
  allow_reseller: boolean;
  is_real_photo: boolean;
  is_ai_assisted: boolean;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  format: string;
  /** Never long-term Base64; metadata-only until file storage is approved. */
  storage_status: "metadata_only" | "pending_upload" | "linked";
  preview_unavailable_reason: string;
  uploaded_at: string;
  review_status: "待审" | "已通过" | "已驳回";
  status: MediaAssetStatus;
  usage_limits: string;
  is_test?: boolean;
};

/** Grant a customer access to specific products and/or categories. */
export type CatalogGrant = {
  id: string;
  customer_id: string;
  product_ids: string[];
  category_tags: ProductCategoryTag[];
  expires_at: string | null;
  revoked: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type QuoteRequestStatus =
  | "待处理"
  | "处理中"
  | "已报价"
  | "已关闭";

export type QuoteRequest = {
  id: string;
  product_id: string;
  customer_id: string | null;
  contact: string;
  qty: number;
  customization: string;
  market: string;
  notes: string;
  status: QuoteRequestStatus;
  created_at: string;
  updated_at: string;
};

export type AssetDownloadRecord = {
  id: string;
  customer_id: string;
  product_id: string;
  file_type: "images" | "description" | "specs" | "etsy_pack";
  at: string;
};

export type CostBreakdown = {
  product_id: string;
  purchase_cost_cny: number | null;
  domestic_shipping_cny: number | null;
  packaging_cny: number | null;
  international_shipping_usd: number | null;
  other_fulfillment_usd: number | null;
  platform_fees_usd: number | null;
  reseller_target_margin_pct: number | null;
  china_supply_margin_pct: number | null;
  target_retail_usd: number | null;
  currency_note: string;
  /** Prior purchase quotes retained when value changes */
  purchase_cost_history?: Array<{
    value_cny: number;
    at: string;
    source: string;
  }>;
  updated_at: string;
};

export type CostComputation =
  | {
      complete: true;
      unit_landed_usd: number;
      suggested_wholesale_usd: number;
      suggested_retail_usd: number;
      china_supply_profit_usd: number;
      reseller_profit_usd: number;
    }
  | {
      complete: false;
      missing: string[];
      message: string;
    };

export type InquiryTask = {
  id: string;
  product_id: string;
  supplier_id: string;
  subject: string;
  body: string;
  status: InquiryStatus;
  channel: InquiryChannel;
  approved_by: string | null;
  approved_at: string | null;
  sent_at: string | null;
  reply_raw: string;
  reply_imported_at: string | null;
  extracted: {
    quote_cny: number | null;
    moq: number | null;
    lead_days: number | null;
    materials: string;
    craft: string;
    customization: string;
    packaging: string;
    logistics: string;
  };
  created_at: string;
  updated_at: string;
};

export type Customer = {
  customer_id: string;
  name: string;
  whatsapp: string;
  email: string;
  /** ISO-ish country / region label from survey (e.g. United States, 日本). */
  country: string;
  etsy_shop_url: string;
  main_categories: ProductCategoryTag[];
  product_needs: string;
  stage: CooperationStage;
  tags: string[];
  source: LeadSource;
  /** Catalog link the lead opened (partner / seller URL). */
  catalog_link_viewed: string;
  survey_answers: string;
  first_contact_at: string;
  last_contact_at: string;
  next_follow_up_at: string | null;
  marketing_consent: boolean;
  unsubscribed: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type CommunicationLog = {
  id: string;
  customer_id: string;
  channel: "WhatsApp" | "Email" | "其他";
  summary: string;
  at: string;
  operator: string;
};

export type CatalogPush = {
  id: string;
  customer_id: string;
  product_ids: string[];
  channel: "WhatsApp" | "Email";
  sent_at: string;
  feedback: string;
  operator: string;
  consent_checked: boolean;
};

export type AdAsset = {
  id: string;
  platform: "Facebook" | "Etsy合作";
  title: string;
  category: ProductCategoryTag;
  product_ids: string[];
  version: string;
  brief: string;
  campaign: string;
  source: string;
  status: "草稿" | "待审" | "可用" | "停用";
  created_at: string;
  updated_at: string;
};

export type Lead = {
  id: string;
  name: string;
  contact: string;
  channel: LeadSource;
  campaign: string;
  message: string;
  customer_id: string | null;
  created_at: string;
  email?: string;
  country?: string;
  whatsapp?: string;
  etsy_shop_url?: string;
  catalog_link?: string;
  survey_raw?: string;
};

export type SearchBookmark = {
  id: string;
  keyword: string;
  category: ProductCategoryTag;
  notes: string;
  created_at: string;
};

/** Archived supplier catalog upload (localStorage; large binaries truncated). */
export type CatalogArchive = {
  id: string;
  filename: string;
  mime: string;
  size_bytes: number;
  format: "excel" | "csv" | "pdf" | "pptx" | "text" | "json" | "other";
  uploaded_at: string;
  /** Extracted plain text used for screening (may be truncated). */
  extracted_text: string;
  candidate_count: number;
  recommend_count: number;
  reject_count: number;
  pending_count: number;
  /** Optional small file snapshot (data URL); omitted when too large. */
  file_data_url: string | null;
  notes: string;
};

/** One SKU imported from a supply-store product export (选品·产品列表). */
export type SupplyListProduct = {
  id: string;
  batch_id: string;
  shop_label: string;
  seq: string;
  title: string;
  offer_id: string;
  offer_url: string;
  image_url: string;
  price: string;
  dropship_price: string;
  sales: string;
  reviews: string;
  monthly_orders: string;
  monthly_dropship: string;
  ship_time: string;
  listed_at: string;
  source_category: string;
  tags: string;
  etsy_l1_id: number | null;
  etsy_l2_id: number | null;
  etsy_l3_id: number | null;
  etsy_path_en: string[];
  etsy_path_zh: string[];
  craft: string;
  confidence: "high" | "medium" | "low";
  imported_at: string;
};

/** Etsy listing draft inside a shop template. */
export type EtsyListingTemplate = {
  product_id: string;
  title: string;
  description: string;
  tags: string[];
  materials: string[];
  category_path: string;
  price_note: string;
  image_url: string;
  offer_url: string;
};

/**
 * Auto-generated Etsy shop opening template for one L3 category + craft bucket.
 * Ready when product_count meets the threshold.
 */
export type EtsyShopTemplate = {
  id: string;
  etsy_l3_id: number;
  etsy_l1_id: number | null;
  etsy_l2_id: number | null;
  etsy_path_en: string[];
  etsy_path_zh: string[];
  craft: string;
  product_ids: string[];
  product_count: number;
  shop_name: string;
  shop_tagline: string;
  about: string;
  listing_templates: EtsyListingTemplate[];
  ready: boolean;
  reason: string;
  created_at: string;
};

export type AuditLog = {
  id: string;
  at: string;
  actor: string;
  action: AuditAction;
  entity: string;
  entity_id: string;
  detail: string;
};

export type EvidenceEntityType = "product" | "supplier" | "inquiry" | "quote";
export type EvidenceStatus = "待审" | "已通过" | "已驳回";

/** Field-bound compliance evidence (local; not external storage). */
export type EvidenceRecord = {
  id: string;
  entity_type: EvidenceEntityType;
  entity_id: string;
  field: string;
  note: string;
  status: EvidenceStatus;
  expires_at: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

export type HubSettings = {
  brand: string;
  operator_name: string;
  fx_cny_to_usd: number;
  require_inquiry_approval: boolean;
  require_marketing_consent: boolean;
  hide_internal_cost_in_partner_catalog: boolean;
};

export type HubState = {
  version: 1;
  settings: HubSettings;
  suppliers: Supplier[];
  products: HubProduct[];
  costs: CostBreakdown[];
  inquiries: InquiryTask[];
  customers: Customer[];
  communications: CommunicationLog[];
  pushes: CatalogPush[];
  ads: AdAsset[];
  leads: Lead[];
  searches: SearchBookmark[];
  catalog_archives: CatalogArchive[];
  /** Supply-store product list imports (选品 · 产品列表). */
  supply_products: SupplyListProduct[];
  /** Auto shop templates derived from supply_products L3 + craft buckets. */
  shop_templates: EtsyShopTemplate[];
  /** Etsy multi-store planner (Mode A) — markets / stores / assignment ledger. */
  portfolio_markets: PortfolioMarket[];
  portfolio_stores: PortfolioStore[];
  portfolio_assignment_events: PortfolioAssignmentEvent[];
  /** Product media metadata only (no long-term Base64 blobs). */
  product_media_assets: ProductMediaAsset[];
  evidences: EvidenceRecord[];
  catalog_grants: CatalogGrant[];
  quote_requests: QuoteRequest[];
  asset_downloads: AssetDownloadRecord[];
  audit: AuditLog[];
};
