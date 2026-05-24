"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  LayoutGrid,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";

const SPACE_ICONS = {
  sparkles: Sparkles,
  briefcase: Briefcase,
  research: Search,
  people: Users,
  folder: FolderKanban,
  grid: LayoutGrid,
};

const COLLECTION_ICON = FolderKanban;

function sortSpaces(spaces) {
  return [...(spaces || [])]
    .map((space) => ({
      ...space,
      collections: [...(space.collections || [])].sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""))),
    }))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
}

function ActionButton({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        display: "grid",
        placeItems: "center",
        background: "transparent",
        color: "#64748b",
        transition: "background 160ms ease, color 160ms ease",
      }}
    >
      <Icon size={15} />
    </button>
  );
}

function InlineForm({ title, value, onChange, onSubmit, onCancel, secondaryField, children }) {
  return (
    <div style={{ border: "1px solid #dbe3ec", borderRadius: 16, padding: 12, background: "#ffffff", boxShadow: "0 12px 28px rgba(15, 23, 42, 0.06)" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>{title}</div>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoFocus
        placeholder="Name"
        style={{ minWidth: "100%", height: 40, borderRadius: 10, border: "1px solid #dbe3ec", padding: "0 12px", fontSize: 14, color: "#0f172a" }}
      />
      {secondaryField}
      {children}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" onClick={onSubmit} style={{ flex: 1, height: 36, borderRadius: 10, background: "#111827", color: "#ffffff", fontSize: 13, fontWeight: 600 }}>Save</button>
        <button type="button" onClick={onCancel} style={{ flex: 1, height: 36, borderRadius: 10, background: "#f8fafc", color: "#334155", fontSize: 13, fontWeight: 600, border: "1px solid #dbe3ec" }}>Cancel</button>
      </div>
    </div>
  );
}

function SpaceRow({ space, isActive, collapsed, expanded, onToggle, onOpenMenu, onSelectCreateCollection }) {
  const Icon = SPACE_ICONS[space.icon] || FolderKanban;

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: collapsed ? "10px 8px" : "10px 10px",
          borderRadius: 14,
          background: isActive ? "#f8fafc" : "transparent",
          transition: "background 160ms ease",
        }}
      >
        <button type="button" onClick={() => onToggle(space.id)} style={{ width: 18, height: 18, display: "grid", placeItems: "center", background: "transparent", color: "#64748b", flex: "0 0 18px" }}>
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>

        <div style={{ width: 30, height: 30, borderRadius: 10, background: `${space.color || "#cbd5e1"}20`, color: space.color || "#64748b", display: "grid", placeItems: "center", flex: "0 0 30px" }}>
          <Icon size={16} />
        </div>

        {!collapsed ? (
          <>
            <div style={{ flex: 1, minWidth: 0}}>
              <div style={{ fontSize: 14, fontWeight: 650, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{space.name}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>{space._count?.collections ?? space.collections?.length ?? 0} collections</div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
              <ActionButton icon={Plus} label="New collection" onClick={() => onSelectCreateCollection(space.id)} />
              <ActionButton icon={MoreHorizontal} label="Space actions" onClick={() => onOpenMenu(space.id)} />
            </div>
          </>
        ) : null}
      </div>

      {collapsed ? null : expanded ? (
        <div style={{ marginTop: 6, marginLeft: 18, paddingLeft: 12, borderLeft: "1px solid #edf2f7", display: "grid", gap: 6 }}>
          {(space.collections || []).map((collection) => (
            <div key={collection.id} data-collection-id={collection.id}>
              {collection.rendered}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function FolderSidebar({
  spaces = [],
  activeCollection,
  activeMemoryId,
  activeMemoryItems = [],
  workspaceId,
  collapsed,
  onToggleCollapsed,
}) {
  const router = useRouter();
  const [tree, setTree] = useState(() => sortSpaces(spaces));
  const [expandedSpaces, setExpandedSpaces] = useState(() => new Set());
  const [expandedCollections, setExpandedCollections] = useState(() => new Set(activeCollection ? [activeCollection] : []));
  const [spaceForm, setSpaceForm] = useState(null);
  const [collectionForm, setCollectionForm] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    const task = setTimeout(() => {
      setTree(sortSpaces(spaces));
    }, 0);

    return () => clearTimeout(task);
  }, [spaces]);

  useEffect(() => {
    const next = new Set();
    for (const space of spaces) {
      if ((space.collections || []).some((collection) => collection.id === activeCollection)) {
        next.add(space.id);
      }
    }
    if (!next.size && spaces[0]?.id) {
      next.add(spaces[0].id);
    }
    const task = setTimeout(() => {
      setExpandedSpaces(next);
    }, 0);

    return () => clearTimeout(task);
  }, [spaces, activeCollection]);

  useEffect(() => {
    if (activeCollection) {
      const task = setTimeout(() => {
        setExpandedCollections((prev) => new Set([...prev, activeCollection]));
      }, 0);

      return () => clearTimeout(task);
    }
  }, [activeCollection]);

  const activeCollectionItems = useMemo(() => {
    return (activeMemoryItems || []).map((item) => (
      <Link
        key={item.id}
        href={`/workspace/${workspaceId}/memories/${activeCollection}/${item.id}`}
        style={{
          display: "block",
          padding: "8px 12px",
          borderRadius: 12,
          color: item.id === activeMemoryId ? "#0f172a" : "#475569",
          background: item.id === activeMemoryId ? "#eef2ff" : "transparent",
          fontSize: 13,
          fontWeight: item.id === activeMemoryId ? 600 : 500,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          transition: "background 160ms ease, color 160ms ease",
        }}
      >
        {item.title || "Untitled"}
      </Link>
    ));
  }, [activeCollection, activeMemoryId, activeMemoryItems, workspaceId]);

  async function mutateJson(url, options) {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error || "Request failed");
    }
    return data;
  }

  async function createSpace() {
    if (!spaceForm?.name?.trim()) return;

    const tempId = `temp-space-${Date.now()}`;
    const optimisticSpace = {
      id: tempId,
      name: spaceForm.name.trim(),
      icon: spaceForm.icon,
      color: spaceForm.color,
      collections: [],
      _count: { collections: 0, memoryItems: 0 },
    };

    setTree((prev) => sortSpaces([...prev, optimisticSpace]));
    setSpaceForm(null);

    try {
      const created = await mutateJson("/api/spaces", {
        method: "POST",
        body: JSON.stringify({
          workspaceId,
          name: optimisticSpace.name,
          icon: optimisticSpace.icon,
          color: optimisticSpace.color,
        }),
      });

      setTree((prev) => sortSpaces(prev.map((space) => (space.id === tempId ? created : space))));
      setExpandedSpaces((prev) => new Set([...prev, created.id]));
      router.refresh();
    } catch (error) {
      console.error(error);
      setTree((prev) => prev.filter((space) => space.id !== tempId));
    }
  }

  async function saveSpaceEdit() {
    if (!spaceForm?.id || !spaceForm?.name?.trim()) return;
    const previousTree = tree;
    const nextTree = tree.map((space) => space.id === spaceForm.id ? { ...space, name: spaceForm.name.trim(), icon: spaceForm.icon, color: spaceForm.color } : space);
    setTree(sortSpaces(nextTree));

    const currentForm = spaceForm;
    setSpaceForm(null);

    try {
      const updated = await mutateJson(`/api/spaces/${currentForm.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: currentForm.name.trim(), icon: currentForm.icon, color: currentForm.color }),
      });
      setTree((prev) => sortSpaces(prev.map((space) => space.id === updated.id ? { ...space, ...updated } : space)));
      router.refresh();
    } catch (error) {
      console.error(error);
      setTree(previousTree);
    }
  }

  async function deleteSpace(spaceId) {
    const target = tree.find((space) => space.id === spaceId);
    if (!target) return;
    if (!window.confirm(`Delete ${target.name}?`)) return;

    const previousTree = tree;
    setTree((prev) => prev.filter((space) => space.id !== spaceId));
    setOpenMenuId(null);

    try {
      await mutateJson(`/api/spaces/${spaceId}`, { method: "DELETE" });
      if (target.collections?.some((collection) => collection.id === activeCollection)) {
        router.push(`/workspace/${workspaceId}/memories`);
      }
      router.refresh();
    } catch (error) {
      console.error(error);
      setTree(previousTree);
    }
  }

  async function createCollection() {
    if (!collectionForm?.spaceId || !collectionForm?.name?.trim()) return;

    const tempId = `temp-collection-${Date.now()}`;
    const optimisticCollection = {
      id: tempId,
      name: collectionForm.name.trim(),
      icon: "collection",
      _count: { memoryItems: 0 },
    };

    setTree((prev) => sortSpaces(prev.map((space) => {
      if (space.id !== collectionForm.spaceId) return space;
      return {
        ...space,
        collections: [...(space.collections || []), optimisticCollection],
        _count: {
          ...(space._count || {}),
          collections: (space._count?.collections || space.collections?.length || 0) + 1,
        },
      };
    })));

    const currentForm = collectionForm;
    setCollectionForm(null);
    setExpandedSpaces((prev) => new Set([...prev, currentForm.spaceId]));

    try {
      const created = await mutateJson("/api/folders", {
        method: "POST",
        body: JSON.stringify({
          workspaceId,
          spaceId: currentForm.spaceId,
          name: currentForm.name.trim(),
        }),
      });

      setTree((prev) => sortSpaces(prev.map((space) => {
        if (space.id !== currentForm.spaceId) return space;
        return {
          ...space,
          collections: (space.collections || []).map((collection) => collection.id === tempId ? created : collection),
        };
      })));
      router.refresh();
    } catch (error) {
      console.error(error);
      setTree((prev) => sortSpaces(prev.map((space) => {
        if (space.id !== currentForm.spaceId) return space;
        return {
          ...space,
          collections: (space.collections || []).filter((collection) => collection.id !== tempId),
          _count: {
            ...(space._count || {}),
            collections: Math.max(0, (space._count?.collections || 1) - 1),
          },
        };
      })));
    }
  }

  async function saveCollectionEdit() {
    if (!collectionForm?.id || !collectionForm?.name?.trim()) return;
    const previousTree = tree;
    setTree(sortSpaces(tree.map((space) => ({
      ...space,
      collections: (space.collections || []).map((collection) => collection.id === collectionForm.id ? { ...collection, name: collectionForm.name.trim() } : collection),
    }))));

    const currentForm = collectionForm;
    setCollectionForm(null);

    try {
      const updated = await mutateJson(`/api/folders/${currentForm.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: currentForm.name.trim() }),
      });
      setTree((prev) => sortSpaces(prev.map((space) => ({
        ...space,
        collections: (space.collections || []).map((collection) => collection.id === updated.id ? { ...collection, ...updated } : collection),
      }))));
      router.refresh();
    } catch (error) {
      console.error(error);
      setTree(previousTree);
    }
  }

  async function deleteCollection(collectionId) {
    const parentSpace = tree.find((space) => (space.collections || []).some((collection) => collection.id === collectionId));
    const collection = parentSpace?.collections?.find((item) => item.id === collectionId);
    if (!parentSpace || !collection) return;
    if (!window.confirm(`Delete ${collection.name}?`)) return;

    const previousTree = tree;
    setTree((prev) => sortSpaces(prev.map((space) => {
      if (space.id !== parentSpace.id) return space;
      return {
        ...space,
        collections: (space.collections || []).filter((item) => item.id !== collectionId),
        _count: {
          ...(space._count || {}),
          collections: Math.max(0, (space._count?.collections || 1) - 1),
        },
      };
    })));

    try {
      await mutateJson(`/api/folders/${collectionId}`, { method: "DELETE" });
      if (activeCollection === collectionId) {
        router.push(`/workspace/${workspaceId}/memories`);
      }
      router.refresh();
    } catch (error) {
      console.error(error);
      setTree(previousTree);
    }
  }

  const renderedSpaces = tree.map((space) => {
    const isSpaceActive = (space.collections || []).some((collection) => collection.id === activeCollection);

    return {
      ...space,
      collections: (space.collections || []).map((collection) => {
        const isActive = collection.id === activeCollection;
        const isExpanded = expandedCollections.has(collection.id) || isActive;

        return {
          ...collection,
          rendered: (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button type="button" onClick={() => setExpandedCollections((prev) => {
                  const next = new Set(prev);
                  if (next.has(collection.id)) next.delete(collection.id);
                  else next.add(collection.id);
                  return next;
                })} style={{ width: 14, height: 14, display: "grid", placeItems: "center", background: "transparent", color: "#94a3b8" }}>
                  {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </button>
                <Link
                  href={`/workspace/${workspaceId}/memories/${collection.id}`}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 10px",
                    borderRadius: 12,
                    background: isActive ? "#eef2ff" : "transparent",
                    color: isActive ? "#1e293b" : "#475569",
                    fontSize: 13,
                    fontWeight: isActive ? 650 : 500,
                    transition: "background 160ms ease, color 160ms ease",
                  }}
                >
                  <span style={{ width: 24, height: 24, borderRadius: 8, background: isActive ? "#ffffff" : "#f8fafc", border: "1px solid #e2e8f0", display: "grid", placeItems: "center", flex: "0 0 24px", color: isActive ? "#4338ca" : "#64748b" }}><COLLECTION_ICON size={13} /></span>
                  <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{collection.name}</span>
                  <span style={{ marginLeft: "auto", color: "#94a3b8", fontSize: 11 }}>{collection._count?.memoryItems ?? 0}</span>
                </Link>
                <ActionButton icon={MoreHorizontal} label="Edit collection" onClick={() => setOpenMenuId(openMenuId === collection.id ? null : collection.id)} />
              </div>

              {openMenuId === collection.id ? (
                <div style={{ marginTop: 6, display: "grid", gap: 6 }}>
                  <button type="button" onClick={() => {
                    setCollectionForm({ id: collection.id, name: collection.name, mode: "edit" });
                    setOpenMenuId(null);
                  }} style={{ ...shellMenuButtonStyle, color: "#334155" }}>Rename collection</button>
                  <button type="button" onClick={() => {
                    setOpenMenuId(null);
                    deleteCollection(collection.id);
                  }} style={{ ...shellMenuButtonStyle, color: "#b91c1c" }}>Delete collection</button>
                </div>
              ) : null}

              {isExpanded && isActive && activeCollectionItems.length ? (
                <div style={{ marginTop: 6, marginLeft: 26, display: "grid", gap: 4 }}>
                  {activeCollectionItems}
                </div>
              ) : null}
            </div>
          ),
        };
      }),
      isSpaceActive,
    };
  });

  return (
    <div style={{ width: collapsed ? 78 : 320, minWidth: collapsed ? 78 : 320, height: "100%", display: "flex", flexDirection: "column", background: "#fbfcfe", borderRight: "1px solid #e5e7eb", transition: "width 220ms ease, min-width 220ms ease" }}>
      <div style={{ height: 64, padding: collapsed ? "0 10px" : "0 16px", borderBottom: "1px solid #eef2f7", display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "space-between" }}>
        {!collapsed ? <div><div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Spaces</div><div style={{ fontSize: 12, color: "#64748b" }}>Organize collections and memories</div></div> : null}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {!collapsed ? <ActionButton icon={Plus} label="New space" onClick={() => setSpaceForm({ mode: "create", name: "", icon: "folder", color: "#94a3b8" })} /> : null}
          <ActionButton icon={collapsed ? PanelLeftOpen : PanelLeftClose} label="Toggle sidebar" onClick={onToggleCollapsed} />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: collapsed ? 8 : 12, display: "grid", gap: 10 }}>
        {spaceForm?.mode === "create" ? (
          <InlineForm
            title="Create space"
            value={spaceForm.name}
            onChange={(name) => setSpaceForm((prev) => ({ ...prev, name }))}
            onSubmit={createSpace}
            onCancel={() => setSpaceForm(null)}
            secondaryField={<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
              <select value={spaceForm.icon} onChange={(event) => setSpaceForm((prev) => ({ ...prev, icon: event.target.value }))} style={{ height: 40, borderRadius: 10, border: "1px solid #dbe3ec", padding: "0 10px" }}><option value="folder">Folder</option><option value="sparkles">Sparkles</option><option value="briefcase">Briefcase</option><option value="research">Research</option><option value="people">People</option><option value="grid">Grid</option></select>
              <input value={spaceForm.color} onChange={(event) => setSpaceForm((prev) => ({ ...prev, color: event.target.value }))} placeholder="#94a3b8" style={{ height: 40, borderRadius: 10, border: "1px solid #dbe3ec", padding: "0 10px" }} />
            </div>}
          />
        ) : null}

        {collectionForm?.mode === "create" ? (
          <InlineForm
            title="Create collection"
            value={collectionForm.name}
            onChange={(name) => setCollectionForm((prev) => ({ ...prev, name }))}
            onSubmit={createCollection}
            onCancel={() => setCollectionForm(null)}
          />
        ) : null}

        {renderedSpaces.map((space) => (
          <div key={space.id}>
            {spaceForm?.mode === "edit" && spaceForm.id === space.id ? (
              <InlineForm
                title="Edit space"
                value={spaceForm.name}
                onChange={(name) => setSpaceForm((prev) => ({ ...prev, name }))}
                onSubmit={saveSpaceEdit}
                onCancel={() => setSpaceForm(null)}
                secondaryField={<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
                  <select value={spaceForm.icon} onChange={(event) => setSpaceForm((prev) => ({ ...prev, icon: event.target.value }))} style={{ height: 40, borderRadius: 10, border: "1px solid #dbe3ec", padding: "0 10px" }}><option value="folder">Folder</option><option value="sparkles">Sparkles</option><option value="briefcase">Briefcase</option><option value="research">Research</option><option value="people">People</option><option value="grid">Grid</option></select>
                  <input value={spaceForm.color} onChange={(event) => setSpaceForm((prev) => ({ ...prev, color: event.target.value }))} placeholder="#94a3b8" style={{ height: 40, borderRadius: 10, border: "1px solid #dbe3ec", padding: "0 10px" }} />
                </div>}
              />
            ) : null}

            <SpaceRow
              space={space}
              isActive={space.isSpaceActive}
              collapsed={collapsed}
              expanded={expandedSpaces.has(space.id)}
              onToggle={(spaceId) => setExpandedSpaces((prev) => {
                const next = new Set(prev);
                if (next.has(spaceId)) next.delete(spaceId);
                else next.add(spaceId);
                return next;
              })}
              onOpenMenu={(spaceId) => setOpenMenuId(openMenuId === spaceId ? null : spaceId)}
              onSelectCreateCollection={(spaceId) => setCollectionForm({ mode: "create", name: "", spaceId })}
            />

            {!collapsed && openMenuId === space.id ? (
              <div style={{ marginTop: 6, marginLeft: 28, display: "grid", gap: 6 }}>
                <button type="button" onClick={() => {
                  const target = tree.find((item) => item.id === space.id);
                  setSpaceForm({ id: target.id, mode: "edit", name: target.name, icon: target.icon || "folder", color: target.color || "#94a3b8" });
                  setOpenMenuId(null);
                }} style={{ ...shellMenuButtonStyle, color: "#334155" }}>Rename space</button>
                <button type="button" onClick={() => {
                  setCollectionForm({ mode: "create", name: "", spaceId: space.id });
                  setOpenMenuId(null);
                }} style={{ ...shellMenuButtonStyle, color: "#334155" }}>New collection</button>
                <button type="button" onClick={() => deleteSpace(space.id)} style={{ ...shellMenuButtonStyle, color: "#b91c1c" }}>Delete space</button>
              </div>
            ) : null}

            {collectionForm?.mode === "edit" && (space.collections || []).some((collection) => collection.id === collectionForm.id) ? (
              <div style={{ marginTop: 8, marginLeft: 28 }}>
                <InlineForm title="Rename collection" value={collectionForm.name} onChange={(name) => setCollectionForm((prev) => ({ ...prev, name }))} onSubmit={saveCollectionEdit} onCancel={() => setCollectionForm(null)} />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

const shellMenuButtonStyle = {
  minHeight: 34,
  padding: "0 12px",
  borderRadius: 10,
  border: "1px solid #e2e8f0",
  background: "#ffffff",
  textAlign: "left",
  fontSize: 13,
  fontWeight: 600,
};
