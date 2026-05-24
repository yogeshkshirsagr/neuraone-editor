function isCreateRequest(message) {
  return /\b(create|make|draft|start|write)\b/i.test(message) && /\b(note|memo|doc)\b/i.test(message);
}

function isUpdateRequest(message) {
  return /\b(update|append|add|change|edit)\b/i.test(message) && /\b(note|memo|doc)\b/i.test(message);
}

function isRelationRequest(message) {
  return /\b(connected|connection|linked|related|relation|backlink|links?)\b/i.test(message);
}

function extractQuotedTitle(message) {
  const quoted = message.match(/["“](.+?)["”]/);
  if (quoted?.[1]) return quoted[1].trim();
  return null;
}

function extractNoteBody(message) {
  const url = message.match(/\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<]*)?/i);
  if (url?.[0]) return url[0];

  const afterColon = message.split(":").slice(1).join(":").trim();
  if (afterColon.length > 10) return afterColon;

  return message.replace(/\b(create|make|draft|start|write|update|append|add|change|edit)\b/gi, "").trim();
}

function extractTargetQuery(message) {
  const quoted = extractQuotedTitle(message);
  if (quoted) return quoted;

  const patterns = [
    /\b(?:to|in|into|on)\s+(?:the\s+)?(.+?)\s+(?:note|memo|doc)\b/i,
    /\b(?:note|memo|doc)\s+(?:called|named|titled)\s+(.+)$/i,
    /\b(?:connected|linked|related)\s+to\s+(.+)$/i,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match?.[1]) {
      return match[1].replace(/\b(?:the|a|an)\b/gi, " ").replace(/\s+/g, " ").trim();
    }
  }

  return message;
}

export function planAgentActions({ message }) {
  const trimmed = String(message || "").trim();
  const quotedTitle = extractQuotedTitle(trimmed);
  const updateIntent = isUpdateRequest(trimmed);
  const relationIntent = isRelationRequest(trimmed);
  const targetQuery = extractTargetQuery(trimmed);

  const steps = [
    {
      toolName: "search_notes",
      label: "Searching workspace notes",
      description: "Finding relevant notes and context",
      input: { query: updateIntent ? targetQuery : trimmed, limit: relationIntent ? 4 : 6 },
    },
  ];

  if (isCreateRequest(trimmed)) {
    steps.push({
      toolName: "create_note",
      label: "Creating note",
      description: "Writing a new workspace note",
      input: {
        title: quotedTitle || trimmed.replace(/\s+/g, " ").slice(0, 72),
        content: extractNoteBody(trimmed),
      },
      requiresExplicitIntent: true,
    });
    return steps;
  }

  if (updateIntent) {
    steps.push({
      toolName: "read_note",
      label: "Reading target note",
      description: "Checking the strongest matching note before updating",
      input: { useTopSearchResult: true },
    });
    steps.push({
      toolName: "update_note",
      label: "Updating note section",
      description: "Applying the requested note change",
      input: {
        useTopSearchResult: true,
        content: extractNoteBody(trimmed),
        instruction: trimmed,
        append: true,
      },
      requiresExplicitIntent: true,
    });
    return steps;
  }

  steps.push({
    toolName: "read_note",
    label: "Reading note",
    description: "Opening the strongest matching note",
    input: { useTopSearchResult: true },
  });

  if (relationIntent) {
    steps.push({
      toolName: "find_related_notes",
      label: "Finding connected notes",
      description: "Checking direct note relationships",
      input: { useTopSearchResult: true },
    });
  }

  return steps;
}
