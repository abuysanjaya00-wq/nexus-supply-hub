import type {
  Customer,
  HubProduct,
  ProductCategoryTag,
} from "@/lib/hub/types";

const CATEGORY_ALIASES: Record<string, ProductCategoryTag> = {
  wedding: "Wedding",
  "home decor": "Home Decor",
  homedecor: "Home Decor",
  "pet memorial": "Pet Memorial",
  pet: "Pet Memorial",
  jewelry: "Jewelry",
  jewellery: "Jewelry",
  baby: "Baby",
  wood: "Wood Craft",
  "wood craft": "Wood Craft",
};

export function normalizeCategoryTag(value: string): ProductCategoryTag | null {
  const key = value.trim().toLowerCase();
  if (!key) return null;
  if (
    (
      [
        "Wedding",
        "Home Decor",
        "Pet Memorial",
        "Jewelry",
        "Baby",
        "Wood Craft",
        "Other",
      ] as ProductCategoryTag[]
    ).includes(value as ProductCategoryTag)
  ) {
    return value as ProductCategoryTag;
  }
  return CATEGORY_ALIASES[key] ?? null;
}

export function matchProductsForCustomer(
  customer: Customer,
  products: HubProduct[],
): HubProduct[] {
  const wanted = new Set<ProductCategoryTag>([
    ...customer.main_categories,
    ...customer.tags
      .map((tag) => normalizeCategoryTag(tag))
      .filter((tag): tag is ProductCategoryTag => Boolean(tag)),
  ]);

  return products.filter(
    (product) =>
      product.approved_for_partner_catalog &&
      (product.status === "可上架" ||
        product.status === "已核价" ||
        product.status === "已自测") &&
      wanted.has(product.category),
  );
}

export function canPushMarketing(customer: Customer): {
  ok: boolean;
  reason: string;
} {
  if (customer.unsubscribed) {
    return { ok: false, reason: "客户已退订，禁止营销推送。" };
  }
  if (!customer.marketing_consent) {
    return {
      ok: false,
      reason: "客户未明确同意接收营销内容，禁止推送目录。",
    };
  }
  return { ok: true, reason: "" };
}
