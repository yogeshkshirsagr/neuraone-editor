"use client";

import { useState } from "react";

export default function CreateNoteModal({ collectionId, workspaceId, userId, onCreated }) {
  const [loading, setLoading] = useState(false);

  const createMemoryItem = async () => {
    if (!collectionId || !workspaceId || !userId) {
      alert("Missing required data");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId, workspaceId, userId }),
      });

      const newMemoryItem = await res.json();
      onCreated?.(newMemoryItem);
    } catch (err) {
      console.error(err);
      alert("Failed to create memory item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={createMemoryItem} disabled={loading} style={{ padding: "6px 10px", border: "1px solid #ddd", borderRadius: 6, cursor: "pointer", background: "#fff" }}>
      {loading ? "Creating..." : "+ New Memory"}
    </button>
  );
}
