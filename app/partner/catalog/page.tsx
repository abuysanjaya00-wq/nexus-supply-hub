import { redirect } from "next/navigation";

/** 服务端登录与 /api/hub 会话已移除，避免假登录入口 */
export default function PartnerCatalogRedirectPage() {
  redirect("/seller");
}
