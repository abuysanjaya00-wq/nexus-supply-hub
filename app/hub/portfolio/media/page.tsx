"use client";

import { useMemo, useState, useTransition } from "react";
import { upsertProductMediaAssetAction } from "@/app/actions/portfolioActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState } from "@/app/hub/ui";
import {
  MEDIA_CATEGORIES,
  evaluateSellerPack,
  normalizeMediaStatus,
} from "@/lib/hub/portfolio";
import type {
  MediaAssetCategory,
  MediaAssetStatus,
  MediaLicenseStatus,
} from "@/lib/hub/types";
import { PortfolioShell } from "../portfolio-shell";

export default function PortfolioMediaPage() {
  const state = useHubState();
  const [pending, start] = useTransition();
  const [productId, setProductId] = useState("");
  const [filename, setFilename] = useState("");
  const [category, setCategory] = useState<MediaAssetCategory>("Original");
  const [license, setLicense] = useState<MediaLicenseStatus>("未核实");
  const [allowReseller, setAllowReseller] = useState(false);
  const [isReal, setIsReal] = useState(false);
  const [isAi, setIsAi] = useState(false);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [format, setFormat] = useState("jpg");
  const [sizeBytes, setSizeBytes] = useState("");
  const [message, setMessage] = useState("");
  const [packProductId, setPackProductId] = useState("");

  const assets = state.product_media_assets ?? [];
  const forProduct = useMemo(
    () =>
      productId
        ? assets.filter((a) => a.product_id === productId)
        : assets.slice(0, 40),
    [assets, productId],
  );

  const packProduct =
    state.products.find((p) => p.id === packProductId) ||
    state.products.find((p) => p.id === productId) ||
    null;
  const pack = packProduct
    ? evaluateSellerPack(packProduct, assets)
    : null;

  return (
    <PortfolioShell
      title="产品图片素材中心"
      lede="素材元数据必须关联正式 Product_ID。未授权不得标为可提供给卖家；1688 图默认无转授权；禁止长期 Base64 写入 localStorage。当前仅元数据 + 待存储状态。"
    >
      <CalloutStorage />

      <section className="hub-block">
        <h2 className="hub-block-title">登记素材元数据</h2>
        <div className="hub-form-grid">
          <label className="hub-field">
            <span>Product_ID</span>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              <option value="">选择正式产品</option>
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_cn}
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>文件名</span>
            <input
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="sample.jpg"
            />
          </label>
          <label className="hub-field">
            <span>类别</span>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as MediaAssetCategory)
              }
            >
              {MEDIA_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>授权状态</span>
            <select
              value={license}
              onChange={(e) =>
                setLicense(e.target.value as MediaLicenseStatus)
              }
            >
              {(
                [
                  "未核实",
                  "待供应商确认",
                  "已授权",
                  "限制使用",
                  "未授权",
                  "已过期",
                ] as MediaLicenseStatus[]
              ).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>宽 × 高</span>
            <div className="hub-inline-actions">
              <input
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                placeholder="宽"
              />
              <input
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="高"
              />
            </div>
          </label>
          <label className="hub-field">
            <span>格式 / 大小(bytes)</span>
            <div className="hub-inline-actions">
              <input
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              />
              <input
                value={sizeBytes}
                onChange={(e) => setSizeBytes(e.target.value)}
              />
            </div>
          </label>
        </div>
        <div className="hub-consent-row">
          <label>
            <input
              type="checkbox"
              checked={allowReseller}
              onChange={(e) => setAllowReseller(e.target.checked)}
            />{" "}
            允许转交 Etsy 合作卖家
          </label>
          <label>
            <input
              type="checkbox"
              checked={isReal}
              onChange={(e) => setIsReal(e.target.checked)}
              disabled={isAi}
            />{" "}
            真实实拍
          </label>
          <label>
            <input
              type="checkbox"
              checked={isAi}
              onChange={(e) => {
                setIsAi(e.target.checked);
                if (e.target.checked) setIsReal(false);
              }}
            />{" "}
            AI 辅助编辑（不得标为实拍）
          </label>
        </div>
        <label className="hub-field">
          <span>本地文件（仅读取尺寸元数据，不入库文件体）</span>
          <input
            type="file"
            accept="image/*,video/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setFilename(file.name);
              setFormat((file.name.split(".").pop() || "").toLowerCase());
              setSizeBytes(String(file.size));
              if (file.type.startsWith("image/")) {
                const url = URL.createObjectURL(file);
                const img = new Image();
                img.onload = () => {
                  setWidth(String(img.naturalWidth));
                  setHeight(String(img.naturalHeight));
                  URL.revokeObjectURL(url);
                };
                img.src = url;
              }
              setMessage(
                "已读取本地文件元数据；文件本身未上传到对象存储（待接入）。",
              );
            }}
          />
        </label>
        <div className="hub-inline-actions">
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || !productId || !filename.trim()}
            onClick={() =>
              start(() => {
                const desired: MediaAssetStatus =
                  license === "已授权" && allowReseller
                    ? "可提供给合作卖家"
                    : license === "未核实"
                      ? "可内部参考"
                      : "待授权";
                const res = upsertProductMediaAssetAction({
                  product_id: productId,
                  filename,
                  category,
                  license_status: license,
                  allow_reseller: allowReseller,
                  allow_commercial: allowReseller,
                  is_real_photo: isReal && !isAi,
                  is_ai_assisted: isAi,
                  width: width ? Number(width) : null,
                  height: height ? Number(height) : null,
                  size_bytes: sizeBytes ? Number(sizeBytes) : null,
                  format,
                  status: normalizeMediaStatus(license, desired, allowReseller),
                  storage_status: "pending_upload",
                  license_note:
                    license === "未核实"
                      ? "默认未核实；不得假定 1688 转授权"
                      : "",
                });
                setMessage(
                  res.ok
                    ? `已登记素材 ${res.asset_id}`
                    : `失败：${res.error}`,
                );
              })
            }
          >
            保存素材元数据
          </button>
        </div>
        {message ? <p className="hub-note">{message}</p> : null}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">素材列表</h2>
        {forProduct.length === 0 ? (
          <EmptyState>无素材元数据。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>文件</th>
                  <th>产品</th>
                  <th>类别</th>
                  <th>授权</th>
                  <th>状态</th>
                  <th>实拍/AI</th>
                  <th>尺寸</th>
                  <th>存储</th>
                </tr>
              </thead>
              <tbody>
                {forProduct.map((a) => (
                  <tr key={a.asset_id}>
                    <td>{a.filename}</td>
                    <td className="hub-meta">{a.product_id}</td>
                    <td>{a.category}</td>
                    <td>
                      <Badge
                        tone={
                          a.license_status === "已授权"
                            ? "ok"
                            : a.license_status === "未授权"
                              ? "warn"
                              : "neutral"
                        }
                      >
                        {a.license_status}
                      </Badge>
                    </td>
                    <td>{a.status}</td>
                    <td>
                      {a.is_real_photo ? "实拍" : "非实拍"}
                      {a.is_ai_assisted ? " · AI辅助" : ""}
                    </td>
                    <td>
                      {a.width && a.height
                        ? `${a.width}×${a.height}`
                        : "—"}{" "}
                      {a.format}
                    </td>
                    <td className="hub-meta">{a.storage_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">卖家素材包（框架）</h2>
        <label className="hub-field">
          <span>检查产品</span>
          <select
            value={packProductId || productId}
            onChange={(e) => setPackProductId(e.target.value)}
          >
            <option value="">选择产品</option>
            {state.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name_cn}
              </option>
            ))}
          </select>
        </label>
        {pack && packProduct ? (
          <div className="hub-push-preview">
            <div className="hub-row-between">
              <strong>{packProduct.name_cn}</strong>
              <Badge tone={pack.ok ? "ok" : "warn"}>{pack.tier}</Badge>
            </div>
            <p className="hub-meta">
              可导出素材 {pack.eligible_asset_ids.length} 张（仅已授权且允许转交）
            </p>
            {pack.missing.length ? (
              <ul className="hub-list">
                {pack.missing.map((m) => (
                  <li key={m} className="hub-list-item">
                    {m}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="hub-note">导出检查通过（ZIP 打包待文件存储接入后实现）。</p>
            )}
            <button type="button" className="hub-btn hub-btn-sm" disabled>
              导出 ZIP（待存储服务）
            </button>
          </div>
        ) : (
          <EmptyState>选择产品以查看素材包完整度。</EmptyState>
        )}
      </section>
    </PortfolioShell>
  );
}

function CalloutStorage() {
  return (
    <div className="hub-warn-banner" role="status">
      <strong>图片文件存储现状</strong>
      <p>
        Hub 无对象存储接入；catalog_archives 仅允许小附件。本中心只存元数据（
        storage_status=metadata_only / pending_upload），禁止把大量图片 Base64
        写入 localStorage。正式方案需用户批准后再接（如 Vercel Blob / 既有存储）。
      </p>
    </div>
  );
}
