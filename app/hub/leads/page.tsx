"use client";

import Link from "next/link";
import { convertLeadToCustomerAction } from "@/app/actions/hubActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";
import { useTransition } from "react";

export default function LeadsPage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();

  return (
    <div className="hub-panel">
      <PageHeader
        title="客户线索"
        lede="广告活动带来的潜在客户线索。可关联到客户档案；默认无营销同意。"
        action={
          <Link href="/hub/ads/etsy" className="hub-btn hub-link-btn">
            Etsy 合作广告
          </Link>
        }
      />
      {state.leads.length === 0 ? (
        <EmptyState>暂无线索。</EmptyState>
      ) : (
        <section className="hub-block">
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>联系方式</th>
                  <th>来源</th>
                  <th>活动</th>
                  <th>留言</th>
                  <th>客户档案</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {state.leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.name}</td>
                    <td>{lead.contact}</td>
                    <td>
                      <Badge>{lead.channel}</Badge>
                    </td>
                    <td>{lead.campaign}</td>
                    <td>{lead.message}</td>
                    <td>{lead.customer_id ?? "未关联"}</td>
                    <td>
                      {!lead.customer_id ? (
                        <button
                          type="button"
                          className="hub-btn hub-btn-ghost"
                          disabled={pending}
                          onClick={() =>
                            startTransition(async () => {
                              await convertLeadToCustomerAction(lead.id);
                            })
                          }
                        >
                          转入客户
                        </button>
                      ) : (
                        <Link
                          href={
                            lead.contact.includes("@")
                              ? "/hub/customers/email"
                              : "/hub/customers/whatsapp"
                          }
                          className="hub-foot-link"
                        >
                          查看客户
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
