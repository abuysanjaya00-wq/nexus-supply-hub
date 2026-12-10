import { NextResponse } from "next/server";
import { getRequestHubUser, requireRole } from "@/lib/hub/auth";
import type { CatalogPublishStatus } from "@/lib/hub/types";
import { serverSetCatalogStatus } from "@/lib/hub/server-rbac";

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
    ids?: string[];
    status?: CatalogPublishStatus;
  } | null;
  if (!body?.ids?.length || !body.status) {
    return NextResponse.json(
      { ok: false, error: "ids and status required" },
      { status: 400 },
    );
  }
  const result = await serverSetCatalogStatus({
    actor: gate.user,
    ids: body.ids,
    status: body.status,
  });
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status },
    );
  }
  return NextResponse.json(result);
}
