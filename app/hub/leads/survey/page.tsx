"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { submitCooperationSurveyAction } from "@/app/actions/hubActions";
import type { ProductCategoryTag } from "@/lib/hub/types";
import { PageHeader, PRODUCT_CATEGORIES } from "../../ui";

export default function CooperationSurveyPage() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    whatsapp: "",
    email: "",
    country: "",
    etsy_shop_url: "",
    catalog_link: "/seller",
    monthly_orders: "",
    needs: "",
    marketing_consent: false,
    create_customer: true,
    categories: [] as ProductCategoryTag[],
  });

  function toggleCat(c: ProductCategoryTag) {
    setForm((f) => ({
      ...f,
      categories: f.categories.includes(c)
        ? f.categories.filter((x) => x !== c)
        : [...f.categories, c],
    }));
  }

  return (
    <div className="hub-panel">
      <PageHeader
        title="合作问卷登记"
        lede="Etsy 卖家经 WhatsApp / 广告进来后，在此登记国家、邮箱、WhatsApp、店铺与目录浏览情况，并写入客户管理。"
        action={
          <Link href="/hub/customers/whatsapp" className="hub-btn hub-btn-ghost">
            查看 WhatsApp 客户
          </Link>
        }
      />

      <form
        className="hub-block hub-form hub-stack"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(() => {
            const res = submitCooperationSurveyAction(form);
            if (res.ok === false) {
              setMessage(res.error);
              return;
            }
            const customerBit = res.customerId
              ? `，并创建客户 ${res.customerId}`
              : "";
            setMessage(`已登记线索 ${res.leadId}${customerBit}。`);
            setForm((f) => ({
              ...f,
              name: "",
              whatsapp: "",
              email: "",
              country: "",
              etsy_shop_url: "",
              monthly_orders: "",
              needs: "",
              categories: [],
              marketing_consent: false,
            }));
          });
        }}
      >
        <div className="hub-grid-2">
          <label className="hub-field">
            <span>店铺 / 联系人 *</span>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="hub-field">
            <span>国家 / 地区</span>
            <input
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              placeholder="United States / 日本 / …"
            />
          </label>
          <label className="hub-field">
            <span>WhatsApp</span>
            <input
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="+1…"
            />
          </label>
          <label className="hub-field">
            <span>邮箱</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label className="hub-field">
            <span>Etsy 店铺链接</span>
            <input
              value={form.etsy_shop_url}
              onChange={(e) =>
                setForm({ ...form, etsy_shop_url: e.target.value })
              }
            />
          </label>
          <label className="hub-field">
            <span>查看过的目录链接</span>
            <input
              value={form.catalog_link}
              onChange={(e) =>
                setForm({ ...form, catalog_link: e.target.value })
              }
            />
          </label>
          <label className="hub-field">
            <span>大概月单量</span>
            <input
              value={form.monthly_orders}
              onChange={(e) =>
                setForm({ ...form, monthly_orders: e.target.value })
              }
              placeholder="例如 50–200"
            />
          </label>
        </div>

        <fieldset className="hub-fieldset">
          <legend>感兴趣类目</legend>
          <div className="hub-check-list">
            {PRODUCT_CATEGORIES.map((c) => (
              <label key={c} className="hub-check">
                <input
                  type="checkbox"
                  checked={form.categories.includes(c)}
                  onChange={() => toggleCat(c)}
                />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="hub-field">
          <span>合作需求</span>
          <textarea
            rows={4}
            value={form.needs}
            onChange={(e) => setForm({ ...form, needs: e.target.value })}
            placeholder="想要的品类、定制、物流、样品等"
          />
        </label>

        <label className="hub-check">
          <input
            type="checkbox"
            checked={form.marketing_consent}
            onChange={(e) =>
              setForm({ ...form, marketing_consent: e.target.checked })
            }
          />
          客户同意接收目录 / 营销信息（未勾选则禁止推送）
        </label>
        <label className="hub-check">
          <input
            type="checkbox"
            checked={form.create_customer}
            onChange={(e) =>
              setForm({ ...form, create_customer: e.target.checked })
            }
          />
          同时写入客户管理（推荐）
        </label>

        <button type="submit" className="hub-btn" disabled={pending}>
          {pending ? "提交中…" : "提交问卷并登记"}
        </button>
        {message ? <p className="hub-toast">{message}</p> : null}
      </form>
    </div>
  );
}
