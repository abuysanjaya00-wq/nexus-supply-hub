import type { Metadata } from "next";
import HubShell from "./hub-shell";
import "./hub-crm.css";

export const metadata: Metadata = {
  title: "ChinaSupply Hub · 中国供应链与 Etsy 合作平台",
  description:
    "市场发现 → 1688 开发 → AI 询盘 → 核价图册 → 广告获客 → WhatsApp/邮箱 CRM → 同意后的目录推送。",
};

export default function HubLayout({ children }: { children: React.ReactNode }) {
  return <HubShell>{children}</HubShell>;
}
