import SellerDetailClient from "./seller-detail-client";

export default async function SellerProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SellerDetailClient productId={id} />;
}
