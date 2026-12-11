import { redirect } from "next/navigation";

/** Removed: 1688选品记录 — keep URL so old bookmarks land on the live选品页. */
export default function SourcingPageRemoved() {
  redirect("/hub/market/etsy-1688");
}
