import { NextResponse } from "next/server";
import { HUB_SESSION_COOKIE, loginHubUser } from "@/lib/hub/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;
  if (!body?.email || !body?.password) {
    return NextResponse.json(
      { ok: false, error: "Email and password required" },
      { status: 400 },
    );
  }
  const result = await loginHubUser(body.email, body.password);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: 401 },
    );
  }
  const res = NextResponse.json({
    ok: true,
    user: result.user,
    auth_mode: "server_session_cookie",
    notice:
      "Server-validated session (httpOnly cookie + scrypt password hash). Not localStorage role switching.",
  });
  res.cookies.set(HUB_SESSION_COOKIE, result.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}
