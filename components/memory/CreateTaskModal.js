"use client";

import { useState } from "react";
import { Sparkles, X } from "lucide-react";

export default function CreateTaskModal({
  open,
  onClose,
  onSubmit,
}) {
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit() {
    if (!title.trim()) return;

    try {
      setLoading(true);

      await onSubmit({
        title,
        brief,
      });

      setTitle("");
      setBrief("");
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.45)",
        backdropFilter: "blur(4px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 620,
          background: "#ffffff",
          borderRadius: 24,
          border: "1px solid #e2e8f0",
          boxShadow: "0 30px 80px rgba(15,23,42,0.18)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "22px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontWeight: 700,
                color: "#0f172a",
              }}
            >
              <Sparkles size={18} />
              Create AI Task
            </div>

            <div
              style={{
                marginTop: 6,
                fontSize: 13,
                color: "#64748b",
              }}
            >
              Describe the outcome. NeuraOne will structure the execution.
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              background: "#fff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: 24,
            display: "grid",
            gap: 18,
          }}
        >
          <div>
            <div
              style={{
                marginBottom: 8,
                fontSize: 13,
                fontWeight: 600,
                color: "#334155",
              }}
            >
              Task title
            </div>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Launch NeuraOne beta"
              style={{
                width: "100%",
                height: 52,
                borderRadius: 14,
                border: "1px solid #dbe3ec",
                padding: "0 16px",
                fontSize: 15,
                outline: "none",
              }}
            />
          </div>

          <div>
            <div
              style={{
                marginBottom: 8,
                fontSize: 13,
                fontWeight: 600,
                color: "#334155",
              }}
            >
              Brief
            </div>

            <textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="We need to prepare landing page, onboarding flow, waitlist system, and launch strategy for MVP release."
              style={{
                width: "100%",
                minHeight: 160,
                borderRadius: 16,
                border: "1px solid #dbe3ec",
                padding: 16,
                resize: "vertical",
                fontSize: 14,
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 12,
            }}
          >
            <button
              onClick={onClose}
              style={{
                height: 44,
                padding: "0 18px",
                borderRadius: 12,
                border: "1px solid #dbe3ec",
                background: "#fff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>

            <button
              onClick={handleSubmit}
              disabled={loading}
              style={{
                height: 44,
                padding: "0 18px",
                borderRadius: 12,
                border: "none",
                background: "#111827",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {loading ? "Generating..." : "Generate Task"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}