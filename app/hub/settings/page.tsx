"use client";

import Link from "next/link";
import { PageHeader } from "../ui";

const LINKS = [
  {
    href: "/hub/settings/access",
    label: "账号权限",
    desc: "操作人、审批与营销同意开关",
  },
  {
    href: "/hub/settings/data",
    label: "数据管理",
    desc: "localStorage 规模与重置种子数据",
  },
  {
    href: "/hub/settings/evidence",
    label: "证据审核",
    desc: "询盘批准、推送同意与广告状态留痕",
  },
  {
    href: "/hub/settings/audit",
    label: "操作日志",
    desc: "完整业务操作审计列表",
  },
];

export default function SettingsIndexPage() {
  return (
    <div className="hub-panel">
      <PageHeader
        title="系统设置"
        lede="设置已拆为四个子入口；原有配置与审计能力全部保留。"
      />
      <ul className="hub-grid-2" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {LINKS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="hub-block" style={{ display: "block" }}>
              <h2 className="hub-block-title">{item.label}</h2>
              <p className="hub-muted">{item.desc}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
