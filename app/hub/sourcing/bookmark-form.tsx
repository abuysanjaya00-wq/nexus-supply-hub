"use client";

import { useState, useTransition } from "react";
import { addSearchBookmarkAction } from "@/app/actions/hubActions";
import type { ProductCategoryTag } from "@/lib/hub/types";
import { PRODUCT_CATEGORIES } from "../ui";

export default function BookmarkForm() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState<ProductCategoryTag>("Wedding");
  const [notes, setNotes] = useState("");

  return (
    <form
      className="hub-block hub-form"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await addSearchBookmarkAction({
            keyword,
            category,
            notes,
          });
          if (!res.ok) {
            setMessage(res.error);
            return;
          }
          setKeyword("");
          setNotes("");
          setMessage("已保存人工检索书签（系统不会自动访问 1688）");
        });
      }}
    >
      <h2 className="hub-block-title">记录 1688 人工搜索</h2>
      <p className="hub-muted">
        仅存档运营人员在浏览器中完成的检索线索。系统永不自动登录、爬取或绕过
        1688 平台限制。
      </p>
      <label className="hub-field">
        <span>关键词</span>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="例如：婚礼木质席位卡 激光刻字"
          required
        />
      </label>
      <label className="hub-field">
        <span>类目</span>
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
        <span>备注</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="工厂线索、工艺观察、需人工跟进事项…"
        />
      </label>
      <button type="submit" className="hub-btn" disabled={pending}>
        {pending ? "保存中…" : "添加搜索书签"}
      </button>
      {message ? <p className="hub-toast">{message}</p> : null}
    </form>
  );
}
