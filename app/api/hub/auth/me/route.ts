import { NextResponse } from "next/server";
import { getRequestHubUser } from "@/lib/hub/auth";

export async function GET() {
  const user = await getRequestHubUser();
  if (!user) {
    return NextResponse.json({ ok: false, user: null }, { status: 401 });
  }
  return NextResponse.json({
    ok: true,
    user,
    auth_mode: "server_session_cookie",
  });
}
