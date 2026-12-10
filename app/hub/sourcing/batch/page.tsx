"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { import1688LinksAsInquiryBatchAction } from "@/app/actions/hubActions";
import type { ProductCategoryTag } from "@/lib/hub/types";
import { PageHeader, PRODUCT_CATEGORIES } from "../../ui";

export default function Batch1688InquiryPage() {
  const [pending, startTransition] = useTransition();
  const [raw, setRaw] = useState("");
  const [category, setCategory] = useState<ProductCategoryTag>("Wedding");
  const [customization, setCustomization] = useState(
    "需要产品目录/POD 样册、规格表、MOQ、交期、可定制项与出厂价。",
  );
  const [message, setMessage] = useState("");

  const detected = useMemo(() => {
    const urls = Array.from(
      new Set(
        (raw.match(/https?:\/\/[^\s<>"']+/gi) || [])
          .map((u) => u.replace(/[),.;]+$/, ""))
          .filter((u) => /1688\.com|alibaba\.com/i.test(u)),
      ),
    );
    return urls.slice(0, 20);
  }, [raw]);

  return (
    <div className="hub-panel">
      <PageHeader
        title="20 链接批量询盘"
        lede="把 1688 采购助手筛出的商品链接贴进来（建议约 20 条）。系统写入产品并生成待审 AI 询盘正文——不会自动发送。"
        action={
          <Link href="/hub/market/etsy-1688" className="hub-btn hub-btn-ghost">
            回 Etsy 类目指令
          </Link>
        }
      />

      <section className="hub-block hub-stack">
        <label className="hub-field">
          <span>业务类目标签</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductCategoryTag)}
          >
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="hub-field">
          <span>询盘附加要求</span>
          <textarea
            rows={3}
            value={customization}
            onChange={(e) => setCustomization(e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>粘贴 1688 / Alibaba 链接（每行一条或混在文本中）</span>
          <textarea
            rows={12}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={"https://detail.1688.com/offer/....html\nhttps://detail.1688.com/offer/....html"}
          />
        </label>
        <p className="hub-muted">
          已识别 <strong>{detected.length}</strong> 条（最多写入 20 条）
        </p>
        {detected.length > 0 ? (
          <ul className="hub-list">
            {detected.map((u) => (
              <li key={u} className="hub-muted">
                {u}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="hub-btn-row">
          <button
            type="button"
            className="hub-btn"
            disabled={pending || detected.length === 0}
            onClick={() => {
              startTransition(() => {
                const res = import1688LinksAsInquiryBatchAction({
                  raw,
                  category,
                  customization,
                  max: 20,
                });
                if (!res.ok) {
                  setMessage(res.error);
                  return;
                }
                setMessage(
                  `已导入 ${res.urls} 链接：新品 ${res.createdProducts}，询盘草稿 ${res.createdInquiries}。请到询盘工作台审核后人工发送。`,
                );
              });
            }}
          >
            生成待审询盘
          </button>
          <Link href="/hub/inquiries" className="hub-btn hub-btn-ghost">
            打开询盘工作台
          </Link>
          <Link href="/hub/catalog-intake" className="hub-btn hub-btn-ghost">
            下一步：目录导入筛选
          </Link>
        </div>
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>
    </div>
  );
}
