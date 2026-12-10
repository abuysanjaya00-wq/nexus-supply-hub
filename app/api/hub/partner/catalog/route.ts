import { NextResponse } from "next/server";
import { getRequestHubUser } from "@/lib/hub/auth";
import {
  listPartnerCatalogForUser,
  readNormalizedHubState,
} from "@/lib/hub/server-rbac";

export async function GET() {
  const user = await getRequestHubUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const state = await readNormalizedHubState();
  const products = listPartnerCatalogForUser(state, user);
  return NextResponse.json({
    ok: true,
    products,
    role: user.role,
    customer_id: user.customer_id,
  });
}
