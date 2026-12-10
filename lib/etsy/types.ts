export type EtsySuitability =
  | "ok"
  | "digital_non_physical"
  | "vintage_review"
  | "restricted_dev";

export type EtsyCategoryNode = {
  id: number;
  name_en: string;
  name_zh: string;
  parent_id: number | null;
  level: number;
  path_en: string[];
  path_ids: number[];
  is_leaf: boolean;
  suitability: EtsySuitability;
  suitability_note_zh: string;
  zh_verified?: boolean;
};

export type EtsyCategoryMeta = {
  version: string;
  source_url: string;
  source_type: string;
  verification_status: string;
  node_count: number;
  top_level_count: number;
  top_level_names_en: string[];
  max_level: number;
  level_distribution: Record<string, number>;
  leaf_count: number;
  suitability_distribution: Record<string, number>;
  snapshot_provenance?: Record<string, string>;
  zh_translation?: Record<string, unknown>;
  generated_at?: string;
};

export type EtsyCategoryFile = {
  meta: EtsyCategoryMeta;
  nodes: EtsyCategoryNode[];
};
