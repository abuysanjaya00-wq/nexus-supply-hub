"use client";

import Link from "next/link";
import { useHubState } from "@/app/hub/use-hub-state";
import { EmptyState, PageHeader } from "../../ui";
import CustomerCrmCard from "../customer-crm-card";

export default function WhatsAppCustomersPage() {
  const state = useHubState();
  const customers = state.customers.filter((c) => c.whatsapp.trim());

  return (
    <div className="hub-panel">
      <PageHeader
        title="WhatsApp 客户管理"
        lede="登记国家、邮箱、WhatsApp、问卷与目录浏览记录。推送前须确认同意且未退订。"
        action={
          <Link href="/hub/leads/survey" className="hub-btn">
            登记合作问卷
          </Link>
        }
      />

      {customers.length === 0 ? (
        <EmptyState>暂无 WhatsApp 客户。</EmptyState>
      ) : (
        <div className="hub-stack">
          {customers.map((customer) => (
            <CustomerCrmCard
              key={customer.customer_id}
              customer={customer}
              channel="WhatsApp"
              communications={state.communications
                .filter((c) => c.customer_id === customer.customer_id)
                .slice(0, 5)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
