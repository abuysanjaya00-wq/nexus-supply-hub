"use client";

import { useState, useTransition } from "react";
import { upsertSupplierAction } from "@/app/actions/hubActions";
import type { ProductCategoryTag, Supplier } from "@/lib/hub/types";
import { PRODUCT_CATEGORIES } from "../ui";

const empty = {
  name: "",
  contact: "",
  wechat: "",
  phone: "",
  email: "",
  region: "",
  categories: [] as ProductCategoryTag[],
  crafts: "",
  moq_typical: 50,
  lead_days_typical: 14,
  notes: "",
  verified: false,
};

export default function SupplierForm({
  editing,
  onDone,
}: {
  editing?: Supplier | null;
  onDone?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState(() =>
    editing
      ? {
          name: editing.name,
          contact: editing.contact,
          wechat: editing.wechat,
          phone: editing.phone,
          email: editing.email,
          region: editing.region,
          categories: editing.categories,
          crafts: editing.crafts.join(", "),
          moq_typical: editing.moq_typical,
          lead_days_typical: editing.lead_days_typical,
          notes: editing.notes,
          verified: editing.verified,
        }
      : empty,
  );

  function toggleCategory(category: ProductCategoryTag) {
    setForm((f) => ({
      ...f,
      categories: f.categories.includes(category)
        ? f.categories.filter((c) => c !== category)
        : [...f.categories, category],
    }));
  }

  return (
    <form
      className="hub-block hub-form"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await upsertSupplierAction({
            id: editing?.id,
            name: form.name,
            contact: form.contact,
            wechat: form.wechat,
            phone: form.phone,
            email: form.email,
            region: form.region,
            categories: form.categories,
            crafts: form.crafts
              .split(/[,，]/)
              .map((x) => x.trim())
              .filter(Boolean),
            moq_typical: form.moq_typical,
            lead_days_typical: form.lead_days_typical,
            notes: form.notes,
            verified: form.verified,
          });
          if (!res.ok) {
            setMessage("error" in res ? res.error : "保存失败");
            return;
          }
          setMessage(editing ? "供应商已更新" : "供应商已创建");
          if (!editing) setForm(empty);
          onDone?.();
        });
      }}
    >
      <h2 className="hub-block-title">
        {editing ? `编辑 · ${editing.name}` : "新建供应商"}
      </h2>
      <label className="hub-field">
        <span>名称</span>
        <input
          required
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
      </label>
      <div className="hub-grid-2">
        <label className="hub-field">
          <span>联系人</span>
          <input
            value={form.contact}
            onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
          />
        </label>
        <label className="hub-field">
          <span>微信</span>
          <input
            value={form.wechat}
            onChange={(e) => setForm((f) => ({ ...f, wechat: e.target.value }))}
          />
        </label>
        <label className="hub-field">
          <span>电话</span>
          <input
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
        </label>
        <label className="hub-field">
          <span>邮箱</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
        </label>
      </div>
      <label className="hub-field">
        <span>地区</span>
        <input
          value={form.region}
          onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
          placeholder="浙江义乌 / 广东东莞…"
        />
      </label>
      <fieldset className="hub-field">
        <legend>类目</legend>
        <div className="hub-chip-list">
          {PRODUCT_CATEGORIES.map((c) => (
            <label key={c} className="hub-check">
              <input
                type="checkbox"
                checked={form.categories.includes(c)}
                onChange={() => toggleCategory(c)}
              />
              {c}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="hub-field">
        <span>工艺（逗号分隔）</span>
        <input
          value={form.crafts}
          onChange={(e) => setForm((f) => ({ ...f, crafts: e.target.value }))}
          placeholder="激光雕刻, 实木切割"
        />
      </label>
      <div className="hub-grid-2">
        <label className="hub-field">
          <span>典型 MOQ</span>
          <input
            type="number"
            min={1}
            value={form.moq_typical}
            onChange={(e) =>
              setForm((f) => ({ ...f, moq_typical: Number(e.target.value) || 1 }))
            }
          />
        </label>
        <label className="hub-field">
          <span>典型交期（天）</span>
          <input
            type="number"
            min={1}
            value={form.lead_days_typical}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                lead_days_typical: Number(e.target.value) || 1,
              }))
            }
          />
        </label>
      </div>
      <label className="hub-field">
        <span>备注 / 工厂证据</span>
        <textarea
          rows={3}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          placeholder="勾选「已核实」前须填写工厂地址、实地照片说明或合规证据…"
        />
      </label>
      <label className="hub-check">
        <input
          type="checkbox"
          checked={form.verified}
          onChange={(e) =>
            setForm((f) => ({ ...f, verified: e.target.checked }))
          }
        />
        已核实工厂（无证据不得勾选）
      </label>
      <button type="submit" className="hub-btn" disabled={pending}>
        {pending ? "保存中…" : editing ? "更新供应商" : "创建供应商"}
      </button>
      {message ? <p className="hub-toast">{message}</p> : null}
    </form>
  );
}
