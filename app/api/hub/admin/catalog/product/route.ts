import { NextResponse } from "next/server";
import { getRequestHubUser, requireRole } from "@/lib/hub/auth";
import { updateHubState } from "@/lib/hub/store";
import {
  readNormalizedHubState,
  sanitizeProductForUser,
  syncApprovedFlag,
} from "@/lib/hub/server-rbac";
import type { HubProduct } from "@/lib/hub/types";

export async function GET() {
  const user = await getRequestHubUser();
  const gate = requireRole(user, ["ADMIN", "STAFF"]);
  if (!gate.ok) {
    return NextResponse.json(
      { ok: false, error: gate.error },
      { status: gate.status },
    );
  }
  const state = await readNormalizedHubState();
  return NextResponse.json({
    ok: true,
    products: state.products.map((p) => sanitizeProductForUser(p, gate.user)),
  });
}

export async function PATCH(request: Request) {
  const user = await getRequestHubUser();
  const gate = requireRole(user, ["ADMIN"]);
  if (!gate.ok) {
    return NextResponse.json(
      { ok: false, error: gate.error },
      { status: gate.status },
    );
  }
  const body = (await request.json().catch(() => null)) as
    | (Partial<HubProduct> & { id?: string })
    | null;
  if (!body?.id) {
    return NextResponse.json({ ok: false, error: "id required" }, { status: 400 });
  }
  // Ignore client attempts to smuggle approval via approved_for_partner_catalog alone
  const {
    approved_for_partner_catalog: _ignored,
    catalog_status: clientStatus,
    id,
    ...rest
  } = body;
  await updateHubState(
    (state) => {
      const product = state.products.find((p) => p.id === id);
      if (!product) throw new Error("Product not found");
      Object.assign(product, rest, { id: product.id });
      if (clientStatus) {
        // Status changes must go through /admin/catalog/status — ignore here
      }
      product.approved_for_partner_catalog = syncApprovedFlag(
        product.catalog_status ?? "未提交",
      );
      product.updated_at = new Date().toISOString();
    },
    {
      actor: gate.user.email,
      action: "update",
      entity: "partner_catalog_product",
      entity_id: id,
      detail: "ADMIN updated partner display fields (status unchanged via this route)",
    },
  );
  const state = await readNormalizedHubState();
  const product = state.products.find((p) => p.id === id)!;
  return NextResponse.json({
    ok: true,
    product: sanitizeProductForUser(product, gate.user),
  });
}
