"use client";

import { useMemo, useState } from "react";
import {
  BrainCircuit,
  Copy,
  FileSymlink,
  ExternalLink,
  Globe,
  Link2,
  ListTodo,
  RefreshCcw,
  Sparkles,
  Tags,
  Text,
} from "lucide-react";
import Link from "next/link";

import {
  parseMemoryContent,
  serializeMemoryContent,
} from "@/lib/memoryTypes";

import {
  formatSavedLabel,
  getHostname,
  shellStyles,
  useMemoryDraft,
} from "./common";

function formatTopic(topic) {
  const clean = String(topic || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!clean) return "";
  return `#${clean.replace(/^#/, "")}`;
}

function safeFavicon(content, url) {
  if (content?.favicon) return content.favicon;
  const hostname = getHostname(url);
  if (!hostname) return "";
  return `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`;
}

function estimateReadingMinutes(text) {
  const words = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (!words) return 0;
  return Math.max(1, Math.ceil(words / 220));
}

function relationTypeLabel(type) {
  const t = String(type || "note").toLowerCase();
  if (t === "document") return "Document";
  if (t === "task") return "Task";
  if (t === "image") return "Image";
  if (t === "link") return "Link";
  return "Note";
}

export default function LinkRenderer({
  memoryItem,
  workspaceId,
  collectionId,
}) {
  const [enriching, setEnriching] =
    useState(false);
  const [enrichError, setEnrichError] =
    useState("");
  const [showFullContent, setShowFullContent] =
    useState(false);

  const {
    draft,
    setDraft,
    saving,
    savedAt,
  } = useMemoryDraft(
    memoryItem,
    (item) => {
      const content = parseMemoryContent(
        "link",
        item?.content
      );
      const url =
        content.url ||
        item?.externalUrl ||
        "";

      return {
        title:
          item?.title || "Untitled link",
        summary:
          item?.summary || "",
        url,
        siteName:
          content.siteName ||
          getHostname(url),
        favicon: safeFavicon(
          content,
          url
        ),
        pageTitle:
          content.title || "",
        description:
          content.description || "",
        image: content.image || "",
        extractedText:
          content.extractedText || "",
        aiSummary:
          content.aiSummary || "",
        tags: Array.isArray(content.tags)
          ? content.tags
          : [],
      };
    },
    (nextDraft) => ({
      title: nextDraft.title,
      summary: nextDraft.summary,
      externalUrl: nextDraft.url,
      type: "link",
      content: serializeMemoryContent(
        "link",
        {
          url: nextDraft.url,
          siteName: nextDraft.siteName,
          favicon: nextDraft.favicon,
          title: nextDraft.pageTitle,
          description:
            nextDraft.description,
          image: nextDraft.image,
          extractedText:
            nextDraft.extractedText,
          aiSummary: nextDraft.aiSummary,
          tags: nextDraft.tags,
        }
      ),
    })
  );

  const domain = useMemo(
    () => getHostname(draft.url),
    [draft.url]
  );
  const readableUrl = useMemo(
    () =>
      String(draft.url || "")
        .replace(/^https?:\/\//, "")
        .replace(/\/$/, ""),
    [draft.url]
  );
  const extractedWordCount = useMemo(
    () =>
      String(draft.extractedText || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length,
    [draft.extractedText]
  );
  const readingMinutes = useMemo(
    () => estimateReadingMinutes(draft.extractedText),
    [draft.extractedText]
  );
  const relatedMemories = useMemo(() => {
    const outgoing =
      memoryItem?.outgoingRelations?.map((rel) => rel?.toMemory).filter(Boolean) || [];
    const incoming =
      memoryItem?.incomingRelations?.map((rel) => rel?.fromMemory).filter(Boolean) || [];
    const uniq = new Map();
    [...outgoing, ...incoming].forEach((item) => {
      if (item?.id && item.id !== memoryItem?.id) {
        uniq.set(item.id, item);
      }
    });
    return Array.from(uniq.values()).slice(0, 12);
  }, [memoryItem]);

  async function copyUrl() {
    try {
      if (!draft.url) return;
      await navigator.clipboard.writeText(draft.url);
    } catch (error) {
      console.error(error);
    }
  }

  async function runLinkEnrichment() {
    const url = String(draft.url || "").trim();
    if (!url || !memoryItem?.id) return;

    try {
      setEnrichError("");
      setEnriching(true);
      const response = await fetch(
        `/api/notes/${memoryItem.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            type: "link",
            title: draft.title,
            externalUrl: url,
            reprocessLink: true,
          }),
        }
      );
      const updated = await response.json();
      if (!response.ok) {
        throw new Error(
          updated?.error ||
            "Failed to process link"
        );
      }

      const enrichedContent =
        parseMemoryContent(
          "link",
          updated?.content
        );

      setDraft(
        (prev) => ({
          ...prev,
          title:
            updated?.title || prev.title,
          summary:
            updated?.summary ||
            prev.summary,
          siteName:
            enrichedContent.siteName ||
            prev.siteName,
          favicon: safeFavicon(
            enrichedContent,
            enrichedContent.url ||
              prev.url
          ),
          pageTitle:
            enrichedContent.title ||
            prev.pageTitle,
          description:
            enrichedContent.description ||
            prev.description,
          image:
            enrichedContent.image ||
            prev.image,
          extractedText:
            enrichedContent.extractedText ||
            prev.extractedText,
          aiSummary:
            enrichedContent.aiSummary ||
            prev.aiSummary,
          tags: Array.isArray(
            enrichedContent.tags
          )
            ? enrichedContent.tags
            : prev.tags,
        }),
        { delay: 0 }
      );
    } catch (error) {
      setEnrichError(
        error?.message ||
          "Link extraction failed"
      );
    } finally {
      setEnriching(false);
    }
  }

  return (
    <div style={shellStyles.page}>
      <div style={{ ...shellStyles.inner, width: "min(100%, 1080px)" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <input
            value={draft.title}
            onChange={(event) =>
              setDraft((prev) => ({
                ...prev,
                title: event.target.value,
              }))
            }
            placeholder="Untitled link"
            style={{ ...shellStyles.title, marginBottom: 0, maxWidth: 760, height:90,}}
          />
          
        </div>

        <div style={shellStyles.statusRow}>
          <span style={shellStyles.badge}>
            <Link2 size={14} />
            Link
          </span>
          <span style={shellStyles.badge}>
            {draft.siteName ||
              domain ||
              "Website"}
          </span>
          <span style={shellStyles.muted}>
            {enriching
              ? "Understanding link..."
              : formatSavedLabel(
                  saving,
                  savedAt
                )}
          </span>
        </div>

        <div
          style={{
            ...shellStyles.grid,
            gap: 18,
          }}
        >
          <section style={shellStyles.card}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(220px, 340px) 1fr",
                gap: 16,
                alignItems: "stretch",
              }}
            >
              <div
                style={{
                  minHeight: 180,
                  borderRadius: 14,
                  border: "1px solid #e2e8f0",
                  overflow: "hidden",
                  background: "#f8fafc",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {draft.image ? (
                  <img
                    src={draft.image}
                    alt={draft.pageTitle || draft.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <div style={{ color: "#94a3b8", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                    <Globe size={16} />
                    No preview image
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {draft.favicon ? (
                    <img
                      src={draft.favicon}
                      alt=""
                      width={24}
                      height={24}
                    style={{
                      borderRadius: 8,
                    }}
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <Globe size={18} color="#64748b" />
                )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      {draft.siteName || "Unknown source"}
                    </div>
                    <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 20, lineHeight: 1.35 }}>
                      {draft.pageTitle || draft.title || "Untitled article"}
                    </div>
                  </div>
                </div>

                <div style={{ color: "#475569", fontSize: 13, lineHeight: 1.6 }}>
                  {draft.description || "This link has been captured as a knowledge memory. Analyze it to generate AI summary, topics, and searchable context."}
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={shellStyles.badge}>{domain || "no-domain"}</span>
                  {readableUrl ? (
                    <span style={{ ...shellStyles.muted, maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {readableUrl}
                    </span>
                  ) : null}
                </div>

                <input
                  value={draft.url}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      url: event.target.value,
                    }))
                  }
                  onBlur={runLinkEnrichment}
                  placeholder="https://example.com/article"
                  style={shellStyles.input}
                />
              </div>
            </div>
            {enrichError ? (
              <div style={{ color: "#b91c1c", fontSize: 13, marginTop: 10 }}>
                {enrichError}
              </div>
            ) : null}
          </section>

          <div style={shellStyles.split}>
            <div style={shellStyles.grid}>
              <section style={shellStyles.card}>
                <div
                  style={{
                    ...shellStyles.sectionTitle,
                    display: "flex",
                    alignItems:
                      "center",
                    gap: 8,
                  }}
                >
                  <Sparkles size={14} />
                  AI Summary
                </div>
                {draft.aiSummary ? (
                  <>
                    <p
                      style={{
                        margin: 0,
                        color: "#111827",
                        fontSize: 15,
                        lineHeight: 1.8,
                        whiteSpace: "pre-wrap",
                        maxWidth: 760,
                      }}
                    >
                      {draft.aiSummary}
                    </p>
                    <div
                      style={{
                        marginTop: 14,
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: "1px solid #dbeafe",
                        background: "#f8fbff",
                        color: "#1e3a8a",
                        fontSize: 13,
                        lineHeight: 1.6,
                      }}
                    >
                      <strong>Key insight:</strong>{" "}
                      {draft.aiSummary.split(".")[0] || "AI captured the core message of this source."}
                    </div>
                  </>
                ) : (
                  <div style={{ ...shellStyles.muted }}>
                    No AI summary yet. Click Re-analyze to generate a concise knowledge summary.
                  </div>
                )}
              </section>

              <section style={shellStyles.card}>
                <div
                  style={{
                    ...shellStyles.sectionTitle,
                    display: "flex",
                    alignItems:
                      "center",
                    gap: 8,
                  }}
                >
                  <Text size={14} />
                  Extracted Content
                </div>
                {draft.extractedText ? (
                  <>
                    <p
                      style={{
                        margin: 0,
                        color: "#334155",
                        fontSize: 13,
                        lineHeight: 1.7,
                        whiteSpace: "pre-wrap",
                        display: "-webkit-box",
                        WebkitLineClamp: showFullContent ? "unset" : 14,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {draft.extractedText}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setShowFullContent((v) => !v)
                      }
                      style={{
                        ...shellStyles.linkButton,
                        marginTop: 12,
                        width: "fit-content",
                      }}
                    >
                      {showFullContent ? "Collapse" : "Show more"}
                    </button>
                  </>
                ) : (
                  <div style={shellStyles.muted}>
                    Extracted reading content will appear here after analysis.
                  </div>
                )}
              </section>
            </div>

            <div style={shellStyles.grid}>
              <section style={shellStyles.card}>
                <div
                  style={{
                    ...shellStyles.sectionTitle,
                    display: "flex",
                    alignItems:
                      "center",
                    gap: 8,
                  }}
                >
                  <Tags size={14} />
                  Key Topics
                </div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  {(draft.tags || [])
                    .slice(0, 16)
                    .map((tag) => (
                      <span
                        key={tag}
                        style={{
                          padding: "7px 11px",
                          borderRadius: 999,
                          border: "1px solid #dbe3ec",
                          background: "#f8fafc",
                          color: "#334155",
                          fontSize: 12,
                          fontWeight: 600,
                          transition: "all 150ms ease",
                        }}
                      >
                        {formatTopic(tag)}
                      </span>
                    ))}
                  {!draft.tags?.length ? (
                    <span style={shellStyles.muted}>
                      No topics yet. AI entities will appear after processing.
                    </span>
                  ) : null}
                </div>
              </section>

              <section style={shellStyles.card}>
                <div style={shellStyles.sectionTitle}>
                  Metadata
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={shellStyles.badge}>Site: {draft.siteName || "-"}</div>
                  <div style={shellStyles.badge}>Type: Link</div>
                  <div style={shellStyles.badge}>Domain: {domain || "-"}</div>
                  <div style={shellStyles.badge}>Words: {extractedWordCount || 0}</div>
                  <div style={shellStyles.badge}>Read time: {readingMinutes || 0} min</div>
                  <div style={shellStyles.badge}>Indexed: {memoryItem?.embeddingReady ? "Ready" : "Pending"}</div>
                  <div style={shellStyles.badge}>AI: {draft.aiSummary ? "Processed" : "Not processed"}</div>
                </div>
              </section>

              <section style={shellStyles.card}>
                <div style={{ ...shellStyles.sectionTitle, display: "flex", alignItems: "center", gap: 8 }}>
                  <BrainCircuit size={14} />
                  Linked Memories
                </div>
                {relatedMemories.length ? (
                  <div style={{ display: "grid", gap: 8 }}>
                    {relatedMemories.map((memory) => (
                      <Link
                        key={memory.id}
                        href={`/workspace/${workspaceId}/memories/${collectionId || memory.collectionId || "note"}/${memory.id}`}
                        style={{
                          textDecoration: "none",
                          border: "1px solid #e2e8f0",
                          borderRadius: 12,
                          padding: "10px 12px",
                          display: "flex",
                          gap: 8,
                          alignItems: "center",
                          color: "#0f172a",
                          background: "#ffffff",
                        }}
                      >
                        <span style={{ ...shellStyles.badge, padding: "4px 8px", fontSize: 11 }}>
                          {relationTypeLabel(memory.type)}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>
                          {memory.title || "Untitled"}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div style={shellStyles.muted}>
                    No linked memories yet. Use Link Memories to create semantic connections.
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
