import { NextResponse } from "next/server";
import { getRequestHubUser } from "@/lib/hub/auth";
import {
  getPartnerProductForUser,
  readNormalizedHubState,
} from "@/lib/hub/server-rbac";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getRequestHubUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const state = await readNormalizedHubState();
  const result = getPartnerProductForUser(state, user, id);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status },
    );
  }
  // Never return purchase/cost fields in partner detail payload
  return NextResponse.json({
    ok: true,
    detail: result.detail,
    product: {
      ...result.product,
      purchase_link_internal: undefined,
      source_1688_url: undefined,
      supplier_ids: undefined,
    },
  });
}
