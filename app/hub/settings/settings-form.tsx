"use client";

import { useState, useTransition } from "react";
import {
  resetHubSeedAction,
  updateSettingsAction,
} from "@/app/actions/hubActions";
import type { HubSettings } from "@/lib/hub/types";

export default function SettingsForm({ settings }: { settings: HubSettings }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    operator_name: settings.operator_name,
    fx_cny_to_usd: settings.fx_cny_to_usd,
    require_inquiry_approval: settings.require_inquiry_approval,
    require_marketing_consent: settings.require_marketing_consent,
  });

  return (
    <div className="hub-stack">
      <form
        className="hub-block hub-form"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await updateSettingsAction(form);
            setMessage(res.ok ? "设置已保存" : "保存失败");
          });
        }}
      >
        <label className="hub-field">
          <span>操作人名称</span>
          <input
            value={form.operator_name}
            onChange={(e) =>
              setForm((f) => ({ ...f, operator_name: e.target.value }))
            }
          />
        </label>
        <label className="hub-field">
          <span>汇率 CNY → USD</span>
          <input
            type="number"
            step="0.001"
            value={form.fx_cny_to_usd}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                fx_cny_to_usd: Number(e.target.value),
              }))
            }
          />
        </label>
        <label className="hub-check">
          <input
            type="checkbox"
            checked={form.require_inquiry_approval}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                require_inquiry_approval: e.target.checked,
              }))
            }
          />
          询盘必须人工批准后才能标记发送
        </label>
        <label className="hub-check">
          <input
            type="checkbox"
            checked={form.require_marketing_consent}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                require_marketing_consent: e.target.checked,
              }))
            }
          />
          目录推送必须具备营销同意且未退订
        </label>
        <button type="submit" className="hub-btn" disabled={pending}>
          保存设置
        </button>
      </form>

      <div className="hub-block">
        <h2 className="hub-block-title">本地数据</h2>
        <p className="hub-muted">
          业务数据保存在浏览器 <code>localStorage</code>
          （键名 <code>chinasupply-hub-state-v1</code>
          ），与早期 listing 草稿相同，刷新页面不会丢失。不会伪造外部 API
          连接状态。重置将恢复示例种子数据。
        </p>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              await resetHubSeedAction();
              setMessage("已重置为种子数据");
            });
          }}
        >
          重置示例数据
        </button>
      </div>

      {message ? <p className="hub-toast">{message}</p> : null}
    </div>
  );
}
