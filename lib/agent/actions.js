export const TOOL_STATUS = {
  QUEUED: "queued",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
};

export function sanitizeText(value, maxLength = 500) {
  return String(value || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function noteLabel(note) {
  return note?.title ? `Reading "${note.title}"` : "Reading note";
}

export function compactSource(note, extra = {}) {
  if (!note) return null;

  const outgoing = Array.isArray(note.outgoingRelations) ? note.outgoingRelations.length : 0;
  const incoming = Array.isArray(note.incomingRelations) ? note.incomingRelations.length : 0;

  return {
    noteId: note.id || note.noteId,
    workspaceId: note.workspaceId,
    title: note.title || "Untitled",
    folderName: note.collection?.name || note.space?.name || note.folderName || "General",
    type: note.type || "note",
    preview: sanitizeText(note.summary || note.content || note.chunkContent || "", 240),
    updatedAt: note.updatedAt || null,
    relationCount: outgoing + incoming || extra.relationCount || 0,
    ...extra,
  };
}

export function summarizeToolOutput(toolName, output) {
  if (toolName === "search_notes") {
    const count = output?.results?.length || 0;
    return count ? `Found ${count} relevant ${count === 1 ? "note" : "notes"}` : "No strong note matches found";
  }

  if (toolName === "read_note") {
    return output?.note?.title ? `Read "${output.note.title}"` : "Read note";
  }

  if (toolName === "update_note") {
    return output?.note?.title ? `Updated "${output.note.title}"` : "Updated note";
  }

  if (toolName === "create_note") {
    return output?.note?.title ? `Created "${output.note.title}"` : "Created note";
  }

  if (toolName === "find_related_notes") {
    const count = output?.related?.length || 0;
    return count ? `Found ${count} connected ${count === 1 ? "note" : "notes"}` : "No strong note connections found";
  }

  return "Completed";
}
