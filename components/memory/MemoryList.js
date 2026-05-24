"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import MemoryCard from "./MemoryCard";

import {
  getMemoryPreviewText,
  MEMORY_TYPE_LABELS,
} from "@/lib/memoryTypes";

const MEMORY_TYPES = [
  "note",
  "document",
  "image",
  "link",
  "task",
];

export default function MemoryList({
  items = [],
  workspaceId,
  activeCollectionId,
  activeItemId,
}) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] =
    useState("all");

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter((item) => {
      const preview =
        getMemoryPreviewText(item)?.toLowerCase() ||
        "";

      const matchesSearch =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        preview.includes(q);

      const matchesType =
        selectedType === "all" ||
        item.type === selectedType;

      return matchesSearch && matchesType;
    });
  }, [items, search, selectedType]);

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#fff",
      }}
    >
      {/* HEADER */}

      <div
        style={{
          padding: "14px 16px",
          borderBottom: "1px solid #eef2f7",
          display: "flex",
          gap: 10,
          alignItems: "center",
          background: "#fff",
        }}
      >
        <input
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          placeholder="Search memory..."
          style={{
            flex: 1,
            height: 38,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            padding: "0 12px",
            fontSize: 14,
            outline: "none",
            background: "#fff",
          }}
        />

        <select
          value={selectedType}
          onChange={(e) =>
            setSelectedType(e.target.value)
          }
          style={{
            height: 38,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            padding: "0 10px",
            fontSize: 13,
            background: "#fff",
            outline: "none",
          }}
        >
          <option value="all">
            All Types
          </option>

          {MEMORY_TYPES.map((type) => (
            <option key={type} value={type}>
              {MEMORY_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      {/* LIST */}

      <div
        style={{
          overflowY: "auto",
          flex: 1,
          padding: 14,
          display: "grid",
          gap: 12,
        }}
      >
        {!filteredItems.length ? (
          <div
            style={{
              padding: 30,
              color: "#64748b",
              fontSize: 14,
            }}
          >
            No memory items found.
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              onClick={() =>
                router.push(
                  `/workspace/${workspaceId}/memories/${item.collectionId}/${item.id}`
                )
              }
              style={{
                cursor: "pointer",
              }}
            >
              <MemoryCard
                note={item}
                active={
                  activeItemId === item.id
                }
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}