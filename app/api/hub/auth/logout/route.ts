import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { HUB_SESSION_COOKIE, logoutHubSession } from "@/lib/hub/auth";

export async function POST() {
  const jar = await cookies();
  const token = jar.get(HUB_SESSION_COOKIE)?.value;
  await logoutHubSession(token);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(HUB_SESSION_COOKIE, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
  return res;
}
