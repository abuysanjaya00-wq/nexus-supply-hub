import { redirect } from "next/navigation";

/** 服务端登录系统已按要求移除，不再提供登录页 */
export default function PartnerLoginRemovedPage() {
  redirect("/seller");
}
