import { NextResponse } from "next/server";
import { getRequestHubUser } from "@/lib/hub/auth";
import { newId } from "@/lib/hub/ids";
import { updateHubState } from "@/lib/hub/store";
import {
  getPartnerProductForUser,
  readNormalizedHubState,
} from "@/lib/hub/server-rbac";
import type { QuoteRequest } from "@/lib/hub/types";

export async function POST(request: Request) {
  const user = await getRequestHubUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "PARTNER" && user.role !== "ADMIN") {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as {
    product_id?: string;
    contact?: string;
    qty?: number;
    customization?: string;
    market?: string;
    notes?: string;
  } | null;
  if (!body?.product_id || !body.contact?.trim() || !body.qty || body.qty < 1) {
    return NextResponse.json(
      { ok: false, error: "product_id, contact, qty required" },
      { status: 400 },
    );
  }
  const state = await readNormalizedHubState();
  const access = getPartnerProductForUser(state, user, body.product_id);
  if (!access.ok) {
    return NextResponse.json(
      { ok: false, error: access.error },
      { status: access.status },
    );
  }
  let id = "";
  await updateHubState(
    (s) => {
      id = newId("qr");
      const now = new Date().toISOString();
      const row: QuoteRequest = {
        id,
        product_id: body.product_id!,
        customer_id: user.customer_id,
        contact: body.contact!.trim(),
        qty: body.qty!,
        customization: (body.customization ?? "").trim(),
        market: (body.market ?? "").trim(),
        notes: (body.notes ?? "").trim(),
        status: "待处理",
        created_at: now,
        updated_at: now,
      };
      s.quote_requests = s.quote_requests ?? [];
      s.quote_requests.unshift(row);
    },
    {
      actor: user.email,
      action: "create",
      entity: "quote_request",
      entity_id: id,
      detail: `Quote request ${id} for ${body.product_id}`,
    },
  );
  return NextResponse.json({ ok: true, id });
}

export async function GET() {
  const user = await getRequestHubUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const state = await readNormalizedHubState();
  if (user.role === "ADMIN" || user.role === "STAFF") {
    return NextResponse.json({ ok: true, quotes: state.quote_requests ?? [] });
  }
  const mine = (state.quote_requests ?? []).filter(
    (q) => q.customer_id && q.customer_id === user.customer_id,
  );
  return NextResponse.json({ ok: true, quotes: mine });
}
