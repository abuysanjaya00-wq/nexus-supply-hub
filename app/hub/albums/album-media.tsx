"use client";

import { useState } from "react";

export default function AlbumMedia({
  imageUrl,
  category,
  aiGenerated,
}: {
  imageUrl: string;
  category: string;
  aiGenerated?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const showImg = Boolean(imageUrl) && !broken;

  return (
    <div className="hub-album-media" aria-hidden={!showImg}>
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          className="hub-album-img"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="hub-album-placeholder">
          {imageUrl && broken ? "图片失效" : category}
        </span>
      )}
      {aiGenerated ? <span className="hub-album-ai-tag">AI 生成</span> : null}
      {imageUrl && broken ? (
        <span className="hub-album-ai-tag">链接无效</span>
      ) : null}
    </div>
  );
}
