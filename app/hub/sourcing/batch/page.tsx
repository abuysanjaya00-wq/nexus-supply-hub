import { redirect } from "next/navigation";

/** Removed: 20链接批量询盘 — keep URL so old bookmarks land on目录导入. */
export default function SourcingBatchPageRemoved() {
  redirect("/hub/catalog-intake");
}
