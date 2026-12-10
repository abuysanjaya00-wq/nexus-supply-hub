"use client";

import { useState, useTransition } from "react";
import { MAIN_IMAGE_PRESETS } from "@/lib/workbench/sample-data";

type Shot = {
  id: string;
  label: string;
  prompt: string;
  seed: number;
};

export default function MainImageStudio() {
  const [prompt, setPrompt] = useState(MAIN_IMAGE_PRESETS[0].prompt);
  const [shots, setShots] = useState<Shot[]>([]);
  const [pending, startTransition] = useTransition();

  function applyPreset(id: string) {
    const preset = MAIN_IMAGE_PRESETS.find((p) => p.id === id);
    if (preset) setPrompt(preset.prompt);
  }

  function generate() {
    startTransition(() => {
      const next: Shot[] = Array.from({ length: 3 }, (_, i) => {
        const seed = Math.floor(Math.random() * 9000) + 1000;
        return {
          id: `${Date.now()}-${i}`,
          label: `主图方案 ${i + 1}`,
          prompt,
          seed,
        };
      });
      setShots(next);
    });
  }

  return (
    <div className="wb-studio">
      <div className="wb-studio-form">
        <label className="wb-field">
          <span>主图描述</span>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={5}
            placeholder="描述模特、服装、场景与构图…"
          />
        </label>

        <div className="wb-preset-row">
          {MAIN_IMAGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="wb-chip"
              onClick={() => applyPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="wb-primary-btn"
          onClick={generate}
          disabled={pending || !prompt.trim()}
        >
          {pending ? "生成中…" : "生成主图方案"}
        </button>
        <p className="wb-note">
          当前为本地示意预览（渐变构图 + 提示词）。接入图像模型后可替换为真实出图。
        </p>
      </div>

      <div className="wb-shot-grid">
        {shots.length === 0 ? (
          <div className="wb-empty">选择预设或输入描述后生成 3 组主图方案。</div>
        ) : (
          shots.map((shot) => (
            <article key={shot.id} className="wb-shot">
              <div
                className="wb-shot-canvas"
                style={{
                  background: `linear-gradient(${140 + (shot.seed % 40)}deg, #1c2420 0%, #3d5c56 ${30 + (shot.seed % 20)}%, #c9b7a6 68%, #eef2ef 100%)`,
                }}
              >
                <span>SEED {shot.seed}</span>
              </div>
              <h3>{shot.label}</h3>
              <p>{shot.prompt}</p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
