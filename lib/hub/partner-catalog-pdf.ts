import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { HubProduct } from "@/lib/hub/types";

const PAPER = rgb(0.98, 0.97, 0.95);
const INK = rgb(0.12, 0.14, 0.16);
const ACCENT = rgb(0.15, 0.35, 0.32);
const MUTED = rgb(0.4, 0.42, 0.45);

function isBlockedImageHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host === "::1"
  ) {
    return true;
  }
  return /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(
    host,
  );
}

/** Browser-safe image fetch: https only, no redirects, block private hosts. */
async function embedImage(pdf: PDFDocument, url: string) {
  if (!url || !url.startsWith("https://")) return null;
  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password) return null;
    if (isBlockedImageHost(parsed.hostname)) return null;
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes[0] === 0x89 && bytes[1] === 0x50) return pdf.embedPng(bytes);
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return pdf.embedJpg(bytes);
    return null;
  } catch {
    return null;
  }
}

function wrap(text: string, max: number) {
  const chars = Array.from(text || "");
  const lines: string[] = [];
  let current = "";
  for (const ch of chars) {
    if ((current + ch).length > max) {
      if (current) lines.push(current);
      current = ch;
    } else {
      current += ch;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 8);
}

/** Partner-safe lookbook PDF — never includes purchase links or internal cost. */
export async function buildPartnerCatalogPdf(
  products: HubProduct[],
  opts?: { title?: string; category?: string },
) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const cover = pdf.addPage([595.28, 841.89]);
  const { width, height } = cover.getSize();
  cover.drawRectangle({ x: 0, y: 0, width, height, color: PAPER });
  cover.drawRectangle({
    x: 0,
    y: height - 120,
    width,
    height: 120,
    color: ACCENT,
  });
  cover.drawText("ChinaSupply Partner Catalog", {
    x: 48,
    y: height - 70,
    size: 22,
    font: bold,
    color: rgb(1, 1, 1),
  });
  cover.drawText(
    (opts?.title || "Wholesale lookbook for Etsy sellers").slice(0, 80),
    {
      x: 48,
      y: height - 98,
      size: 12,
      font,
      color: rgb(0.85, 0.93, 0.9),
    },
  );
  cover.drawText(
    [
      opts?.category ? `Category: ${opts.category}` : "All selected categories",
      `${products.length} products`,
      "No factory links · No internal cost",
      new Date().toISOString().slice(0, 10),
    ].join("  ·  "),
    { x: 48, y: height - 180, size: 11, font, color: MUTED },
  );

  for (const product of products) {
    const page = pdf.addPage([595.28, 841.89]);
    const w = page.getSize().width;
    const h = page.getSize().height;
    page.drawRectangle({ x: 0, y: 0, width: w, height: h, color: PAPER });
    page.drawRectangle({
      x: 0,
      y: h - 40,
      width: w,
      height: 40,
      color: ACCENT,
    });
    page.drawText("ChinaSupply  ·  Partner Catalog", {
      x: 36,
      y: h - 26,
      size: 11,
      font: bold,
      color: rgb(1, 1, 1),
    });

    const image = await embedImage(pdf, product.image_url);
    if (image) {
      const maxW = 240;
      const maxH = 300;
      const scale = Math.min(maxW / image.width, maxH / image.height);
      const iw = image.width * scale;
      const ih = image.height * scale;
      page.drawImage(image, {
        x: 40,
        y: h - 80 - ih,
        width: iw,
        height: ih,
      });
    } else {
      page.drawRectangle({
        x: 40,
        y: h - 380,
        width: 240,
        height: 300,
        color: rgb(0.9, 0.9, 0.88),
      });
      page.drawText("No image", {
        x: 110,
        y: h - 230,
        size: 14,
        font: bold,
        color: MUTED,
      });
    }

    let y = h - 90;
    const title = (product.name_en || product.name_cn || product.sku).slice(
      0,
      90,
    );
    for (const line of wrap(title, 28)) {
      page.drawText(line, { x: 310, y, size: 16, font: bold, color: INK });
      y -= 22;
    }
    y -= 8;
    page.drawText(`SKU  ${product.sku || product.id}`, {
      x: 310,
      y,
      size: 11,
      font,
      color: MUTED,
    });
    y -= 20;
    page.drawText(`Category  ${product.category}`, {
      x: 310,
      y,
      size: 11,
      font,
      color: MUTED,
    });
    y -= 20;
    if (product.moq != null) {
      page.drawText(`MOQ  ${product.moq}`, {
        x: 310,
        y,
        size: 12,
        font: bold,
        color: INK,
      });
      y -= 20;
    }
    if (product.lead_days != null) {
      page.drawText(`Lead  ${product.lead_days} days`, {
        x: 310,
        y,
        size: 11,
        font,
        color: INK,
      });
      y -= 20;
    }
    y -= 10;
    const blurb = wrap(
      product.highlights ||
        product.description_en ||
        product.name_cn ||
        "Partner-ready assortment.",
      36,
    );
    for (const line of blurb) {
      page.drawText(line, { x: 310, y, size: 10, font, color: MUTED });
      y -= 14;
    }
  }

  if (products.length === 0) {
    cover.drawText("No listed products in this selection.", {
      x: 48,
      y: height - 240,
      size: 14,
      font: bold,
      color: INK,
    });
  }

  return await pdf.save();
}
