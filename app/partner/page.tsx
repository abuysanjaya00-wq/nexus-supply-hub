import { redirect } from "next/navigation";

/** 服务端登录已移除：统一进入本地演示卖家目录 */
export default function PartnerIndexPage() {
  redirect("/seller");
}
