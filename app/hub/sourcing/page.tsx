import { Suspense } from "react";
import SourcingClient from "./sourcing-client";

export default function SourcingPage() {
  return (
    <Suspense fallback={<div className="hub-panel hub-muted">加载中…</div>}>
      <SourcingClient />
    </Suspense>
  );
}
