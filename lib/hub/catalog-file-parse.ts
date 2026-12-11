import * as XLSX from "xlsx";
import JSZip from "jszip";
import type { IntakeCandidate } from "@/lib/hub/catalog-intake";
import {
  parseCatalogIntake,
  parseLooseCatalogText,
} from "@/lib/hub/catalog-intake";

export type ParsedCatalogFile = {
  format: "excel" | "csv" | "pdf" | "pptx" | "text" | "json" | "other";
  text: string;
  candidates: IntakeCandidate[];
  warning?: string;
};

function extOf(name: string) {
  const m = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return m?.[1] || "";
}

function stripXml(xml: string) {
  return xml
    .replace(/<a:t[^>]*>/gi, "")
    .replace(/<\/a:t>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

async function parsePptx(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const parts: string[] = [];
  for (const name of slideNames) {
    const xml = await zip.files[name].async("string");
    const text = stripXml(xml);
    if (text) parts.push(text);
  }
  return parts.join("\n");
}

async function parsePdf(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  try {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
  } catch {
    // Worker path may fail in some bundlers; getDocument can still run on main thread.
  }

  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  }).promise;
  const maxPages = Math.min(doc.numPages, 40);
  const chunks: string[] = [];
  for (let i = 1; i <= maxPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const line = content.items
      .map((item) => ("str" in item ? String(item.str) : ""))
      .filter(Boolean)
      .join(" ");
    if (line.trim()) chunks.push(line.trim());
  }
  return chunks.join("\n");
}

function parseWorkbook(buffer: ArrayBuffer): string {
  const wb = XLSX.read(buffer, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return "";
  const sheet = wb.Sheets[sheetName];
  return XLSX.utils.sheet_to_csv(sheet);
}

/**
 * Browser-side catalog file → text + screened candidates.
 * Supports Excel/CSV/JSON/text well; PDF/PPTX best-effort text extract.
 */
export async function parseCatalogFile(
  file: File,
): Promise<ParsedCatalogFile> {
  const ext = extOf(file.name);
  const buffer = await file.arrayBuffer();

  if (ext === "csv" || ext === "tsv" || ext === "txt") {
    const text = new TextDecoder("utf-8").decode(buffer);
    const format = ext === "csv" ? "csv" : ext === "tsv" ? "csv" : "text";
    return {
      format,
      text,
      candidates: parseCatalogIntake(text, format === "text" ? "unknown" : "csv"),
    };
  }

  if (ext === "json") {
    const text = new TextDecoder("utf-8").decode(buffer);
    return {
      format: "json",
      text,
      candidates: parseCatalogIntake(text, "json"),
    };
  }

  if (ext === "xlsx" || ext === "xls" || ext === "xlsm") {
    const text = parseWorkbook(buffer);
    return {
      format: "excel",
      text,
      candidates: parseCatalogIntake(text, "excel"),
    };
  }

  if (ext === "pptx") {
    try {
      const text = await parsePptx(buffer);
      const candidates = parseLooseCatalogText(text, "pptx");
      return {
        format: "pptx",
        text,
        candidates,
        warning: candidates.length
          ? undefined
          : "已抽取 PPT 文本，但未能识别产品行；可再粘贴表格内容。",
      };
    } catch {
      return {
        format: "pptx",
        text: "",
        candidates: [],
        warning: "PPTX 解析失败。请另存为 Excel/CSV 后上传。",
      };
    }
  }

  if (ext === "ppt") {
    return {
      format: "other",
      text: "",
      candidates: [],
      warning: "暂不支持旧版 .ppt，请另存为 .pptx 或导出 Excel/CSV/PDF。",
    };
  }

  if (ext === "pdf") {
    try {
      const text = await parsePdf(buffer);
      const candidates = parseLooseCatalogText(text, "pdf");
      return {
        format: "pdf",
        text,
        candidates,
        warning: candidates.length
          ? undefined
          : "已抽取 PDF 文字，但版式复杂时可能漏品；可再贴表格或换 Excel。",
      };
    } catch {
      return {
        format: "pdf",
        text: "",
        candidates: [],
        warning: "PDF 文字抽取失败（可能是扫描件）。请导出 Excel/CSV 或粘贴文本。",
      };
    }
  }

  return {
    format: "other",
    text: "",
    candidates: [],
    warning: "暂不识别该格式。请上传 Excel / CSV / PDF / PPTX / JSON。",
  };
}

export const CATALOG_FILE_ACCEPT =
  ".xlsx,.xls,.xlsm,.csv,.tsv,.txt,.json,.pdf,.pptx";
