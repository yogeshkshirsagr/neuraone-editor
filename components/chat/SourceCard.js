"use client";

import { useRouter } from "next/navigation";

import {
  FileText,
  ExternalLink,
  Folder,
} from "lucide-react";

export default function SourceCard({
  source,
  workspaceId,
}) {
  const router = useRouter();

  //
  // SAFETY
  //
  if (!source) {
    return null;
  }

  //
  // NORMALIZE VALUES
  //
  const noteId =
    source.noteId ||
    source.id ||
    "";

  const folderId =
    source.folderId || "";

  const title =
    source.title ||
    "Untitled Note";

  const type =
    source.type ||
    "Knowledge";

  const preview =
    source.preview ||
    source.content ||
    "";

  //
  // FIX:
  // fallback workspaceId from source
  //
  const finalWorkspaceId =
    workspaceId ||
    source.workspaceId;

  //
  // OPEN NOTE
  //
  function openSource() {
    if (
      !finalWorkspaceId ||
      !folderId ||
      !noteId
    ) {
      console.error(
        "Missing routing params",
        {
          workspaceId:
            finalWorkspaceId,
          folderId,
          noteId,
        }
      );

      return;
    }

    router.push(
      `/workspace/${finalWorkspaceId}/memories/${folderId}/${noteId}`
    );
  }

  return (
    <div
      style={{
        border:
          "1px solid #e2e8f0",

        borderRadius: 22,

        background: "#ffffff",

        padding: 18,

        transition:
          "all 0.18s ease",

        cursor: "pointer",
      }}
      onClick={openSource}
      onMouseEnter={(e) => {
        e.currentTarget.style.border =
          "1px solid #cbd5e1";

        e.currentTarget.style.transform =
          "translateY(-1px)";

        e.currentTarget.style.boxShadow =
          "0 4px 14px rgba(15,23,42,0.06)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.border =
          "1px solid #e2e8f0";

        e.currentTarget.style.transform =
          "translateY(0px)";

        e.currentTarget.style.boxShadow =
          "none";
      }}
    >
      {/* TOP */}

      <div
        style={{
          display: "flex",
          justifyContent:
            "space-between",
          alignItems: "flex-start",
          gap: 14,
        }}
      >
        {/* LEFT */}

        <div
          style={{
            display: "flex",
            gap: 14,
            flex: 1,
            minWidth: 0,
          }}
        >
          {/* ICON */}

          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              background: "#f8fafc",
              border:
                "1px solid #e2e8f0",
              display: "flex",
              alignItems:
                "center",
              justifyContent:
                "center",
              flexShrink: 0,
            }}
          >
            <FileText
              size={20}
              color="#0f172a"
            />
          </div>

          {/* CONTENT */}

          <div
            style={{
              flex: 1,
              minWidth: 0,
            }}
          >
            {/* TITLE */}

            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#0f172a",
                marginBottom: 6,
                overflow: "hidden",
                textOverflow:
                  "ellipsis",
                whiteSpace:
                  "nowrap",
              }}
            >
              {title}
            </div>

            {/* TYPE */}

            <div
              style={{
                display: "flex",
                alignItems:
                  "center",
                gap: 6,
                fontSize: 13,
                color: "#64748b",
                marginBottom: 10,
              }}
            >
              <Folder size={13} />

              <span>
                {type}
              </span>
            </div>

            {/* PREVIEW */}

            {preview && (
              <div
                style={{
                  fontSize: 14,
                  color: "#475569",
                  lineHeight: 1.7,

                  display:
                    "-webkit-box",

                  WebkitLineClamp: 3,

                  WebkitBoxOrient:
                    "vertical",

                  overflow:
                    "hidden",
                }}
              >
                {preview}
              </div>
            )}
          </div>
        </div>

        {/* OPEN BUTTON */}

        <button
          onClick={(e) => {
            e.stopPropagation();

            openSource();
          }}
          style={{
            height: 42,
            padding:
              "0 16px",

            borderRadius: 14,

            border:
              "1px solid #dbe4ee",

            background:
              "#ffffff",

            color: "#0f172a",

            fontWeight: 600,

            cursor: "pointer",

            display: "flex",

            alignItems:
              "center",

            gap: 8,

            flexShrink: 0,
          }}
        >
          Open

          <ExternalLink
            size={15}
          />
        </button>
      </div>
    </div>
  );
}