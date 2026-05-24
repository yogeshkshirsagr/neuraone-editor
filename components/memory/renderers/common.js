"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const shellStyles = {
  page: {
    height: "100%",
    overflowY: "auto",
    background: "#ffffff",
  },
  inner: {
    width: "min(100%, 980px)",
    margin: "0 auto",
    padding: "40px 28px 72px",
  },
  title: {
    width: "100%",
    border: 0,
    outline: 0,
    background: "transparent",
    fontSize: "clamp(34px, 5vw, 54px)",
    lineHeight: 1.05,
    fontWeight: 760,
    color: "#0f172a",
    marginBottom: 12,
  },
  subtitle: {
    color: "#64748b",
    fontSize: 14,
    lineHeight: 1.6,
    marginBottom: 24,
  },
  grid: {
    display: "grid",
    gap: 18,
  },
  split: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 18,
    alignItems: "start",
  },
  card: {
    border: "1px solid #e2e8f0",
    borderRadius: 18,
    background: "#ffffff",
    boxShadow: "0 18px 48px rgba(15, 23, 42, 0.04)",
    padding: 18,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#64748b",
    marginBottom: 12,
  },
  textArea: {
    width: "100%",
    minHeight: 120,
    resize: "vertical",
    border: "1px solid #dbe3ec",
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    lineHeight: 1.6,
    color: "#0f172a",
    background: "#ffffff",
    outline: "none",
  },
  input: {
    width: "100%",
    minHeight: 44,
    border: "1px solid #dbe3ec",
    borderRadius: 12,
    padding: "0 14px",
    fontSize: 14,
    color: "#0f172a",
    background: "#ffffff",
    outline: "none",
  },
  select: {
    width: "100%",
    minHeight: 44,
    border: "1px solid #dbe3ec",
    borderRadius: 12,
    padding: "0 14px",
    fontSize: 14,
    color: "#0f172a",
    background: "#ffffff",
    outline: "none",
  },
  statusRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 18,
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 12px",
    borderRadius: 999,
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    color: "#334155",
    fontSize: 12,
    fontWeight: 600,
  },
  muted: {
    color: "#64748b",
    fontSize: 13,
    lineHeight: 1.6,
  },
  linkButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
    padding: "0 14px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    color: "#0f172a",
    fontSize: 13,
    fontWeight: 600,
    textDecoration: "none",
  },
};

export function formatSavedLabel(saving, savedAt) {
  if (saving) {
    return "Saving...";
  }

  if (!savedAt) {
    return "Ready";
  }

  return `Saved ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

export function getHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function useMemoryDraft(memoryItem, getInitialDraft, buildPayload, delay = 700) {
  const [draft, setDraftState] = useState(() => ({
  ...getInitialDraft(memoryItem),
  __memoryItemId: memoryItem?.id,
}));
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(memoryItem?.updatedAt ? new Date(memoryItem.updatedAt) : null);
  const timerRef = useRef(null);

  const saveDraft = useCallback(async (nextDraft) => {
    if (!memoryItem?.id) {
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`/api/notes/${memoryItem.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildPayload(nextDraft, memoryItem)),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to save memory");
      }

      setSavedAt(new Date());
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  }, [buildPayload, memoryItem]);

  const updateDraft = useCallback((updater, options = {}) => {
    setDraftState((previous) => {
      const nextDraft = typeof updater === "function" ? updater(previous) : updater;
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        saveDraft(nextDraft);
      }, options.delay ?? delay);
      return nextDraft;
    });
  }, [delay, saveDraft]);

  useEffect(() => {
  if (!memoryItem?.id) {
    return;
  }

  setDraftState((previous) => {
    if (
      previous &&
      previous.__memoryItemId === memoryItem.id
    ) {
      return previous;
    }

    return {
      ...getInitialDraft(memoryItem),
      __memoryItemId: memoryItem.id,
    };
  });

  setSavedAt(
    memoryItem?.updatedAt
      ? new Date(memoryItem.updatedAt)
      : null
  );

  window.clearTimeout(timerRef.current);
}, [memoryItem?.id]);

  useEffect(() => () => {
    window.clearTimeout(timerRef.current);
  }, []);

  return {
    draft,
    setDraft: updateDraft,
    saveNow: saveDraft,
    saving,
    savedAt,
  };
}
