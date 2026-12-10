"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { CS_TERMS } from "@/lib/workbench/sample-data";

export default function CsGlossary() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    if (!q) return CS_TERMS;
    return CS_TERMS.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.zh.includes(q) ||
        item.reply.toLowerCase().includes(q),
    );
  }, [deferred]);

  async function copyReply(term: string, reply: string) {
    try {
      await navigator.clipboard.writeText(reply);
      setCopied(term);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="wb-glossary">
      <label className="wb-field">
        <span>搜索术语</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="如：尺码、色差、退货…"
        />
      </label>

      <ul className="wb-term-list">
        {filtered.map((item) => (
          <li key={item.term} className="wb-term">
            <div className="wb-term-head">
              <div>
                <h2>{item.term}</h2>
                <p className="wb-term-zh">{item.zh}</p>
              </div>
              <button
                type="button"
                className="wb-chip"
                onClick={() => copyReply(item.term, item.reply)}
              >
                {copied === item.term ? "已复制" : "复制英文回复"}
              </button>
            </div>
            <p className="wb-term-reply">{item.reply}</p>
          </li>
        ))}
        {filtered.length === 0 ? (
          <li className="wb-empty">没有匹配的客服术语。</li>
        ) : null}
      </ul>
    </div>
  );
}
