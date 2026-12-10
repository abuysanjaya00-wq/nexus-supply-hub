import { NextResponse } from "next/server";
import { getRequestHubUser, requireRole } from "@/lib/hub/auth";
import { readNormalizedHubState } from "@/lib/hub/server-rbac";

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
  return NextResponse.json({ ok: true, audit: state.audit.slice(0, 100) });
}
