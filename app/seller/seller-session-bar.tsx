"use client";

import { useEffect, useState } from "react";
import {
  readSellerSession,
  writeSellerSession,
} from "@/app/actions/partnerCatalogActions";
import { useHubState } from "@/app/hub/use-hub-state";
import type { SellerSession } from "@/lib/hub/partner-catalog";

export default function SellerSessionBar({
  onChange,
}: {
  onChange?: (s: SellerSession) => void;
}) {
  const state = useHubState();
  const [session, setSession] = useState<SellerSession>({
    role: "public",
    customer_id: null,
  });

  useEffect(() => {
    const s = readSellerSession();
    setSession(s);
    onChange?.(s);
  }, [onChange]);

  function apply(next: SellerSession) {
    writeSellerSession(next);
    setSession(next);
    onChange?.(next);
  }

  return (
    <div className="seller-toolbar" style={{ marginBottom: 0 }}>
      <label className="seller-field">
        <span>Demo access role</span>
        <select
          value={session.role}
          onChange={(e) => {
            const role = e.target.value as SellerSession["role"];
            apply({
              role,
              customer_id:
                role === "partner"
                  ? session.customer_id ||
                    state.customers[0]?.customer_id ||
                    null
                  : null,
            });
          }}
        >
          <option value="public">Public Visitor</option>
          <option value="partner">Approved Partner</option>
          <option value="admin">Admin (local)</option>
        </select>
      </label>
      {session.role === "partner" ? (
        <label className="seller-field">
          <span>Partner Customer_ID</span>
          <select
            value={session.customer_id ?? ""}
            onChange={(e) =>
              apply({ role: "partner", customer_id: e.target.value })
            }
          >
            {state.customers.map((c) => (
              <option key={c.customer_id} value={c.customer_id}>
                {c.name} · {c.customer_id}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <div className="seller-field">
          <span>Scope</span>
          <div className="seller-meta" style={{ paddingTop: "0.65rem" }}>
            {session.role === "public"
              ? "Teaser products only"
              : "Full listed catalog (local admin)"}
          </div>
        </div>
      )}
    </div>
  );
}
