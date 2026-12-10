import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

function parseAllowlist(): Set<string> {
  const raw = process.env.OPERATOR_EMAILS || "";
  return new Set(
    raw
      .split(/[,;\s]+/)
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Emails allowed to mutate shared catalogs / burn paid AI / export cost sheets. */
export function isOperatorEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowlist = parseAllowlist();
  if (allowlist.size === 0) return false;
  return allowlist.has(email.trim().toLowerCase());
}

/**
 * Shared product/supply mutations and paid AI must not be available to every
 * signed-up account. Fail closed when OPERATOR_EMAILS is unset.
 */
export async function requireOperator(): Promise<User> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("请先登录");
  }

  if (!isOperatorEmail(user.email)) {
    throw new Error("当前账号无运营权限，无法执行此操作");
  }

  return user;
}

export async function requireOperatorResult(): Promise<
  { ok: true; user: User } | { ok: false; error: string }
> {
  try {
    const user = await requireOperator();
    return { ok: true, user };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "无权限",
    };
  }
}
