  export const MEMORY_TYPES = ["note", "document", "image", "link", "task"];

  export const MEMORY_TYPE_LABELS = {
    note: "Note",
    document: "Document",
    image: "Image",
    link: "Link",
    task: "Task",
  };

  export const MEMORY_TYPE_DESCRIPTIONS = {
    note: "Rich text thinking and connected ideas",
    document: "Uploaded files with document context",
    image: "Visual references and screenshots",
    link: "External URLs with preview metadata",
    task: "Action items with execution state",
  };

  export const STRUCTURED_MEMORY_TYPES = new Set(["document", "image", "link", "task"]);

  const DEFAULT_STRUCTURED_CONTENT = {
    document: {
      description: "",
      fileName: "",
      mimeType: "",
      extractedText: "",
      aiSummary: "",
      relatedMemoriesNote: "Related memories will appear here after indexing.",
    },
    image: {
  description: "",
  fileName: "",
  mimeType: "",
  fileSize: "",
  ocrText: "",
  aiDescription: "",
  aiSummary: "",
  extractedText: "",
},
    link: {
    url: "",
    siteName: "",
    favicon: "",
    title: "",
    description: "",
    image: "",
    extractedText: "",
    aiSummary: "",
    tags: [],
  },
    task: {
  description: "",

  status: "todo",

  priority: "medium",

  dueDate: "",

  assignee: "",

  progress: 0,

  labels: [],

  aiSummary: "",

  aiPlan: "",

  subtasks: [],

  linkedMemories: [],

  blockers: "",

  suggestedTools: [],

  executionNotes: "",

  completedAt: "",

  createdBy: "",
},
  };

  function cloneDefault(type) {
    if (type === "note") {
      return { body: "" };
    }

    return { ...(DEFAULT_STRUCTURED_CONTENT[type] || {}) };
  }

  export function isStructuredMemoryType(type) {
    return STRUCTURED_MEMORY_TYPES.has(type || "note");
  }

  export function stripHtml(value) {
    return String(value || "")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  export function parseMemoryContent(type, content) {
    const resolvedType = type || "note";

    if (!isStructuredMemoryType(resolvedType)) {
      return { body: String(content || "") };
    }

    const fallback = cloneDefault(resolvedType);
    if (!content) {
      return fallback;
    }

    if (typeof content === "object" && !Array.isArray(content)) {
      return { ...fallback, ...content };
    }

    try {
      const parsed = JSON.parse(String(content || "{}"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { ...fallback, ...parsed };
      }
    } catch {
      if (resolvedType === "document" || resolvedType === "image" || resolvedType === "task" || resolvedType === "link") {
        return { ...fallback, description: String(content || "") };
      }
    }

    return fallback;
  }

  export function serializeMemoryContent(type, value) {
    const resolvedType = type || "note";

    if (!isStructuredMemoryType(resolvedType)) {
      if (typeof value === "string") {
        return value;
      }

      return String(value?.body || "");
    }

    const payload = typeof value === "object" && value !== null ? value : cloneDefault(resolvedType);
    return JSON.stringify({ ...cloneDefault(resolvedType), ...payload });
  }

  export function getMemoryPreviewText(memoryItem) {
    const type = memoryItem?.type || "note";
    const content = parseMemoryContent(type, memoryItem?.content || "");

    if (type === "note") {
      return stripHtml(content.body || memoryItem?.summary || "");
    }

    if (type === "document") {
      return content.description || content.fileName || memoryItem?.summary || "Document memory";
    }

    if (type === "image") {
      return content.description || content.fileName || memoryItem?.summary || "Image memory";
    }

    if (type === "link") {
      return content.description || content.url || memoryItem?.externalUrl || "Link memory";
    }

    if (type === "task") {
      return content.description || `${content.status || "todo"} task`;
    }

    return memoryItem?.summary || "";
  }

  export function getMemorySearchText(memoryItemLike) {
    const type = memoryItemLike?.type || "note";
    const title = String(memoryItemLike?.title || "");
    const summary = String(memoryItemLike?.summary || "");
    const externalUrl = String(memoryItemLike?.externalUrl || "");
    const fileUrl = String(memoryItemLike?.fileUrl || "");
    const content = parseMemoryContent(type, memoryItemLike?.content || "");

    if (type === "note") {
      return [title, summary, stripHtml(content.body || "")].filter(Boolean).join("\n");
    }

    if (type === "document") {
      return [title, summary, content.fileName, content.mimeType, content.description, content.extractedText, content.aiSummary, fileUrl].filter(Boolean).join("\n");
    }

    if (type === "image") {
      return [title, summary, content.fileName, content.mimeType, content.description, content.ocrText, content.aiDescription, content.aiSummary, content.extractedText, fileUrl].filter(Boolean).join("\n");
    }

    if (type === "link") {
      return [
        title,
        summary,
        content.url,
        content.siteName,
        content.title,
        content.description,
        content.aiSummary,
        content.extractedText,
        ...(content.tags || []),
        externalUrl,
      ].filter(Boolean).join("\n");
    }

    if (type === "task") {
  return [
    title,
    summary,

    content.description,

    content.status,
    content.priority,

    content.dueDate,
    content.assignee,

    content.aiSummary,
    content.aiPlan,

    content.blockers,

    ...(content.labels || []),

    ...(content.subtasks || []).map((task) =>
      typeof task === "string" ? task : task.text
    ),

    ...(content.linkedMemories || []).map((memory) =>
      typeof memory === "string"
        ? memory
        : `${memory.title || ""} ${memory.type || ""}`
    ),

  ]
    .filter(Boolean)
    .join("\n");
}
    return [title, summary].filter(Boolean).join("\n");
  }

  export function createInitialMemoryContent(type, seed = {}) {
    const resolvedType = type || "note";

    if (!isStructuredMemoryType(resolvedType)) {
      return serializeMemoryContent("note", seed.body || "");
    }

    return serializeMemoryContent(resolvedType, { ...cloneDefault(resolvedType), ...seed });
  }
