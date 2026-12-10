"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, PageHeader } from "../ui";
import InquiryWorkbench from "./inquiry-workbench";

export default function InquiriesPage() {
  const state = useHubState();
  const pendingCount = state.inquiries.filter((i) =>
    ["草稿", "待审核"].includes(i.status),
  ).length;

  return (
    <div className="hub-panel">
      <PageHeader
        title="05 AI批量询盘 + 回复管理"
        lede="本地模板批量生成询盘 → 人工批准 → 手动复制发送 → 粘贴回复提取报价。强调：无自动发送。"
        action={
          <Badge tone={pendingCount ? "warn" : "ok"}>
            待审 {pendingCount} · 审批
            {state.settings.require_inquiry_approval ? "必开" : "可关"}
          </Badge>
        }
      />

      <InquiryWorkbench
        products={state.products}
        suppliers={state.suppliers}
        inquiries={state.inquiries}
        requireApproval={state.settings.require_inquiry_approval}
      />
    </div>
  );
}
