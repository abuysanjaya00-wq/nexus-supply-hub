import { redirect } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

/** 服务端登录已移除：详情改走本地演示卖家目录 */
export default async function PartnerCatalogDetailRedirectPage({
  params,
}: Props) {
  const { id } = await params;
  redirect(`/seller/${id}`);
}
