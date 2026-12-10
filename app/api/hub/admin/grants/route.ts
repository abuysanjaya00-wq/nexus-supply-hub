import { NextResponse } from "next/server";
import { getRequestHubUser, requireRole } from "@/lib/hub/auth";
import { newId } from "@/lib/hub/ids";
import { updateHubState } from "@/lib/hub/store";
import { readNormalizedHubState } from "@/lib/hub/server-rbac";
import type { CatalogGrant, ProductCategoryTag } from "@/lib/hub/types";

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
  return NextResponse.json({ ok: true, grants: state.catalog_grants ?? [] });
}

export async function POST(request: Request) {
  const user = await getRequestHubUser();
  const gate = requireRole(user, ["ADMIN"]);
  if (!gate.ok) {
    return NextResponse.json(
      { ok: false, error: gate.error },
      { status: gate.status },
    );
  }
  const body = (await request.json().catch(() => null)) as {
    customer_id?: string;
    product_ids?: string[];
    category_tags?: ProductCategoryTag[];
    expires_at?: string | null;
    notes?: string;
  } | null;
  if (!body?.customer_id) {
    return NextResponse.json(
      { ok: false, error: "customer_id required" },
      { status: 400 },
    );
  }
  let id = "";
  await updateHubState(
    (state) => {
      id = newId("grant");
      const now = new Date().toISOString();
      const row: CatalogGrant = {
        id,
        customer_id: body.customer_id!,
        product_ids: body.product_ids ?? [],
        category_tags: body.category_tags ?? [],
        expires_at: body.expires_at ?? null,
        revoked: false,
        notes: body.notes ?? "",
        created_at: now,
        updated_at: now,
      };
      state.catalog_grants = state.catalog_grants ?? [];
      state.catalog_grants.unshift(row);
    },
    {
      actor: gate.user.email,
      action: "create",
      entity: "catalog_grant",
      entity_id: id,
      detail: `Grant for ${body.customer_id}`,
    },
  );
  return NextResponse.json({ ok: true, id });
}

export async function DELETE(request: Request) {
  const user = await getRequestHubUser();
  const gate = requireRole(user, ["ADMIN"]);
  if (!gate.ok) {
    return NextResponse.json(
      { ok: false, error: gate.error },
      { status: gate.status },
    );
  }
  const body = (await request.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id) {
    return NextResponse.json({ ok: false, error: "id required" }, { status: 400 });
  }
  await updateHubState(
    (state) => {
      const row = (state.catalog_grants ?? []).find((g) => g.id === body.id);
      if (!row) throw new Error("Grant not found");
      row.revoked = true;
      row.updated_at = new Date().toISOString();
    },
    {
      actor: gate.user.email,
      action: "status_change",
      entity: "catalog_grant",
      entity_id: body.id,
      detail: "Revoke catalog grant",
    },
  );
  return NextResponse.json({ ok: true });
}
