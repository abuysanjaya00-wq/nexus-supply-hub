import { NextResponse } from "next/server";
import {
  getRequestHubUser,
  listHubUsers,
  requireRole,
  updateStaffPermissions,
} from "@/lib/hub/auth";

export async function GET() {
  const user = await getRequestHubUser();
  const gate = requireRole(user, ["ADMIN"]);
  if (!gate.ok) {
    return NextResponse.json(
      { ok: false, error: gate.error },
      { status: gate.status },
    );
  }
  return NextResponse.json({ ok: true, users: await listHubUsers() });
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
  const body = (await request.json().catch(() => null)) as {
    user_id?: string;
    permissions?: { view_costs?: boolean; view_supplier_internals?: boolean };
  } | null;
  if (!body?.user_id || !body.permissions) {
    return NextResponse.json(
      { ok: false, error: "user_id and permissions required" },
      { status: 400 },
    );
  }
  const result = await updateStaffPermissions({
    actor: gate.user,
    user_id: body.user_id,
    permissions: {
      view_costs: Boolean(body.permissions.view_costs),
      view_supplier_internals: Boolean(body.permissions.view_supplier_internals),
    },
  });
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, user: result.user });
}
