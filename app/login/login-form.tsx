"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submitLabel = useMemo(() => {
    if (pending) return "正在登录…";
    return "登录";
  }, [pending]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;

      const destination =
        nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/products";
      router.push(destination);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "认证失败，请重试");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="listing-shell auth-shell">
      <div className="listing-atmosphere" aria-hidden="true" />

      <header className="listing-hero">
        <p className="listing-kicker">Nexus Supply</p>
        <h1 className="listing-brand">登录工作室</h1>
        <p className="listing-lede">
          使用已开通的运营账号进入产品大厅。账号由管理员邀请创建，不开放自助注册。
        </p>
      </header>

      <form className="listing-form" onSubmit={handleSubmit}>
        <label className="listing-field">
          <span className="listing-field-label">邮箱</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@studio.com"
            disabled={pending}
          />
        </label>

        <label className="listing-field">
          <span className="listing-field-label">密码</span>
          <span className="listing-field-hint">至少 6 位字符</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            disabled={pending}
          />
        </label>

        {error ? (
          <p className="listing-status is-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="listing-actions">
          <button
            type="submit"
            className="listing-btn listing-btn-primary"
            disabled={pending}
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
