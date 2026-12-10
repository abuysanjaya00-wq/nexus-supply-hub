"use client";

import { useState } from "react";
import type { Supplier } from "@/lib/hub/types";
import SupplierForm from "./supplier-form";

export default function SupplierEditor({ supplier }: { supplier: Supplier }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        className="hub-btn hub-btn-ghost"
        onClick={() => setOpen(true)}
      >
        编辑
      </button>
    );
  }

  return (
    <div className="hub-stack">
      <SupplierForm editing={supplier} onDone={() => setOpen(false)} />
      <button
        type="button"
        className="hub-btn hub-btn-ghost"
        onClick={() => setOpen(false)}
      >
        收起
      </button>
    </div>
  );
}
