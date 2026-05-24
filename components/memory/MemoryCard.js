"use client";

import {
  StickyNote,
  FileText,
  FileImage,
  Link2,
  CheckSquare2,
  Brain,
  CalendarClock,
} from "lucide-react";

const TYPE_CONFIG = {
  note: {
    icon: StickyNote,
    color: "#ede9fe",
    text: "#5b21b6",
  },

  document: {
    icon: FileText,
    color: "#e0f2fe",
    text: "#0369a1",
  },

  image: {
    icon: FileImage,
    color: "#fce7f3",
    text: "#be185d",
  },

  link: {
    icon: Link2,
    color: "#dcfce7",
    text: "#15803d",
  },

  task: {
    icon: CheckSquare2,
    color: "#ecfccb",
    text: "#4d7c0f",
  },
};

function formatDate(date) {
  if (!date) return "";

  return new Date(date).toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
    }
  );
}

export default function MemoryCard({
  note,
  active,
}) {
  const config =
    TYPE_CONFIG[note.type] || {};

  const Icon =
    config.icon || Brain;

  const tags = note.tags || [];

  const progress =
    note.type === "task"
      ? note.progress || 0
      : 0;

  return (
    <div
      style={{
        border:
          active
            ? "1px solid #cbd5e1"
            : "1px solid #eef2f7",

        background: active
          ? "#f8fafc"
          : "#fff",

        borderRadius: 18,

        padding: 16,

        transition: "all 120ms ease",

        cursor: "pointer",
      }}
    >
      {/* TOP */}

      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
        }}
      >
        {/* ICON */}

        <div
  style={{
    width: 34,
    height: 34,
    borderRadius: 10,
    border: "1px solid #e2e8f0",
    background: "#fff",
    display: "grid",
    placeItems: "center",
    color:
      config.text || "#334155",
    flexShrink: 0,
  }}
>
  <Icon size={16} />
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
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 4,
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: "#0f172a",
              }}
            >
              {note.title || "Untitled"}
            </div>

            <span
  style={{
    fontSize: 10,
    fontWeight: 700,
    padding: "4px 8px",
    borderRadius: 999,
    background: "#eef2ff",
    color: "#4338ca",
    textTransform: "uppercase",
  }}
>
  {note.type}
</span>
          </div>

          {/* PREVIEW */}

          <div
  style={{
    fontSize: 14,
    color: "#64748b",
    lineHeight: 1.6,
    marginBottom: 10,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    textOverflow: "ellipsis",
    maxWidth: "100%",
  }}
>
  {note.summary ||
    note.preview ||
    "No preview available"}
</div>

          {/* TASK PROGRESS */}

          {note.type === "task" ? (
            <div
              style={{
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  height: 7,
                  borderRadius: 999,
                  background: "#e2e8f0",
                  overflow: "hidden",
                  marginBottom: 6,
                }}
              >
                <div
                  style={{
                    width: `${progress}%`,
                    height: "100%",
                    background: "#0f172a",
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: 12,
                  color: "#64748b",
                }}
              >
                {progress}% completed
              </div>
            </div>
          ) : null}

          {/* FOOTER */}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: 12,
                color: "#94a3b8",
              }}
            >
              {formatDate(
                note.updatedAt
              )}
            </span>

            {note.type === "task" &&
            note.dueDate ? (
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 12,
                  color: "#475569",
                }}
              >
                <CalendarClock size={12} />
                {note.dueDate}
              </span>
            ) : null}

            {tags
              .slice(0, 4)
              .map((tag) => (
                <span
                  key={tag}
                  style={{
                    padding: "4px 8px",
                    borderRadius: 999,
                    background: "#f8fafc",
                    border:
                      "1px solid #e2e8f0",
                    fontSize: 12,
                    color: "#475569",
                  }}
                >
                  #{tag}
                </span>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}