"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Brain, FileImage, FileText, Link2, Plus, Sparkles, CheckSquare2, ChevronDown, PanelRightClose, PanelRightOpen, Notebook, StickyNote, Files } from "lucide-react";

import FolderSidebar from "@/components/memory/FolderSidebar";
import MemoryList from "@/components/memory/MemoryList";
import GraphView from "@/components/memory/GraphView";
import MemoryRenderer from "@/components/memory/renderers/MemoryRenderer";
import { createInitialMemoryContent, MEMORY_TYPE_DESCRIPTIONS, MEMORY_TYPE_LABELS } from "@/lib/memoryTypes";
import CreateTaskModal from "@/components/memory/CreateTaskModal";

const TYPE_OPTIONS = [
  { type: "note", icon: StickyNote },
  { type: "document", icon: FileText },
  { type: "image", icon: FileImage },
  { type: "link", icon: Link2 },
  { type: "task", icon: CheckSquare2 },
];

function mergeMemoryItems(primary, secondary) {
  const map = new Map();
  [...(primary || []), ...(secondary || [])].forEach((item) => {
    if (item?.id) map.set(item.id, item);
  });
  return Array.from(map.values());
}

function CreationMenu({ disabled, onCreate, onUpload }) {
  const [open, setOpen] = useState(false);
  const documentInputRef = useRef(null);
  const imageInputRef = useRef(null);

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => !disabled && setOpen((value) => !value)}
        disabled={disabled}
        style={{
          height: 40,
          padding: "0 14px",
          borderRadius: 12,
          border: "1px solid #dbe3ec",
          background: disabled ? "#f8fafc" : "#ffffff",
          color: disabled ? "#94a3b8" : "#0f172a",
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          fontSize: 13,
          fontWeight: 650,
        }}
      >
        <Plus size={15} /> New Memory <ChevronDown size={14} />
      </button>

      {open ? (
        <div style={{ position: "absolute", top: 46, right: 0, width: 300, border: "1px solid #e2e8f0", borderRadius: 16, background: "#ffffff", boxShadow: "0 20px 48px rgba(15, 23, 42, 0.12)", padding: 8, zIndex: 30 }}>
          {TYPE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isUploadType = option.type === "document" || option.type === "image";
            return (
              <button
                key={option.type}
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (option.type === "document") {
                    documentInputRef.current?.click();
                    return;
                  }
                  if (option.type === "image") {
                    imageInputRef.current?.click();
                    return;
                  }
                  if (option.type === "task") {
  onCreate("task-modal");
  return;
}

onCreate(option.type);
                }}
                style={{ width: "100%", padding: 12, borderRadius: 12, background: "transparent", display: "grid", gridTemplateColumns: "40px 1fr", gap: 12, textAlign: "left" }}
              >
                <span style={{ width: 40, height: 40, borderRadius: 12, display: "grid", placeItems: "center", background: isUploadType ? "#eff6ff" : "#f8fafc", color: isUploadType ? "#2563eb" : "#334155" }}><Icon size={18} /></span>
                <span>
                  <strong style={{ display: "block", color: "#0f172a", fontSize: 14 }}>{MEMORY_TYPE_LABELS[option.type]}</strong>
                  <span style={{ display: "block", color: "#64748b", fontSize: 12, lineHeight: 1.5 }}>{MEMORY_TYPE_DESCRIPTIONS[option.type]}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      <input ref={documentInputRef} type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" hidden onChange={(event) => onUpload("document", event.target.files?.[0])} />
      <input ref={imageInputRef} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" hidden onChange={(event) => onUpload("image", event.target.files?.[0])} />
    </div>
  );
}

