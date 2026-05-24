"use client";

import {
  CalendarClock,
  CircleDashed,
  UserRound,
  CheckCircle2,
  Sparkles,
  Link2,
  AlertTriangle,
} from "lucide-react";

import Link from "next/link";

import {
  parseMemoryContent,
  serializeMemoryContent,
} from "@/lib/memoryTypes";

import {
  formatSavedLabel,
  shellStyles,
  useMemoryDraft,
} from "./common";

const STATUS_OPTIONS = [
  "todo",
  "in-progress",
  "blocked",
  "done",
];

const PRIORITY_OPTIONS = [
  "low",
  "medium",
  "high",
  "urgent",
];

export default function TaskRenderer({
  memoryItem,
  workspaceId,
}) {
  const { draft, setDraft, saving, savedAt } = useMemoryDraft(
    memoryItem,

    (item) => {
      const content = parseMemoryContent(
        "task",
        item?.content
      );

      return {
        title: item?.title || "Untitled task",

        summary: item?.summary || "",

        description: content.description || "",

        status: content.status || "todo",

        dueDate: content.dueDate || "",

        priority: content.priority || "medium",

        assignee: content.assignee || "",

        progress: content.progress || 0,

        labels: (content.labels || []).join(", "),

        aiSummary: content.aiSummary || "",

        aiPlan: content.aiPlan || "",

        blockers: content.blockers || "",

        subtasks:
          content.subtasks?.length > 0
            ? content.subtasks.join("\n")
            : "",

        linkedMemories: Array.isArray(
          content.linkedMemories
        )
          ? content.linkedMemories
          : [],
      };
    },

    (nextDraft) => ({
      title: nextDraft.title,

      summary: nextDraft.summary,

      type: "task",

      content: serializeMemoryContent("task", {
        description: nextDraft.description,

        status: nextDraft.status,

        dueDate: nextDraft.dueDate,

        priority: nextDraft.priority,

        assignee: nextDraft.assignee,

        progress: Number(nextDraft.progress || 0),

        labels: nextDraft.labels
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),

        aiSummary: nextDraft.aiSummary,

        aiPlan: nextDraft.aiPlan,

        blockers: nextDraft.blockers,

        subtasks: nextDraft.subtasks
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean),

        linkedMemories: Array.isArray(
          nextDraft.linkedMemories
        )
          ? nextDraft.linkedMemories
          : String(nextDraft.linkedMemories || "")
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean),
      }),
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
              title: event.target.value,
            }))
          }
          placeholder="Untitled task"
          style={shellStyles.title}
        />

        <div style={shellStyles.statusRow}>
          <span style={shellStyles.badge}>
            <CircleDashed size={14} />
            Task
          </span>

          <span style={shellStyles.badge}>
            {draft.status}
          </span>

          <span style={shellStyles.badge}>
            {draft.priority} priority
          </span>

          <span style={shellStyles.badge}>
            {draft.progress}% complete
          </span>

          <span style={shellStyles.muted}>
            {formatSavedLabel(saving, savedAt)}
          </span>
        </div>

        <div style={shellStyles.split}>

          {/* LEFT */}

          <div style={{ ...shellStyles.grid }}>

            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>
                Task Brief
              </div>

              <textarea
                value={draft.description}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    description: event.target.value,
                  }))
                }
                placeholder="What needs to happen?"
                style={{
                  ...shellStyles.textArea,
                  minHeight: 240,
                }}
              />
            </section>

            <section style={shellStyles.card}>
              <div
                style={{
                  ...shellStyles.sectionTitle,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <CheckCircle2 size={14} />
                Subtasks
              </div>

              <textarea
                value={draft.subtasks}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    subtasks: event.target.value,
                  }))
                }
                placeholder={`Research competitors
Design UI
Build API
Deploy beta`}
                style={{
                  ...shellStyles.textArea,
                  minHeight: 220,
                }}
              />
            </section>

            <section style={shellStyles.card}>
  <div style={shellStyles.sectionTitle}>
    Linked Memories
  </div>

  <div
  style={{
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
  }}
