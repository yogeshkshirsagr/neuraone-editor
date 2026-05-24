"use client";

import { memo, useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Loader2,
  XCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

function iconFor(status) {
  if (status === "completed") {
    return <CheckCircle2 size={15} color="#16a34a" />;
  }

  if (status === "failed") {
    return <XCircle size={15} color="#dc2626" />;
  }

  if (status === "running") {
    return (
      <Loader2
        size={15}
        color="#2563eb"
        className="spin"
      />
    );
  }

  return <Circle size={15} color="#94a3b8" />;
}

function ExecutionTimeline({
  executions = [],
  liveMessage = "",
}) {
  const [expanded, setExpanded] = useState(false);

  const visibleExecutions = useMemo(() => {
    if (expanded || executions.length <= 3) {
      return executions;
    }

    const running = executions.find(
      (item) => item.status === "running"
    );

    if (running) {
      return [
        running,
        ...executions
          .filter((item) => item.id !== running.id)
          .slice(-2),
      ];
    }

    return executions.slice(-3);
  }, [expanded, executions]);

  if (!executions.length && !liveMessage) {
    return null;
  }

  const completedCount = executions.filter(
    (item) => item.status === "completed"
  ).length;

  const failedCount = executions.filter(
    (item) => item.status === "failed"
  ).length;

  const title = failedCount
    ? "Workspace actions need attention"
    : completedCount
      ? `Ran ${completedCount} ${
          completedCount === 1 ? "tool" : "tools"
        }`
      : "Preparing workspace actions";

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 760,
        marginTop: 8,
        marginBottom: 14,
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          padding: "10px 12px",
          borderBottom:
            executions.length > 0
              ? "1px solid #f1f5f9"
              : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#0f172a",
              marginBottom: 2,
            }}
          >
            {title}
          </div>

          {liveMessage ? (
            <div
              style={{
                fontSize: 12,
                color: "#64748b",
              }}
            >
              {liveMessage}
            </div>
          ) : null}
        </div>

        {executions.length > 3 ? (
          <button
            type="button"
            onClick={() =>
              setExpanded((value) => !value)
            }
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              border: "1px solid #e2e8f0",
              background: "#ffffff",
              color: "#334155",
              padding: "6px 9px",
              borderRadius: 8,
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {expanded ? (
              <>
                Less <ChevronUp size={14} />
              </>
            ) : (
              <>
                Details <ChevronDown size={14} />
              </>
            )}
          </button>
        ) : null}
      </div>

      {/* ITEMS */}
      {executions.length ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: 10,
            gap: 8,
          }}
        >
          {visibleExecutions.map((execution) => (
            <div
              key={
                execution.id ||
                `${execution.toolName}-${execution.label}`
              }
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: 10,
                borderRadius: 10,
                background: "#f8fafc",
                border: "1px solid #edf2f7",
              }}
            >
              {/* ICON */}
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 999,
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {iconFor(execution.status)}
              </div>

              {/* CONTENT */}
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#0f172a",
                    marginBottom: 2,
                  }}
                >
                  {execution.label ||
                    "Workspace action"}
                </div>

                <div
                  style={{
                    fontSize: 12,
                    lineHeight: 1.45,
                    color: "#64748b",
                  }}
                >
                  {execution.summary ||
                    execution.description ||
                    execution.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default memo(ExecutionTimeline);
