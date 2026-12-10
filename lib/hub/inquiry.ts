import type { HubProduct, InquiryTask, Supplier } from "@/lib/hub/types";

/** Local template draft — not an external AI API connection. */
export function draftInquiryBody(input: {
  product: HubProduct;
  supplier: Supplier;
  customization?: string;
}): string {
  const custom = input.customization?.trim() || input.product.customization;
  return [
    `您好，${input.supplier.contact || input.supplier.name}：`,
    "",
    `我们正在开发面向海外 Etsy 卖家的合作产品，希望了解贵司对「${input.product.name_cn} / ${input.product.name_en}」的供应能力。`,
    "",
    "请协助反馈：",
    `1) 含税出厂价（按 MOQ 阶梯）`,
    `2) MOQ 与交期（工作日）`,
    `3) 材料：${input.product.materials || "请说明"}`,
    `4) 工艺：${input.product.craft_notes || "请说明"}`,
    `5) 定制能力：${custom || "请说明可定制字段"}`,
    `6) 包装方案与物流建议`,
    "",
    "说明：本询盘由 ChinaSupply Hub 本地生成，需人工审核后才会发送；我们不会自动访问 1688 或自动代发消息。",
    "",
    "谢谢。",
  ].join("\n");
}

/** Heuristic extraction from pasted supplier reply — local only. */
export function extractQuoteFromReply(raw: string): InquiryTask["extracted"] {
  const text = raw.replace(/\s+/g, " ");
  const money = text.match(/(?:报价|单价|价格|CNY|￥|¥)\s*[:：]?\s*(\d+(?:\.\d+)?)/i);
  const moq = text.match(/(?:MOQ|起订|最小订量)\s*[:：]?\s*(\d+)/i);
  const lead = text.match(/(?:交期|工期|lead)\s*[:：]?\s*(\d+)\s*(?:天|日|days?)/i);
  const materials = pickSegment(text, /材料|材质/);
  const craft = pickSegment(text, /工艺|工序/);
  const customization = pickSegment(text, /定制|个性化/);
  const packaging = pickSegment(text, /包装/);
  const logistics = pickSegment(text, /物流|快递|运费/);

  return {
    quote_cny: money ? Number(money[1]) : null,
    moq: moq ? Number(moq[1]) : null,
    lead_days: lead ? Number(lead[1]) : null,
    materials,
    craft,
    customization,
    packaging,
    logistics,
  };
}

function pickSegment(text: string, label: RegExp) {
  const match = text.match(new RegExp(`(?:${label.source})\\s*[:：]?\\s*([^。；;]{2,40})`, "i"));
  return match?.[1]?.trim() ?? "";
}

export function compareInquiries(rows: InquiryTask[]) {
  return [...rows].sort((a, b) => {
    const aq = a.extracted.quote_cny ?? Number.POSITIVE_INFINITY;
    const bq = b.extracted.quote_cny ?? Number.POSITIVE_INFINITY;
    if (aq !== bq) return aq - bq;
    const al = a.extracted.lead_days ?? Number.POSITIVE_INFINITY;
    const bl = b.extracted.lead_days ?? Number.POSITIVE_INFINITY;
    return al - bl;
  });
}
