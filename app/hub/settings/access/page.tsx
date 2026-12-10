"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader } from "../../ui";
import SettingsForm from "../settings-form";

export default function AccessSettingsPage() {
  const state = useHubState();
  return (
    <div className="hub-panel">
      <PageHeader
        title="账号权限"
        lede="本地单操作人模式：配置操作人名称、询盘审批与营销同意门槛。多用户权限将在服务端阶段扩展。"
      />
      <SettingsForm settings={state.settings} />
    </div>
  );
}
