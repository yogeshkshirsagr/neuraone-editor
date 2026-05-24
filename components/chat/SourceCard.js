"use client";

import { memo } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  FileText,
  Link2,
  NotebookText,
} from "lucide-react";

function formatMatch(source) {
  const score = Number(source?.score || source?.similarity || 0);

  if (Number.isNaN(score)) {
    return null;
  }

  const normalized =
    score > 1
      ? Math.min(Math.round(score), 100)
      : Math.round(score * 100);

  return `${normalized}% match`;
}

function formatUpdatedAt(updatedAt) {
  if (!updatedAt) {
    return null;
  }

  const date = new Date(updatedAt);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return `Updated ${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}

function confidenceBadge(source) {
  const label =
    source?.relationStrength === "bidirectional"
      ? "Strong link"
      : source?.relationStrength === "direct"
        ? "Direct link"
        : source?.confidence === "high" ||
            source?.confidence === "strong"
          ? "High confidence"
          : source?.confidence === "medium" ||
              source?.confidence === "good"
            ? "Good match"
            : null;

  return label;
}

function TypeIcon({ type }) {
  const normalized = String(type || "").toLowerCase();

  if (normalized.includes("note")) {
    return <NotebookText size={14} color="#64748b" />;
  }

  return <FileText size={14} color="#64748b" />;
}

function SourceCard({ source, workspaceId }) {
  const router = useRouter();

  if (!source) {
    return null;
  }

  const noteId = source.noteId || source.id || "";

  const title = source.title || "Untitled Note";

  const folderName = source.folderName || "General";

  const noteType = source.type || "Note";

  const preview =
    source.preview ||
    source.content ||
    "No preview available.";

  const matchLabel = formatMatch(source);

  const updatedLabel = formatUpdatedAt(source.updatedAt);

  const relationCount = Number(
    source.relationCount || 0
  );

  const badge = confidenceBadge(source);

  const resolvedWorkspaceId =
    workspaceId || source.workspaceId;

  function openSource() {
    if (!resolvedWorkspaceId || !noteId) {
      return;
    }

    router.push(
      `/workspace/${resolvedWorkspaceId}/memories/note/${noteId}`
    );
  }

  return (
    <button
      type="button"
      onClick={openSource}
      style={{
        width: "100%",
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        padding: 12,
        textAlign: "left",
        cursor: "pointer",
        transition: "all 0.2s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "#cbd5e1";
        e.currentTarget.style.transform =
          "translateY(-1px)";
        e.currentTarget.style.boxShadow =
          "0 8px 24px rgba(15,23,42,0.05)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "#e5e7eb";
        e.currentTarget.style.transform =
          "translateY(0px)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* TITLE */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 6,
            }}
          >
            <TypeIcon type={noteType} />

            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: "#111827",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </div>
          </div>

          {/* META */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              alignItems: "center",
              fontSize: 12,
              color: "#64748b",
              marginBottom: 8,
            }}
          >
            <span>{folderName}</span>

            <span>•</span>

            <span>{noteType}</span>

            {matchLabel ? (
              <>
                <span>•</span>
                <span>{matchLabel}</span>
              </>
            ) : null}

            {relationCount > 0 ? (
              <>
                <span>•</span>

                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Link2 size={12} />

                  {relationCount}{" "}
                  {relationCount === 1
                    ? "link"
                    : "links"}
                </span>
              </>
            ) : null}
          </div>

          {/* PREVIEW */}
          <div
            style={{
              fontSize: 13,
              lineHeight: 1.55,
              color: "#475569",
              marginBottom: 10,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {preview}
          </div>

          {/* FOOTER */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              {badge ? (
                <span
                  style={{
                    background: "#eef2ff",
                    color: "#4338ca",
                    fontSize: 12,
                    fontWeight: 600,
                    padding: "4px 8px",
                    borderRadius: 999,
                  }}
                >
                  {badge}
                </span>
              ) : null}

              {updatedLabel ? (
                <span
                  style={{
                    fontSize: 12,
                    color: "#94a3b8",
                  }}
                >
                  {updatedLabel}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <ExternalLink
          size={16}
          color="#94a3b8"
          style={{
            flexShrink: 0,
            marginTop: 2,
          }}
        />
      </div>
    </button>
  );
}

export default memo(SourceCard);
