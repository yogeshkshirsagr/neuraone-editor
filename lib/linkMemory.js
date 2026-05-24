import "server-only";

import {
  extractKeywords,
  generateAISummary,
} from "@/lib/embeddings";
import { extractUrlContent } from "@/lib/extractUrlContent";

function normalizeUrl(url) {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function fallbackHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function deriveTitle({
  providedTitle,
  extracted,
  hostname,
}) {
  const cleaned = String(providedTitle || "").trim();
  if (cleaned && cleaned.toLowerCase() !== "untitled link") {
    return cleaned;
  }
  return (
    extracted.title ||
    extracted.description ||
    extracted.siteName ||
    hostname ||
    "Untitled link"
  );
}

export async function enrichLinkMemory({
  url,
  title,
}) {
  const normalizedUrl = normalizeUrl(url);
  if (!normalizedUrl) {
    return {
      title: title || "Untitled link",
      summary: "",
      tags: [],
      content: {
        url: "",
        siteName: "",
        favicon: "",
        title: "",
        description: "",
        image: "",
        extractedText: "",
        aiSummary: "",
        tags: [],
      },
    };
  }

  const extracted = await extractUrlContent(normalizedUrl);
  const cleanText = String(extracted.extractedText || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40000);

  let aiSummary = "";
  if (cleanText) {
    aiSummary = await generateAISummary(
      `URL: ${normalizedUrl}\nTITLE: ${extracted.title || ""}\nDESCRIPTION: ${extracted.description || ""}\nCONTENT:\n${cleanText}`
    );
  }

  const tags = await extractKeywords(
    [
      extracted.title,
      extracted.description,
      extracted.siteName,
      aiSummary,
      cleanText.slice(0, 12000),
    ]
      .filter(Boolean)
      .join("\n")
  );

  const hostname = fallbackHostname(normalizedUrl);
  const resolvedTitle = deriveTitle({
    providedTitle: title,
    extracted,
    hostname,
  });

  const summary = (
    aiSummary ||
    extracted.description ||
    cleanText.slice(0, 280)
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280);

  return {
    title: resolvedTitle,
    summary,
    tags: tags.slice(0, 12),
    content: {
      url: normalizedUrl,
      siteName: extracted.siteName || hostname,
      favicon: extracted.favicon || "",
      title: extracted.title || resolvedTitle,
      description: extracted.description || "",
      image: extracted.image || "",
      extractedText: cleanText,
      aiSummary,
      tags: tags.slice(0, 12),
    },
  };
}
