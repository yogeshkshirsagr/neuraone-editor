"use client";
/* eslint-disable @next/next/no-img-element */

import {
  ImageIcon,
  Sparkles,
  FileText,
} from "lucide-react";

import {
  parseMemoryContent,
  serializeMemoryContent,
} from "@/lib/memoryTypes";

import {
  formatSavedLabel,
  shellStyles,
  useMemoryDraft,
} from "./common";

export default function ImageRenderer({
  memoryItem,
}) {
  const {
    draft,
    setDraft,
    saving,
    savedAt,
  } = useMemoryDraft(
    memoryItem,

    (item) => {
      const content =
        parseMemoryContent(
          "image",
          item?.content
        );

      return {
        title:
          item?.title ||
          "Untitled image",

        summary:
          item?.summary || "",

        description:
          content.description || "",

        fileName:
          content.fileName || "",

        mimeType:
          content.mimeType || "",

        fileSize:
          content.fileSize || "",

        uploadedAt:
          item?.createdAt
            ? new Date(
                item.createdAt
              ).toLocaleDateString()
            : "",

        extractedText:
          content.extractedText || "",

        aiDescription:
          content.aiDescription || "",

        aiSummary:
          content.aiSummary || "",
      };
    },

    (nextDraft, item) => ({
      title: nextDraft.title,

      summary:
        nextDraft.aiSummary,

      type: "image",

      fileUrl: item.fileUrl,

      coverImage: item.fileUrl,

      content: serializeMemoryContent(
        "image",
        {
          description:
            nextDraft.description,

          fileName:
            nextDraft.fileName,

          mimeType:
            nextDraft.mimeType,

          fileSize:
            nextDraft.fileSize,

          extractedText:
            nextDraft.extractedText,

          aiDescription:
            nextDraft.aiDescription,

          aiSummary:
            nextDraft.aiSummary,
        }
      ),
    })
  );

  return (
    <div style={shellStyles.page}>
      <div style={shellStyles.inner}>
        <input
          value={draft.title}
          onChange={(event) =>
            setDraft((prev) => ({
              ...prev,
              title:
                event.target.value,
            }))
          }
          placeholder="Untitled image"
          style={{ ...shellStyles.title, height: 70 }}
        />

        <div style={shellStyles.statusRow}>
          <span style={shellStyles.badge}>
            <ImageIcon size={14} />
            Image
          </span>

          <span style={shellStyles.badge}>
            {draft.mimeType ||
              "Unknown format"}
          </span>

          <span style={shellStyles.muted}>
            {formatSavedLabel(
              saving,
              savedAt
            )}
          </span>
        </div>

        <div style={shellStyles.split}>
          {/* LEFT SIDE */}
          <div
            style={{
              ...shellStyles.grid,
            }}
          >
            {/* IMAGE PREVIEW */}
            <section
              style={shellStyles.card}
            >
              <div
                style={
                  shellStyles.sectionTitle
                }
              >
                Preview
              </div>

              {memoryItem.fileUrl ? (
                <div
                  style={{
                    width: "100%",
                    minHeight: 460,
                    borderRadius: 16,
                    overflow: "hidden",
                    background:
                      "#f8fafc",
                    border:
                      "1px solid #e2e8f0",
                    display: "grid",
                    placeItems:
                      "center",
                  }}
                >
                  <img
                    src={
                      memoryItem.fileUrl
                    }
                    alt={draft.title}
                    style={{
                      width: "100%",
                      maxHeight: 620,
                      objectFit:
                        "contain",
                    }}
                  />
                </div>
              ) : (
                <div
                  style={
                    shellStyles.muted
                  }
                >
                  No image uploaded.
                </div>
              )}
            </section>

            {/* USER NOTES */}
            <section
              style={shellStyles.card}
            >
              <div
                style={
                  shellStyles.sectionTitle
                }
              >
                Image Notes
              </div>

              <textarea
                value={
                  draft.description
                }
                onChange={(event) =>
                  setDraft(
                    (prev) => ({
                      ...prev,
                      description:
                        event.target
                          .value,
                    })
                  )
                }
                placeholder="What matters in this image?"
                style={{
                  ...shellStyles.textArea,
                  minHeight: 160,
                }}
              />
            </section>

            {/* EXTRACTED TEXT */}
            <section
              style={shellStyles.card}
            >
              <div
                style={{
                  ...shellStyles.sectionTitle,
                  display: "flex",
                  alignItems:
                    "center",
                  gap: 8,
                }}
              >
                <FileText size={14} />
                Extracted Text
              </div>

              <textarea
                value={
                  draft.extractedText
                }
                onChange={(event) =>
                  setDraft(
                    (prev) => ({
                      ...prev,
                      extractedText:
                        event.target
                          .value,
                    })
                  )
                }
                style={{
                  ...shellStyles.textArea,
                  minHeight: 260,
                }}
              />
            </section>
          </div>

          {/* RIGHT SIDE */}
          <div
            style={{
              ...shellStyles.grid,
            }}
          >
            {/* METADATA */}
            <section
              style={shellStyles.card}
            >
              <div
                style={
                  shellStyles.sectionTitle
                }
              >
                Metadata
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 12,
                }}
              >
                <input
                  value={
                    draft.fileName
                  }
                  readOnly
                  style={
                    shellStyles.input
                  }
                  placeholder="File name"
                />

                <input
                  value={
                    draft.mimeType
                  }
                  readOnly
                  style={
                    shellStyles.input
                  }
                  placeholder="Mime type"
                />

                <input
                  value={
                    draft.fileSize
                  }
                  readOnly
                  style={
                    shellStyles.input
                  }
                  placeholder="File size"
                />

                <input
                  value={
                    draft.uploadedAt
                  }
                  readOnly
                  style={
                    shellStyles.input
                  }
                  placeholder="Upload date"
                />
              </div>
            </section>

            {/* AI DESCRIPTION */}
            <section
              style={shellStyles.card}
            >
              <div
                style={
                  shellStyles.sectionTitle
                }
              >
                AI Description
              </div>

              <textarea
                value={
                  draft.aiDescription
                }
                onChange={(event) =>
                  setDraft(
                    (prev) => ({
                      ...prev,
                      aiDescription:
                        event.target
                          .value,
                    })
                  )
                }
                style={{
                  ...shellStyles.textArea,
                  minHeight: 260,
                }}
              />
            </section>

            {/* AI SUMMARY */}
            <section
              style={shellStyles.card}
            >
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

              <textarea
                value={
                  draft.aiSummary
                }
                onChange={(event) =>
                  setDraft(
                    (prev) => ({
                      ...prev,
                      aiSummary:
                        event.target
                          .value,
                    })
                  )
                }
                style={{
                  ...shellStyles.textArea,
                  minHeight: 180,
                }}
              />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}