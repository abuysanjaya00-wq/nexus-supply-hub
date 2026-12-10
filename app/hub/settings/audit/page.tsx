"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, PageHeader } from "../../ui";

export default function AuditSettingsPage() {
  const state = useHubState();
  return (
    <div className="hub-panel">
      <PageHeader
        title="操作日志"
        lede="重要业务操作的本地审计记录：创建、批准、发送标记、推送、同意变更等。"
      />
      <section className="hub-block">
        <div className="hub-table-wrap">
          <table className="hub-table">
            <thead>
              <tr>
                <th>时间</th>
                <th>操作人</th>
                <th>动作</th>
                <th>对象</th>
                <th>详情</th>
              </tr>
            </thead>
            <tbody>
              {state.audit.map((row) => (
                <tr key={row.id}>
                  <td>
                    {new Date(row.at).toLocaleString("zh-CN", {
                      timeZone: "Asia/Shanghai",
                    })}
                  </td>
                  <td>{row.actor}</td>
                  <td>
                    <Badge tone="accent">{row.action}</Badge>
                  </td>
                  <td>
                    {row.entity}/{row.entity_id}
                  </td>
                  <td>{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
