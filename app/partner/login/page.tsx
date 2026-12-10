"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function PartnerLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/partner/catalog";
  const [email, setEmail] = useState("partner@test.local");
  const [password, setPassword] = useState("TestPartner!234");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/hub/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Login failed");
        return;
      }
      router.push(next.startsWith("/") ? next : "/partner/catalog");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="seller-shell" style={{ maxWidth: 480 }}>
      <h1 className="seller-brand">Partner sign in</h1>
      <p className="seller-sub">
        Server session login (httpOnly cookie). TEST accounts:
        partner@test.local / admin@test.local / staff@test.local
      </p>
      <div className="seller-demo">
        Passwords are hashed with scrypt on the server. Changing localStorage
        cannot elevate roles.
      </div>
      <form
        className="seller-panel"
        onSubmit={onSubmit}
        style={{ display: "grid", gap: "0.75rem" }}
      >
        <label className="seller-field">
          <span>Email</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
          />
        </label>
        <label className="seller-field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error ? <p style={{ color: "#b45309" }}>{error}</p> : null}
        <button type="submit" className="seller-btn" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

export default function PartnerLoginPage() {
  return (
    <div className="seller-root">
      <Suspense>
        <PartnerLoginForm />
      </Suspense>
    </div>
  );
}
