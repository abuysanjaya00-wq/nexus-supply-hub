import { readHubState } from "@/lib/hub/store";
import { EmptyState, PageHeader } from "../../ui";
import CustomerCrmCard from "../customer-crm-card";

export default async function EmailCustomersPage() {
  const state = await readHubState();
  const customers = state.customers.filter((c) => c.email.trim());

  return (
    <div className="hub-panel">
      <PageHeader
        title="14 邮箱客户管理"
        lede="维护具备邮箱的客户档案、营销同意与邮件沟通记录。目录推送受同意门槛约束。"
      />

      {customers.length === 0 ? (
        <EmptyState>暂无邮箱客户。</EmptyState>
      ) : (
        <div className="hub-stack">
          {customers.map((customer) => (
            <CustomerCrmCard
              key={customer.customer_id}
              customer={customer}
              channel="Email"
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
