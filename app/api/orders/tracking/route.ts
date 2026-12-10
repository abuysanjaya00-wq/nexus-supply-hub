import { NextResponse } from "next/server";
import { getOrderById, shipOrder } from "@/lib/orders";
import { pushTrackingToPlatform } from "@/lib/platform-hooks";
import { createClient, createServiceClient } from "@/lib/supabase/server";

/**
 * POST /api/orders/tracking
 * Warehouse ships an order → status=shipped → platform push-back hook.
 *
 * Body: { orderId, tracking_number, carrier? }
 * Auth: logged-in cookie session (must own the order) OR Bearer CRON_SECRET.
 */
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    const cronSecret = process.env.CRON_SECRET || "";
    const isCron = Boolean(cronSecret && bearer === cronSecret);

    if (!isCron) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = (await request.json()) as {
      orderId?: string;
      tracking_number?: string;
      carrier?: string;
    };

    if (!body.orderId || !body.tracking_number?.trim()) {
      return NextResponse.json(
        { error: "orderId and tracking_number are required" },
        { status: 400 },
      );
    }

    if (!isCron) {
      const existing = await getOrderById(body.orderId);
      if (!existing) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || existing.user_id !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    let order;
    if (isCron) {
      const admin = createServiceClient();
      const tracking = body.tracking_number.trim();
      const { data, error } = await admin
        .from("orders")
        .update({
          tracking_number: tracking,
          carrier: body.carrier?.trim() ?? "",
          status: "shipped",
          shipped_at: new Date().toISOString(),
        })
        .eq("id", body.orderId)
        .select(
          "id, user_id, store_id, product_id, sku, quantity, reseller_name, recipient_name, address_line1, address_line2, city, state_region, country, postal_code, phone, status, tracking_number, carrier, platform_order_id, platform, notes, shipped_at, created_at, updated_at",
        )
        .single();
      if (error) throw error;
      order = data;
    } else {
      order = await shipOrder({
        orderId: body.orderId,
        tracking_number: body.tracking_number,
        carrier: body.carrier,
      });
    }

    const platformPush = await pushTrackingToPlatform(
      order as Parameters<typeof pushTrackingToPlatform>[0],
    );

    return NextResponse.json({
      ok: true,
      order,
      platformPush,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Tracking update failed",
      },
      { status: 500 },
    );
  }
}

/** GET /api/orders/tracking?id=... — inspect a single order (owner only). */
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }
    const order = await getOrderById(id);
    if (!order || order.user_id !== user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, order });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lookup failed" },
      { status: 500 },
    );
  }
}
