import { NextResponse } from "next/server";
import { getRequestHubUser } from "@/lib/hub/auth";
import { newId } from "@/lib/hub/ids";
import { updateHubState } from "@/lib/hub/store";
import {
  getPartnerProductForUser,
  readNormalizedHubState,
} from "@/lib/hub/server-rbac";
import type { AssetDownloadRecord } from "@/lib/hub/types";

export async function POST(request: Request) {
  const user = await getRequestHubUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    product_id?: string;
    file_type?: AssetDownloadRecord["file_type"];
  } | null;
  if (!body?.product_id || !body.file_type) {
    return NextResponse.json(
      { ok: false, error: "product_id and file_type required" },
      { status: 400 },
    );
  }
  const state = await readNormalizedHubState();
  const access = getPartnerProductForUser(state, user, body.product_id);
  if (!access.ok || !access.detail.can_download_assets) {
    return NextResponse.json(
      { ok: false, error: access.ok ? "Download forbidden" : access.error },
      { status: access.ok ? 403 : access.status },
    );
  }
  if (user.role === "PARTNER" && !user.customer_id) {
    return NextResponse.json({ ok: false, error: "Partner customer missing" }, { status: 403 });
  }
  let downloadId = "";
  await updateHubState(
    (s) => {
      downloadId = newId("dl");
      s.asset_downloads = s.asset_downloads ?? [];
      s.asset_downloads.unshift({
        id: downloadId,
        customer_id: user.customer_id || user.id,
        product_id: body.product_id!,
        file_type: body.file_type!,
        at: new Date().toISOString(),
      });
    },
    {
      actor: user.email,
      action: "create",
      entity: "asset_download",
      entity_id: downloadId,
      detail: `Download ${body.file_type} for ${body.product_id}`,
    },
  );
  const d = access.detail;
  const pack = {
    product_id: d.id,
    sku: d.sku,
    name_en: d.name_en,
    file_type: body.file_type,
    notice: "No purchase costs or supplier contacts included",
    content:
      body.file_type === "images"
        ? { gallery_urls: d.gallery_urls, image_ai_generated: d.image_ai_generated }
        : body.file_type === "description"
          ? { description_en: d.description_en, highlights: d.highlights }
          : body.file_type === "specs"
            ? {
                specs: d.specs,
                materials: d.materials,
                packaging: d.packaging,
                moq: d.moq,
                lead_days: d.lead_days,
              }
            : {
                title: d.name_en,
                description_en: d.description_en,
                listing_tips: d.etsy_listing_tips,
                etsy_use_cases: d.etsy_use_cases,
              },
  };
  return NextResponse.json({ ok: true, download_id: downloadId, pack });
}
