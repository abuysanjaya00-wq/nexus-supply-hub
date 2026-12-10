import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "合作目录入口",
  description: "服务端登录已移除，卖家目录请使用本地演示入口",
};

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
