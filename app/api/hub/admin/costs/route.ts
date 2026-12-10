import { NextResponse } from "next/server";
import {
  canViewCosts,
  getRequestHubUser,
  requireRole,
} from "@/lib/hub/auth";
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
  if (!canViewCosts(gate.user)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Cost access not granted for this STAFF account",
        costs: [],
      },
      { status: 403 },
    );
  }
  const state = await readNormalizedHubState();
  return NextResponse.json({ ok: true, costs: state.costs });
}
