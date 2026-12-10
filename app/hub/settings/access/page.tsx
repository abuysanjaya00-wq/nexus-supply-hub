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
        lede="本地单操作人模式：配置操作人名称、询盘审批与营销同意门槛。服务端登录已按要求移除。"
      />
      <div className="hub-warn-banner" role="alert">
        <strong>非真实访问控制</strong>
        <p>
          当前无登录、无服务端角色隔离（服务端 Session 登录已移除）。设置仅影响本机工作流开关（询盘审批 /
          营销同意）。任何能打开本页的人可读写 localStorage；不得将本页当作 RBAC 已实现。
        </p>
      </div>
      <SettingsForm settings={state.settings} />
    </div>
  );
}
