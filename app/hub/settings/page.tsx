"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader } from "../ui";
import SettingsForm from "./settings-form";

export default function SettingsPage() {
  const state = useHubState();
  return (
    <div className="hub-panel">
      <PageHeader
        title="16 系统设置"
        lede="权限开关、汇率与操作人配置。重要操作写入审计日志；不自动连接未授权外部平台。"
      />
      <SettingsForm settings={state.settings} />
      <section className="hub-block">
        <h2 className="hub-block-title">审计日志</h2>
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
                  <td>{row.action}</td>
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
