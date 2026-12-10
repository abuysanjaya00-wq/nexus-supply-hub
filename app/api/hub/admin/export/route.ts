import { NextResponse } from "next/server";
import { getRequestHubUser, requireRole } from "@/lib/hub/auth";
import {
  exportPartnerSafeJson,
  exportProductsCsvForUser,
  readNormalizedHubState,
} from "@/lib/hub/server-rbac";

export async function GET(request: Request) {
  const user = await getRequestHubUser();
  const gate = requireRole(user, ["ADMIN", "STAFF", "PARTNER"]);
  if (!gate.ok) {
    return NextResponse.json(
      { ok: false, error: gate.error },
      { status: gate.status },
    );
  }
  const url = new URL(request.url);
  const format = url.searchParams.get("format") || "json";
  const state = await readNormalizedHubState();
  if (format === "csv") {
    const csv = exportProductsCsvForUser(state, gate.user);
    // Partner CSV must not include unlisted internals — helper already scopes
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="hub-export-${gate.user.role}.csv"`,
      },
    });
  }
  const json = exportPartnerSafeJson(state, gate.user);
  return NextResponse.json({ ok: true, export: json });
}
