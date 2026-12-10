import { readHubState } from "@/lib/hub/store";
import { EmptyState, PageHeader } from "../../ui";
import CustomerCrmCard from "../customer-crm-card";

export default async function WhatsAppCustomersPage() {
  const state = await readHubState();
  const customers = state.customers.filter((c) => c.whatsapp.trim());

  return (
    <div className="hub-panel">
      <PageHeader
        title="13 WhatsApp客户管理"
        lede="维护具备 WhatsApp 联系方式的客户档案、营销同意与沟通记录。推送前须确认同意且未退订。"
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