>
  {(Array.isArray(draft.linkedMemories)
    ? draft.linkedMemories
    : []
  ).map((memory) => (
    <Link
      key={memory.id}
      href={`/workspace/${workspaceId}/memories/${memory.collectionId}/${memory.id}`}
      style={{
        padding: "8px 14px",
        border: "1px solid #dbe1ea",
        borderRadius: 999,
        fontSize: 14,
        textDecoration: "none",
        color: "#1f2937",
        background: "#f8fafc",
      }}
    >
      {memory.title}
    </Link>
  ))}
</div>
</section>

          </div>

          {/* RIGHT */}

          <div style={{ ...shellStyles.grid }}>

            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>
                Execution
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 14,
                }}
              >

                <label style={shellStyles.muted}>
                  Status

                  <select
                    value={draft.status}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        status: event.target.value,
                      }))
                    }
                    style={shellStyles.select}
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option
                        key={option}
                        value={option}
                      >
                        {option}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={shellStyles.muted}>
                  Priority

                  <select
                    value={draft.priority}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        priority:
                          event.target.value,
                      }))
                    }
                    style={shellStyles.select}
                  >
                    {PRIORITY_OPTIONS.map(
                      (option) => (
                        <option
                          key={option}
                          value={option}
                        >
                          {option}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label style={shellStyles.muted}>
                  Progress %

                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={draft.progress}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        progress:
                          event.target.value,
                      }))
                    }
                    style={shellStyles.input}
                  />
                </label>

                <label style={shellStyles.muted}>
                  Due date

                  <input
                    type="date"
                    value={draft.dueDate}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        dueDate:
                          event.target.value,
                      }))
                    }
                    style={shellStyles.input}
                  />
                </label>

                <label style={shellStyles.muted}>
                  Assignee

                  <input
                    value={draft.assignee}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        assignee:
                          event.target.value,
                      }))
                    }
                    style={shellStyles.input}
                  />
                </label>

                <label style={shellStyles.muted}>
                  Labels

                  <input
                    value={draft.labels}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        labels:
                          event.target.value,
                      }))
                    }
                    placeholder="frontend, launch, AI"
                    style={shellStyles.input}
                  />
                </label>

              </div>
            </section>

            <section style={shellStyles.card}>
              <div
                style={{
                  ...shellStyles.sectionTitle,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Sparkles size={14} />
                AI Summary
              </div>

              <textarea
                value={draft.aiSummary}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    aiSummary:
                      event.target.value,
                  }))
                }
                style={{
                  ...shellStyles.textArea,
                  minHeight: 140,
                }}
              />
            </section>

            <section style={shellStyles.card}>
              <div
                style={{
                  ...shellStyles.sectionTitle,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Sparkles size={14} />
                AI Execution Plan
              </div>

              <textarea
                value={draft.aiPlan}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    aiPlan:
                      event.target.value,
                  }))
                }
                style={{
                  ...shellStyles.textArea,
                  minHeight: 220,
                }}
              />
            </section>

            <section style={shellStyles.card}>
              <div
                style={{
                  ...shellStyles.sectionTitle,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <AlertTriangle size={14} />
                Blockers
              </div>

              <textarea
                value={draft.blockers}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    blockers:
                      event.target.value,
                  }))
                }
                placeholder="What's preventing execution?"
                style={{
                  ...shellStyles.textArea,
                  minHeight: 120,
                }}
              />
            </section>

            <section style={shellStyles.card}>
              <div style={shellStyles.sectionTitle}>
                Overview
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={shellStyles.badge}>
                  <CalendarClock size={14} />
                  {draft.dueDate ||
                    "No due date"}
                </div>

                <div style={shellStyles.badge}>
                  <UserRound size={14} />
                  {draft.assignee ||
                    "No assignee"}
                </div>

                <div style={shellStyles.badge}>
                  {draft.progress}% completed
                </div>
              </div>
            </section>

          </div>

        </div>
      </div>
    </div>
  );
}
