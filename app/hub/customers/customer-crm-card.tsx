"use client";

import { useState, useTransition } from "react";
import {
  addCommunicationAction,
  setCustomerConsentAction,
} from "@/app/actions/hubActions";
import type { CommunicationLog, Customer } from "@/lib/hub/types";
import { Badge } from "../ui";

export default function CustomerCrmCard({
  customer,
  communications,
  channel,
}: {
  customer: Customer;
  communications: CommunicationLog[];
  channel: "WhatsApp" | "Email";
}) {
  const [pending, startTransition] = useTransition();
  const [summary, setSummary] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(customer.marketing_consent);
  const [unsubscribed, setUnsubscribed] = useState(customer.unsubscribed);

  const contact =
    channel === "WhatsApp" ? customer.whatsapp : customer.email;

  return (
    <article className="hub-block">
      <div className="hub-row-between">
        <div>
          <h2 className="hub-block-title">{customer.name}</h2>
          <p className="hub-meta">
            {customer.customer_id} · {contact}
            {customer.country ? ` · ${customer.country}` : ""}
          </p>
        </div>
        <Badge tone="accent">{customer.stage}</Badge>
      </div>
      <p className="hub-muted">{customer.product_needs}</p>
      <p className="hub-meta">
        邮箱：{customer.email || "—"} · WhatsApp：{customer.whatsapp || "—"}
      </p>
      <p className="hub-meta">
        类目：{customer.main_categories.join("、") || "—"} · 来源：
        {customer.source}
        {customer.catalog_link_viewed
          ? ` · 目录：${customer.catalog_link_viewed}`
          : ""}
      </p>
      {customer.survey_answers ? (
        <pre className="hub-muted" style={{ whiteSpace: "pre-wrap" }}>
          {customer.survey_answers}
        </pre>
      ) : null}

      <div className="hub-consent-row">
        <label className="hub-check">
          <input
            type="checkbox"
            checked={consent && !unsubscribed}
            disabled={pending || unsubscribed}
            onChange={(e) => {
              const next = e.target.checked;
              setConsent(next);
              startTransition(async () => {
                await setCustomerConsentAction({
                  customer_id: customer.customer_id,
                  marketing_consent: next,
                  unsubscribed: false,
                });
                setMessage(next ? "已记录营销同意" : "已取消营销同意");
              });
            }}
          />
          营销同意
        </label>
        <label className="hub-check">
          <input
            type="checkbox"
            checked={unsubscribed}
            disabled={pending}
            onChange={(e) => {
              const next = e.target.checked;
              setUnsubscribed(next);
              if (next) setConsent(false);
              startTransition(async () => {
                await setCustomerConsentAction({
                  customer_id: customer.customer_id,
                  marketing_consent: next ? false : consent,
                  unsubscribed: next,
                });
                setMessage(next ? "已退订营销" : "已取消退订");
              });
            }}
          />
          退订
        </label>
      </div>

      <form
        className="hub-form hub-form-compact"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await addCommunicationAction({
              customer_id: customer.customer_id,
              channel,
              summary,
            });
            if (!res.ok) {
              setMessage(res.error);
              return;
            }
            setSummary("");
            setMessage("沟通记录已添加");
          });
        }}
      >
        <label className="hub-field">
          <span>新增 {channel} 沟通摘要</span>
          <textarea
            required
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </label>
        <button type="submit" className="hub-btn hub-btn-sm" disabled={pending}>
          记录沟通
        </button>
      </form>

      <div className="hub-comms">
        <h3 className="hub-subtitle">近期沟通</h3>
        {communications.length === 0 ? (
          <p className="hub-muted">暂无记录</p>
        ) : (
          <ul className="hub-list">
            {communications.map((row) => (
              <li key={row.id}>
                <span className="hub-meta">
                  {new Date(row.at).toLocaleString("zh-CN", {
                    timeZone: "Asia/Shanghai",
                  })}{" "}
                  · {row.channel}
                </span>
                <p>{row.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {message ? <p className="hub-toast">{message}</p> : null}
    </article>
  );
}
