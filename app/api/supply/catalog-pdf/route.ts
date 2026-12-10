import { NextResponse } from "next/server";
import { requireOperatorResult } from "@/lib/auth/operators";
import { buildCatalogPdf } from "@/lib/catalog-pdf";
import { getSupplySkusByIds } from "@/lib/supply-store";

export async function POST(request: Request) {
  const auth = await requireOperatorResult();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const body = (await request.json()) as { ids?: string[] };
  if (!body.ids?.length) {
    return NextResponse.json({ error: "请先勾选 SKU" }, { status: 400 });
  }

  const skus = await getSupplySkusByIds(body.ids);
  const file = await buildCatalogPdf(skus);
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="nexus-whatsapp-lookbook.pdf"',
    },
  });
}
