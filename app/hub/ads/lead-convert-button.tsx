"use client";

import { useState, useTransition } from "react";
import { convertLeadToCustomerAction } from "@/app/actions/hubActions";

export default function LeadConvertButton({ leadId }: { leadId: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  return (
    <div className="hub-inline-actions">
      <button
        type="button"
        className="hub-btn hub-btn-sm"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            try {
              await convertLeadToCustomerAction(leadId);
              setMessage("已转入客户档案（默认无营销同意）");
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "转化失败");
            }
          });
        }}
      >
        {pending ? "转化中…" : "转为客户"}
      </button>
      {message ? <span className="hub-toast">{message}</span> : null}
    </div>
  );
}
