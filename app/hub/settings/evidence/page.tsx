"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../../ui";

export default function EvidenceSettingsPage() {
  const state = useHubState();
  const inquiryEvidence = state.inquiries.filter(
    (i) => i.approved_at || i.sent_at || i.reply_imported_at,
  );
  const pushEvidence = state.pushes.filter((p) => p.consent_checked);
  const ads = state.ads;

  return (
    <div className="hub-panel">
      <PageHeader
        title="证据审核"
        lede="审阅询盘批准/发送、营销同意推送与广告素材状态，作为合规留痕入口。不自动外发。"
      />

      <section className="hub-block">
        <h2 className="hub-block-title">询盘证据</h2>
        {inquiryEvidence.length === 0 ? (
          <EmptyState>暂无批准或回复记录。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>状态</th>
                  <th>批准人</th>
                  <th>发送渠道</th>
                  <th>发送时间</th>
                </tr>
              </thead>
              <tbody>
                {inquiryEvidence.map((row) => (
                  <tr key={row.id}>
                    <td className="mono">{row.id}</td>
                    <td>
                      <Badge>{row.status}</Badge>
                    </td>
                    <td>{row.approved_by ?? "—"}</td>
                    <td>{row.channel}</td>
                    <td>
                      {row.sent_at
                        ? new Date(row.sent_at).toLocaleString("zh-CN", {
                            timeZone: "Asia/Shanghai",
                          })
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">同意后推送证据</h2>
        {pushEvidence.length === 0 ? (
          <EmptyState>暂无已校验同意的推送记录。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>推送</th>
                  <th>客户</th>
                  <th>渠道</th>
                  <th>产品数</th>
                  <th>时间</th>
                </tr>
              </thead>
              <tbody>
                {pushEvidence.map((row) => (
                  <tr key={row.id}>
                    <td className="mono">{row.id}</td>
                    <td>{row.customer_id}</td>
                    <td>{row.channel}</td>
                    <td>{row.product_ids.length}</td>
                    <td>
                      {new Date(row.sent_at).toLocaleString("zh-CN", {
                        timeZone: "Asia/Shanghai",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">广告素材状态</h2>
        <div className="hub-table-wrap">
          <table className="hub-table">
            <thead>
              <tr>
                <th>标题</th>
                <th>平台</th>
                <th>版本</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {ads.map((ad) => (
                <tr key={ad.id}>
                  <td>{ad.title}</td>
                  <td>{ad.platform}</td>
                  <td>{ad.version}</td>
                  <td>
                    <Badge>{ad.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
