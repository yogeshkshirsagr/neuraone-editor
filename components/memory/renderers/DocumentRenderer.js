"use client";

import { FileText } from "lucide-react";

import { parseMemoryContent, serializeMemoryContent } from "@/lib/memoryTypes";
import { formatSavedLabel, shellStyles, useMemoryDraft } from "./common";

export default function DocumentRenderer({ memoryItem }) {
  const { draft, setDraft, saving, savedAt } = useMemoryDraft(
    memoryItem,
    (item) => {
      const content = parseMemoryContent("document", item?.content);
      return {
        title: item?.title || "Untitled document",
        summary: item?.summary || "",
        description: content.description || "",
        fileName: content.fileName || "",
        mimeType: content.mimeType || "",
        extractedText: content.extractedText || "Text extraction placeholder",
        aiSummary: content.aiSummary || "AI summary placeholder",
        relatedMemoriesNote: content.relatedMemoriesNote || "Related memories will appear here after indexing.",
      };
    },
    (nextDraft, item) => ({
      title: nextDraft.title,
      summary: nextDraft.summary,
      content: serializeMemoryContent("document", {
        description: nextDraft.description,
        fileName: nextDraft.fileName,
        mimeType: nextDraft.mimeType,
        extractedText: nextDraft.extractedText,
        aiSummary: nextDraft.aiSummary,
        relatedMemoriesNote: nextDraft.relatedMemoriesNote,
      }),
      type: "document",
      fileUrl: item.fileUrl,
    })
  );

  const isPdf = draft.mimeType === "application/pdf";

  return (
    <div style={shellStyles.page}>
      <div style={shellStyles.inner}>
        <input
          value={draft.title}
          onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
          placeholder="Untitled document"
          style={shellStyles.title}
        />

        <div style={shellStyles.statusRow}>
          <span style={shellStyles.badge}><FileText size={14} /> Document</span>
          <span style={shellStyles.badge}>{draft.mimeType || "Unknown format"}</span>
          <span style={shellStyles.muted}>{formatSavedLabel(saving, savedAt)}</span>
        </div>

        <div style={shellStyles.split}>
          <div style={{ ...shellStyles.grid }}>
            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>Preview</div>
              {memoryItem.fileUrl ? (
                isPdf ? (
                  <iframe title={draft.fileName || draft.title} src={memoryItem.fileUrl} style={{ width: "100%", minHeight: 520, border: "1px solid #e2e8f0", borderRadius: 14 }} />
                ) : (
                  <div style={{ border: "1px dashed #cbd5e1", borderRadius: 14, padding: 20, display: "grid", gap: 10 }}>
                    <div style={{ fontWeight: 650, color: "#0f172a" }}>{draft.fileName || draft.title}</div>
                    <div style={shellStyles.muted}>Preview is optimized for PDF. Open the original file for DOCX or TXT.</div>
                    <a href={memoryItem.fileUrl} target="_blank" rel="noreferrer" style={shellStyles.linkButton}>Open file</a>
                  </div>
                )
              ) : (
                <div style={shellStyles.muted}>No file attached.</div>
              )}
            </section>

            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>Document Notes</div>
              <textarea
                value={draft.description}
                onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="Context, decisions, or what this document is for"
                style={shellStyles.textArea}
              />
            </section>
          </div>

          <div style={{ ...shellStyles.grid }}>
            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>Metadata</div>
              <div style={{ display: "grid", gap: 12 }}>
                <input value={draft.fileName} onChange={(event) => setDraft((prev) => ({ ...prev, fileName: event.target.value }))} style={shellStyles.input} placeholder="File name" />
                <input value={draft.mimeType} onChange={(event) => setDraft((prev) => ({ ...prev, mimeType: event.target.value }))} style={shellStyles.input} placeholder="Mime type" />
                <textarea value={draft.summary} onChange={(event) => setDraft((prev) => ({ ...prev, summary: event.target.value }))} style={{ ...shellStyles.textArea, minHeight: 90 }} placeholder="Metadata summary" />
              </div>
            </section>

            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>Extracted Text</div>
              <textarea value={draft.extractedText} onChange={(event) => setDraft((prev) => ({ ...prev, extractedText: event.target.value }))} style={{ ...shellStyles.textArea, minHeight: 140 }} />
            </section>

            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>AI Summary</div>
              <textarea value={draft.aiSummary} onChange={(event) => setDraft((prev) => ({ ...prev, aiSummary: event.target.value }))} style={{ ...shellStyles.textArea, minHeight: 120 }} />
            </section>

            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>Related Memories</div>
              <textarea value={draft.relatedMemoriesNote} onChange={(event) => setDraft((prev) => ({ ...prev, relatedMemoriesNote: event.target.value }))} style={{ ...shellStyles.textArea, minHeight: 110 }} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
