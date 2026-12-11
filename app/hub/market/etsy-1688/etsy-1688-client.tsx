"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  getEtsyCategoryMeta,
  getEtsyChildren,
  getEtsyNode,
  searchEtsyCategories,
} from "@/lib/etsy/catalog";
import {
  formatMoneyRange,
  getCategoryPricingGuide,
  type CategoryPriceOption,
} from "@/lib/etsy/category-pricing";
import {
  BRIEF_MAX_CHARS,
  generate1688Brief,
} from "@/lib/etsy/generate-brief";
import type { EtsyCategoryNode } from "@/lib/etsy/types";
import { PageHeader, Badge } from "../../ui";

function suitabilityLabel(node: EtsyCategoryNode) {
  switch (node.suitability) {
    case "digital_non_physical":
      return { tone: "warn" as const, text: "非实物" };
    case "vintage_review":
      return { tone: "warn" as const, text: "Vintage核实" };
    case "restricted_dev":
      return { tone: "warn" as const, text: "暂不开发" };
    default:
      return { tone: "ok" as const, text: "可采购筛选" };
  }
}

function TreeNodeRow({
  node,
  depth,
  expanded,
  selectedId,
  leavesOnly,
  onToggle,
  onSelect,
}: {
  node: EtsyCategoryNode;
  depth: number;
  expanded: Set<number>;
  selectedId: number | null;
  leavesOnly: boolean;
  onToggle: (id: number) => void;
  onSelect: (id: number) => void;
}) {
  const children = getEtsyChildren(node.id);
  const open = expanded.has(node.id);
  const hasChildren = children.length > 0;
  const selected = selectedId === node.id;
  const suit = suitabilityLabel(node);

  if (leavesOnly && hasChildren) {
    // still show branch but only as expander, not selectable emphasis
  }

  return (
    <li>
      <div
        className={`etsy-tree-row${selected ? " is-selected" : ""}`}
        style={{ paddingLeft: `${0.35 + depth * 0.85}rem` }}
      >
        {hasChildren ? (
          <button
            type="button"
            className="etsy-tree-toggle"
            aria-expanded={open}
            onClick={() => onToggle(node.id)}
          >
            {open ? "▾" : "▸"}
          </button>
        ) : (
          <span className="etsy-tree-toggle spacer" />
        )}
        <button
          type="button"
          className="etsy-tree-label"
          onClick={() => onSelect(node.id)}
        >
          <span className="etsy-en">{node.name_en}</span>
          <span className="etsy-zh">{node.name_zh}</span>
        </button>
        <Badge tone={suit.tone}>{suit.text}</Badge>
      </div>
      {hasChildren && open ? (
        <ul className="etsy-tree-list">
          {children.map((child) => (
            <TreeNodeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              selectedId={selectedId}
              leavesOnly={leavesOnly}
              onToggle={onToggle}
              onSelect={onSelect}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export default function Etsy1688Client() {
  const meta = getEtsyCategoryMeta();
  const roots = useMemo(() => getEtsyChildren(null), []);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [leavesOnly, setLeavesOnly] = useState(false);
  const [regen, setRegen] = useState(0);
  const [priceOptionId, setPriceOptionId] =
    useState<CategoryPriceOption["id"]>("standard");
  const [copyMsg, setCopyMsg] = useState("");
  const [pending, startTransition] = useTransition();

  const selected = selectedId != null ? getEtsyNode(selectedId) : undefined;
  const pricing = useMemo(
    () => (selected ? getCategoryPricingGuide(selected) : null),
    [selected],
  );

  const searchHits = useMemo(() => {
    if (!query.trim()) return [];
    const hits = searchEtsyCategories(query, leavesOnly ? 120 : 60);
    return leavesOnly ? hits.filter((n) => n.is_leaf).slice(0, 60) : hits;
  }, [query, leavesOnly]);

  const brief = useMemo(() => {
    if (!selected) return null;
    return generate1688Brief(selected, regen, priceOptionId);
  }, [selected, regen, priceOptionId]);

  function toggle(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectNode(id: number) {
    startTransition(() => {
      setSelectedId(id);
      setRegen(0);
      setPriceOptionId("standard");
      setCopyMsg("");
      const node = getEtsyNode(id);
      if (!node) return;
      // expand ancestors
      setExpanded((prev) => {
        const next = new Set(prev);
        for (const pid of node.path_ids.slice(0, -1)) next.add(pid);
        return next;
      });
    });
  }

  function goParent() {
    if (!selected?.parent_id) return;
    selectNode(selected.parent_id);
  }

  function clearSelection() {
    setSelectedId(null);
    setCopyMsg("");
  }

  async function copyBrief() {
    if (!brief?.text) {
      setCopyMsg("没有可复制的指令");
      return;
    }
    try {
      await navigator.clipboard.writeText(brief.text);
      setCopyMsg(
        `已复制短指令（${brief.char_count}/${BRIEF_MAX_CHARS} 字）`,
      );
    } catch {
      setCopyMsg("复制失败：浏览器未授权剪贴板");
    }
  }

  const visibleRoots = leavesOnly
    ? roots
    : roots;

  return (
    <div className="hub-panel etsy-1688">
      <PageHeader
        title="Etsy 类目 · 1688 采购指令"
        lede={`按你选中的类目路径生成精准短指令（≤${BRIEF_MAX_CHARS} 字），不用父级模板词。过长会导致 1688 卡住或无法填入。末级类目更准。`}
      />

      <p className="hub-meta">
        节点 {meta.node_count} · 一级 {meta.top_level_count} · 最深 L
        {meta.max_level} · 核实状态 {meta.verification_status} · 来源{" "}
        {meta.source_url}
      </p>

      <div className="etsy-search-bar">
        <label className="hub-field" style={{ flex: 1 }}>
          <span>搜索类目（英文 / 中文 / 路径）</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="例如 Jewelry、项链、Home & Living > Wall Decor"
          />
        </label>
        <label className="etsy-check">
          <input
            type="checkbox"
            checked={leavesOnly}
            onChange={(e) => setLeavesOnly(e.target.checked)}
          />
          搜索只显示末级类目
        </label>
      </div>

      {searchHits.length > 0 ? (
        <section className="hub-block">
          <h2 className="hub-block-title">搜索结果（最多 60）</h2>
          <ul className="etsy-search-hits">
            {searchHits.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className="etsy-hit"
                  onClick={() => {
                    setQuery("");
                    selectNode(n.id);
                  }}
                >
                  <strong>{n.name_en}</strong>
                  <span>{n.name_zh}</span>
                  <em>{n.path_en.join(" > ")}</em>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="etsy-main-grid">
        <section className="hub-block etsy-tree-panel">
          <h2 className="hub-block-title">Etsy 类目树</h2>
          <ul className="etsy-tree-list root">
            {visibleRoots.map((node) => (
              <TreeNodeRow
                key={node.id}
                node={node}
                depth={0}
                expanded={expanded}
                selectedId={selectedId}
                leavesOnly={leavesOnly}
                onToggle={toggle}
                onSelect={selectNode}
              />
            ))}
          </ul>
        </section>

        <section className="hub-block etsy-selected-panel">
          <h2 className="hub-block-title">已选类目</h2>
          {!selected ? (
            <p className="hub-muted">请从左侧选择类目，或使用顶部搜索。</p>
          ) : (
            <div className="etsy-selected-body">
              <p>
                <strong>英文：</strong>
                {selected.name_en}
              </p>
              <p>
                <strong>中文：</strong>
                {selected.name_zh}
              </p>
              <p>
                <strong>路径：</strong>
                {selected.path_en.join(" > ")}
              </p>
              <p>
                <strong>层级：</strong>L{selected.level}
                {selected.is_leaf ? " · 末级" : " · 非末级"}
              </p>
              <p>
                <strong>适用性：</strong>
                {suitabilityLabel(selected).text}
              </p>
              {selected.suitability_note_zh ? (
                <p className="hub-warn-banner" role="status">
                  {selected.suitability_note_zh}
                </p>
              ) : null}
              {pricing ? (
                <div className="etsy-price-guide">
                  <p>
                    <strong>大概采购价区间：</strong>
                    {formatMoneyRange(pricing.wholesale_range_cny)}
                    <span className="hub-muted">
                      {" "}
                      · 规则 {pricing.matched_rule}
                    </span>
                  </p>
                  <p className="hub-meta">{pricing.disclaimer_zh}</p>
                  <p>
                    <strong>价格选项</strong>
                    （点选后写入短指令）
                  </p>
                  <div className="etsy-price-options" role="radiogroup">
                    {pricing.options.map((opt) => {
                      const active = priceOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`etsy-price-option${active ? " is-active" : ""}`}
                          onClick={() => setPriceOptionId(opt.id)}
                        >
                          <span className="etsy-price-option-title">
                            {opt.label_zh}
                          </span>
                          <span>
                            采购 {formatMoneyRange(opt.wholesale_cny)}
                          </span>
                          <span>
                            卖家约 {formatMoneyRange(opt.partner_usd)}
                          </span>
                          <span className="hub-muted">{opt.note_zh}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <div className="hub-btn-row">
                <button
                  type="button"
                  className="hub-btn hub-btn-ghost"
                  disabled={!selected.parent_id}
                  onClick={goParent}
                >
                  返回上级
                </button>
                <button
                  type="button"
                  className="hub-btn hub-btn-ghost"
                  onClick={clearSelection}
                >
                  重新选择
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="hub-block etsy-brief-panel">
        <div className="hub-row-between">
          <h2 className="hub-block-title">1688 短采购指令</h2>
          <div className="hub-btn-row">
            <button
              type="button"
              className="hub-btn"
              disabled={!brief || pending}
              onClick={() => void copyBrief()}
            >
              复制短指令
            </button>
            <button
              type="button"
              className="hub-btn hub-btn-ghost"
              disabled={!selected || pending}
              onClick={() => {
                setRegen((n) => n + 1);
                setCopyMsg("");
              }}
            >
              换一组关键词
            </button>
            <Link href="/hub/sourcing/batch" className="hub-btn hub-btn-ghost">
              下一步：粘贴约 20 条链接询盘
            </Link>
          </div>
        </div>
        {copyMsg ? <p className="hub-toast">{copyMsg}</p> : null}
        {!selected ? (
          <p className="hub-muted">选择类目后自动生成。</p>
        ) : (
          <>
            <p className="hub-meta">
              字数 {brief?.char_count ?? 0}/{BRIEF_MAX_CHARS}
              {brief && brief.char_count > BRIEF_MAX_CHARS
                ? " · 已截断"
                : " · 适合直接粘贴到 1688"}
            </p>
            <pre className="etsy-brief-pre etsy-brief-pre-short">
              {brief?.text}
            </pre>
          </>
        )}
        <p className="hub-muted">
          用法：复制短指令 → 粘贴到 1688 采购助手 → 选出约 20 款 → 到「20链接批量询盘」粘贴链接。
        </p>
      </section>
    </div>
  );
}
