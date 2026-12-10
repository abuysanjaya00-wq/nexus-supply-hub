"use client";

import { useMemo, useState, useTransition } from "react";
import {
  createCatalogPushAction,
  setCustomerConsentAction,
} from "@/app/actions/hubActions";
import {
  canPushMarketing,
  matchProductsForCustomer,
} from "@/lib/hub/matching";
import type { Customer, HubProduct } from "@/lib/hub/types";
import { Badge } from "../ui";

export default function PushPanel({
  customers,
  products,
  requireConsent,
}: {
  customers: Customer[];
  products: HubProduct[];
  requireConsent: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [customerId, setCustomerId] = useState(customers[0]?.customer_id ?? "");
  const [channel, setChannel] = useState<"WhatsApp" | "Email">("WhatsApp");
  const [message, setMessage] = useState("");

  const customer = useMemo(
    () => customers.find((c) => c.customer_id === customerId) ?? null,
    [customers, customerId],
  );

  const matched = useMemo(
    () => (customer ? matchProductsForCustomer(customer, products) : []),
    [customer, products],
  );

  const gate = customer ? canPushMarketing(customer) : null;

  return (
    <section className="hub-block hub-form">
      <h2 className="hub-block-title">匹配预览与推送</h2>
      <p className="hub-muted">
        系统仅记录推送意图，需人工复制发送。
        {requireConsent
          ? "当前已开启营销同意门槛：未同意或已退订客户不可推送。"
          : "营销同意门槛已关闭（仍建议先确认客户意愿）。"}
      </p>

      <label className="hub-field">
        <span>客户</span>
        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
        >
          {customers.map((c) => (
            <option key={c.customer_id} value={c.customer_id}>
              {c.name}（{c.customer_id}）
            </option>
          ))}
        </select>
      </label>

      {customer ? (
        <div className="hub-push-preview">
          <div className="hub-row-between">
            <p className="hub-meta">
              阶段 {customer.stage} · 类目{" "}
              {customer.main_categories.join("、") || "—"}
            </p>
            <Badge
              tone={
                customer.unsubscribed
                  ? "warn"
                  : customer.marketing_consent
                    ? "ok"
                    : "warn"
              }
            >
              {customer.unsubscribed
                ? "已退订"
                : customer.marketing_consent
                  ? "已同意营销"
                  : "未同意营销"}
            </Badge>
          </div>

          {gate && !gate.ok ? (
            <div className="hub-warn-banner" role="alert">
              <strong>同意门槛未通过</strong>
              <p>{gate.reason}</p>
            </div>
          ) : null}

          <h3 className="hub-subtitle">匹配产品预览</h3>
          {matched.length === 0 ? (
            <p className="hub-muted">
              没有与客户标签匹配且已批准的合作目录产品。
            </p>
          ) : (
            <ul className="hub-list">
              {matched.map((p) => (
                <li key={p.id}>
                  {p.name_cn} · {p.sku} · {p.category}
                </li>
              ))}
            </ul>
          )}

          <div className="hub-consent-row">
            <label className="hub-check">
              <input
                type="checkbox"
                checked={customer.marketing_consent && !customer.unsubscribed}
                disabled={pending || customer.unsubscribed}
                onChange={(e) => {
                  const next = e.target.checked;
                  startTransition(async () => {
                    await setCustomerConsentAction({
                      customer_id: customer.customer_id,
                      marketing_consent: next,
                      unsubscribed: false,
                    });
                    setMessage(next ? "已更新营销同意" : "已取消营销同意");
                  });
                }}
              />
              营销同意
            </label>
            <button
              type="button"
              className="hub-btn hub-btn-ghost hub-btn-sm"
              disabled={pending || customer.unsubscribed}
              onClick={() => {
                startTransition(async () => {
                  await setCustomerConsentAction({
                    customer_id: customer.customer_id,
                    marketing_consent: false,
                    unsubscribed: true,
                  });
                  setMessage("客户已退订，禁止后续营销推送");
                });
              }}
            >
              退订营销
            </button>
          </div>
        </div>
      ) : (
        <p className="hub-muted">请先选择客户。</p>
      )}

      <label className="hub-field">
        <span>推送渠道</span>
        <select
          value={channel}
          onChange={(e) =>
            setChannel(e.target.value as "WhatsApp" | "Email")
          }
        >
          <option value="WhatsApp">WhatsApp</option>
          <option value="Email">Email</option>
        </select>
      </label>

      <button
        type="button"
        className="hub-btn"
        disabled={pending || !customer}
        onClick={() => {
          if (!customer) return;
          startTransition(async () => {
            const res = await createCatalogPushAction({
              customer_id: customer.customer_id,
              channel,
            });
            if (!res.ok) {
              setMessage(res.error);
              return;
            }
            setMessage(`已记录目录推送（${res.count} 个产品），请人工外发`);
          });
        }}
      >
        {pending ? "处理中…" : "生成目录推送记录"}
      </button>

      {message ? <p className="hub-toast">{message}</p> : null}
    </section>
  );
}