export default function MemoriesClient({
  spaces,
  memoryItems: initialMemoryItems = [],
  workspaceId,
  activeCollection,
  activeMemoryItem,
}) {
  const router = useRouter();
  const [memoryItems, setMemoryItems] = useState(initialMemoryItems);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  useEffect(() => {
    if (!activeCollection) {
      queueMicrotask(() => setMemoryItems([]));
      return;
    }

    async function loadMemoryItems() {
      try {
        setLoading(true);
        const res = await fetch(`/api/notes?workspaceId=${workspaceId}&collectionId=${activeCollection}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load memories");
        }
        setMemoryItems(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("LOAD MEMORY ITEMS ERROR:", err);
      } finally {
        setLoading(false);
      }
    }

    loadMemoryItems();
  }, [activeCollection, workspaceId]);

  const mergedMemoryItems = useMemo(() => mergeMemoryItems(memoryItems, activeMemoryItem ? [activeMemoryItem] : []), [memoryItems, activeMemoryItem]);

  async function createMemoryItem(type) {
    if (type === "task-modal") {
  setTaskModalOpen(true);
  return;
}
    if (!activeCollection) {
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      title: `Untitled ${MEMORY_TYPE_LABELS[type].toLowerCase()}`,
      type,
      summary: "",
      content: createInitialMemoryContent(type, type === "link" ? { summary: "Summary placeholder" } : undefined),
      collectionId: activeCollection,
      workspaceId,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    setMemoryItems((prev) => [optimistic, ...prev]);

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectionId: activeCollection,
          workspaceId,
          type,
          title: optimistic.title,
          content: optimistic.content,
          summary: type === "task" ? "Task placeholder" : "",
        }),
      });

      const created = await res.json();
      if (!res.ok || !created?.id) {
        throw new Error(created?.error || "Request failed");
      }

      setMemoryItems((prev) => prev.map((item) => (item.id === tempId ? created : item)));
      router.push(
  `/workspace/${workspaceId}/memories/${activeCollection}/${created.id}`
);
    } catch (err) {
      console.error("CREATE MEMORY ITEM ERROR:", err);
      setMemoryItems((prev) => prev.filter((item) => item.id !== tempId));
    }
  }

  async function uploadMemory(type, file) {
    if (!file || !activeCollection) {
      return;
    }

    const formData = new FormData();
    formData.set("workspaceId", workspaceId);
    formData.set("collectionId", activeCollection);
    formData.set("type", type);
    formData.set("file", file);
    formData.set("title", file.name.replace(/\.[^.]+$/, ""));

    try {
      setLoading(true);
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const created = await response.json();
      if (!response.ok || !created?.id) {
        throw new Error(created?.error || "Upload failed");
      }

      setMemoryItems((prev) => [created, ...prev]);
      router.push(`/workspace/${workspaceId}/memories/${activeCollection}/${created.id}`);
    } catch (error) {
      console.error(error);
      window.alert(error.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
  <main
    style={{
      minHeight: "100vh",
      padding: 10,
      boxSizing: "border-box",
      background: "#f5f7fb",
      overflow: "visible",
    }}
  >
    <section
      style={{
        display: "flex",
        height: "calc(100vh - 20px)",
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 18,
        overflow: "hidden",
        boxShadow: "0 24px 64px rgba(15, 23, 42, 0.05)",
      }}
    >
      <FolderSidebar
        spaces={spaces}
        activeCollection={activeCollection}
        activeMemoryId={activeMemoryItem?.id || null}
        activeMemoryItems={mergedMemoryItems}
        workspaceId={workspaceId}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() =>
          setSidebarCollapsed((value) => !value)
        }
      />

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          position: "relative",
          overflow: "visible",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 18px",
            borderBottom: "1px solid #e5e7eb",
            background: "rgba(255,255,255,0.96)",
            backdropFilter: "blur(14px)",
            gap: 12,
            flexWrap: "wrap",
            position: "relative",
            zIndex: 50,
            overflow: "visible",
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
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "#0f172a",
                  fontWeight: 700,
                }}
              >
                <Sparkles size={15} />

                {viewMode === "graph"
                  ? "Memory Graph"
                  : activeMemoryItem
                  ? MEMORY_TYPE_LABELS[
                      activeMemoryItem.type || "note"
                    ]
                  : "Memories"}
              </div>

              <div
                style={{
                  fontSize: 12,
                  color: "#64748b",
                  marginTop: 2,
                }}
              >
                
              </div>
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: 4,
                borderRadius: 12,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <button
                onClick={() => setViewMode("list")}
                style={{
                  height: 34,
                  padding: "0 12px",
                  borderRadius: 9,
                  background:
                    viewMode === "list"
                      ? "#111827"
                      : "transparent",
                  color:
                    viewMode === "list"
                      ? "#fff"
                      : "#475569",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                List
              </button>

              <button
                onClick={() => setViewMode("graph")}
                style={{
                  height: 34,
                  padding: "0 12px",
                  borderRadius: 9,
                  background:
                    viewMode === "graph"
                      ? "#111827"
                      : "transparent",
                  color:
                    viewMode === "graph"
                      ? "#fff"
                      : "#475569",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Graph
              </button>

              <button
                onClick={() =>
                  setSidebarCollapsed((value) => !value)
                }
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  background: "transparent",
                  color: "#475569",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {sidebarCollapsed ? (
                  <PanelRightOpen size={15} />
                ) : (
                  <PanelRightClose size={15} />
                )}
              </button>
            </div>
          </div>

          <div
            style={{
              position: "relative",
              zIndex: 9999,
              overflow: "visible",
            }}
          >
            <CreationMenu
              disabled={!activeCollection}
              onCreate={createMemoryItem}
              onUpload={uploadMemory}
            />
          </div>
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
            position: "relative",
            background: "#fff",
          }}
        >
          {viewMode === "graph" ? (
            <GraphView workspaceId={workspaceId} />
          ) : activeMemoryItem ? (
            <MemoryRenderer
              memoryItem={activeMemoryItem}
              memoryItems={mergedMemoryItems}
              workspaceId={workspaceId}
              collectionId={activeCollection}
            />
          ) : loading ? (
            <div style={{ padding: 24 }}>
              Loading memories...
            </div>
          ) : (
            <MemoryList
              items={memoryItems}
              workspaceId={workspaceId}
              activeCollectionId={activeCollection}
              activeItemId={activeMemoryItem?.id}
            />
          )}
        </div>
      </div>
    </section>
    <CreateTaskModal
  open={taskModalOpen}
  onClose={() => setTaskModalOpen(false)}
  onSubmit={async ({ title, brief }) => {
    try {
      const content = createInitialMemoryContent("task", {
        description: brief,
      });

      const res = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workspaceId,
          collectionId: activeCollection,
          type: "task",
          title,
          summary: brief,
          content,
        }),
      });

      const created = await res.json();

      if (!res.ok || !created?.id) {
        throw new Error(created?.error || "Failed");
      }

      setMemoryItems((prev) => [created, ...prev]);

      setTaskModalOpen(false);

      router.push(
        `/workspace/${workspaceId}/memories/${activeCollection}/${created.id}`
      );
    } catch (err) {
      console.error(err);
      alert("Failed to create task");
    }
  }}
/>
  </main>
);
}
