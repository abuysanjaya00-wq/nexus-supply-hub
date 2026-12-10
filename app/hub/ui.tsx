import type {
  InquiryChannel,
  ProductCategoryTag,
  ProductLifecycleStatus,
} from "@/lib/hub/types";

export const PRODUCT_CATEGORIES: ProductCategoryTag[] = [
  "Wedding",
  "Home Decor",
  "Pet Memorial",
  "Jewelry",
  "Baby",
  "Wood Craft",
  "Other",
];

export const PRODUCT_LIFECYCLE_STATUSES: ProductLifecycleStatus[] = [
  "待研究",
  "待询盘",
  "询盘中",
  "待核实",
  "已核价",
  "已自测",
  "可上架",
  "淘汰",
];

export const INQUIRY_CHANNELS: InquiryChannel[] = [
  "手动复制",
  "邮件草稿",
  "线下微信",
];

export function PageHeader({
  title,
  lede,
  action,
}: {
  title: string;
  lede: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="hub-page-header">
      <div>
        <h1 className="hub-page-title">{title}</h1>
        <p className="hub-page-lede">{lede}</p>
      </div>
      {action ? <div className="hub-page-action">{action}</div> : null}
    </header>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "ok" | "warn" | "accent";
}) {
  return <span className={`hub-badge is-${tone}`}>{children}</span>;
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="hub-empty">{children}</div>;
}

export function statusTone(
  status: string,
): "neutral" | "ok" | "warn" | "accent" {
  if (["已批准", "已入库", "可上架", "已核价", "已自测"].includes(status)) {
    return "ok";
  }
  if (["待审核", "待核实", "询盘中", "待询盘"].includes(status)) {
    return "warn";
  }
  if (["已发送", "已回复", "已批准"].includes(status)) {
    return "accent";
  }
  return "neutral";
}
