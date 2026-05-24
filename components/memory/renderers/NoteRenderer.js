"use client";

import MemoryEditor from "@/components/memory/MemoryEditor";

export default function NoteRenderer({ memoryItem, memoryItems, workspaceId, collectionId }) {
  return (
    <MemoryEditor
      note={memoryItem}
      notes={memoryItems}
      workspaceId={workspaceId}
      folderId={collectionId}
      typeOptions={["note"]}
    />
  );
}
