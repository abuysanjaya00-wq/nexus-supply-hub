/**
 * Smoke checks for portfolio unique assignment helpers (no browser).
 * Run: node scripts/portfolio-uniqueness-smoke.mjs
 */
import assert from "node:assert/strict";

function canAssignProduct(product, targetStoreId) {
  const current =
    product.assignment_status === "assigned" && product.assigned_store_id
      ? product.assigned_store_id
      : null;
  if (!current) return { ok: true };
  if (current === targetStoreId) {
    return { ok: false, error: "产品已归属该店铺，无需重复分配" };
  }
  return {
    ok: false,
    error: `产品已正式归属店铺 ${current}，禁止分配给另一家店铺。请先执行转移。`,
  };
}

function normalizeMediaStatus(license, desired, allowReseller) {
  if (desired === "可提供给合作卖家") {
    if (license !== "已授权" || !allowReseller) return "待授权";
  }
  if (license === "未授权" || license === "已过期") return "不可使用";
  return desired;
}

function isResellerEligible(asset) {
  return (
    asset.license_status === "已授权" &&
    asset.allow_reseller &&
    asset.review_status === "已通过" &&
    asset.status === "可提供给合作卖家"
  );
}

// 1) unassigned can assign
assert.equal(canAssignProduct({ assignment_status: "unassigned" }, "A").ok, true);

// 2) assigned to A cannot assign to B
const blocked = canAssignProduct(
  { assignment_status: "assigned", assigned_store_id: "A" },
  "B",
);
assert.equal(blocked.ok, false);
assert.match(blocked.error, /禁止分配/);

// 3) same store reject duplicate
assert.equal(
  canAssignProduct(
    { assignment_status: "assigned", assigned_store_id: "A" },
    "A",
  ).ok,
  false,
);

// 4) unauthorized cannot be reseller-ready
assert.equal(
  normalizeMediaStatus("未核实", "可提供给合作卖家", true),
  "待授权",
);
assert.equal(
  normalizeMediaStatus("已授权", "可提供给合作卖家", false),
  "待授权",
);
assert.equal(
  normalizeMediaStatus("已授权", "可提供给合作卖家", true),
  "可提供给合作卖家",
);

// 5) pack eligibility
assert.equal(
  isResellerEligible({
    license_status: "未核实",
    allow_reseller: true,
    review_status: "已通过",
    status: "可提供给合作卖家",
  }),
  false,
);
assert.equal(
  isResellerEligible({
    license_status: "已授权",
    allow_reseller: true,
    review_status: "已通过",
    status: "可提供给合作卖家",
  }),
  true,
);

console.log("portfolio-uniqueness-smoke: PASS");
