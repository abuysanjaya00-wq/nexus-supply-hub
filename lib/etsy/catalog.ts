import catalogJson from "@/data/etsy/seller-categories.v1.json";
import type {
  EtsyCategoryFile,
  EtsyCategoryMeta,
  EtsyCategoryNode,
} from "@/lib/etsy/types";

const catalog = catalogJson as EtsyCategoryFile;

let byId: Map<number, EtsyCategoryNode> | null = null;
let childrenByParent: Map<number | null, EtsyCategoryNode[]> | null = null;

function ensureIndex() {
  if (byId && childrenByParent) return;
  byId = new Map();
  childrenByParent = new Map();
  for (const node of catalog.nodes) {
    byId.set(node.id, node);
    const key = node.parent_id;
    const list = childrenByParent.get(key);
    if (list) list.push(node);
    else childrenByParent.set(key, [node]);
  }
}

export function getEtsyCategoryMeta(): EtsyCategoryMeta {
  return catalog.meta;
}

export function getAllEtsyNodes(): EtsyCategoryNode[] {
  return catalog.nodes;
}

export function getEtsyNode(id: number): EtsyCategoryNode | undefined {
  ensureIndex();
  return byId!.get(id);
}

export function getEtsyChildren(parentId: number | null): EtsyCategoryNode[] {
  ensureIndex();
  return childrenByParent!.get(parentId) ?? [];
}

export function searchEtsyCategories(
  query: string,
  limit = 80,
): EtsyCategoryNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const out: EtsyCategoryNode[] = [];
  for (const node of catalog.nodes) {
    const path = node.path_en.join(" > ").toLowerCase();
    const zh = (node.name_zh || "").toLowerCase();
    if (
      node.name_en.toLowerCase().includes(q) ||
      zh.includes(q) ||
      path.includes(q)
    ) {
      out.push(node);
      if (out.length >= limit) break;
    }
  }
  return out;
}
