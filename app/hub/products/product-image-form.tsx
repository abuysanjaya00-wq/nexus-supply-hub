"use client";

import { useState, useTransition } from "react";
import { updateProductImageAction } from "@/app/actions/hubActions";
import type { HubProduct } from "@/lib/hub/types";

export default function ProductImageForm({ product }: { product: HubProduct }) {
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState(product.image_url || "");
  const [ai, setAi] = useState(Boolean(product.image_ai_generated));
  const [message, setMessage] = useState("");

  return (
    <form
      className="hub-form"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          await updateProductImageAction({
            id: product.id,
            image_url: url,
            image_ai_generated: ai,
          });
          setMessage(ai ? "图片已保存（AI 生成已标记）" : "图片已保存");
        });
      }}
    >
      <label className="hub-field">
        <span>图片 URL（本地/外链；无图床上传）</span>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://… 或留空"
        />
      </label>
      <label className="hub-check">
        <input
          type="checkbox"
          checked={ai}
          onChange={(e) => setAi(e.target.checked)}
        />
        AI 生成图（必须标记）
      </label>
      <button type="submit" className="hub-btn hub-btn-sm" disabled={pending}>
        保存图片关联
      </button>
      {message ? <p className="hub-toast">{message}</p> : null}
    </form>
  );
}
