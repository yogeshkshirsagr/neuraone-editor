import prisma from "@/lib/prisma";
import { chunkText } from "@/lib/chunkText";
import { createEmbedding } from "@/lib/embeddings";
import { compactSource } from "@/lib/agent/actions";

function stripHtml(value) {
  return String(value || "").replace(/<[^>]*>/g, " ");
}

function isHtmlContent(value) {
  return /<\/?[a-z][\s\S]*>/i.test(value || "");
}

function extractUrl(value) {
  const match = String(value || "").match(/\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<]*)?/i);
  return match?.[0] || null;
}

function normalizeUrl(value) {
  if (!value) return null;
  const trimmed = value.trim().replace(/[),.;]+$/g, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function urlLabel(url) {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function hasUrl(content, url) {
  if (!url) return false;
  const label = urlLabel(url);
  return String(content || "").toLowerCase().includes(url.toLowerCase()) || String(content || "").toLowerCase().includes(label.toLowerCase());
}

function makeMarkdownLink(url) {
  return `[${urlLabel(url)}](${url})`;
}

function makeHtmlLink(url) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${urlLabel(url)}</a>`;
}

function insertMarkdownLink(content, url) {
  if (hasUrl(content, url)) return content;

  const lines = String(content || "").split(/\r?\n/);
  const linkLine = `- ${makeMarkdownLink(url)}`;
  const linksHeadingIndex = lines.findIndex((line) => /^#{1,3}\s+links\s*$/i.test(line.trim()));

  if (linksHeadingIndex >= 0) {
    const nextHeadingIndex = lines.findIndex((line, index) => index > linksHeadingIndex && /^#{1,6}\s+/.test(line.trim()));
    const insertAt = nextHeadingIndex === -1 ? lines.length : nextHeadingIndex;
    lines.splice(insertAt, 0, linkLine);
    return lines.join("\n").trim();
  }

  return `${String(content || "").trim()}\n\n## Links\n${linkLine}`.trim();
}

function insertHtmlLink(content, url) {
  if (hasUrl(content, url)) return content;

  const link = `<p>${makeHtmlLink(url)}</p>`;
  const linksHeading = String(content || "").match(/<h[1-3][^>]*>\s*links\s*<\/h[1-3]>/i);
  if (linksHeading?.index !== undefined) {
    const insertAt = linksHeading.index + linksHeading[0].length;
    return `${content.slice(0, insertAt)}${link}${content.slice(insertAt)}`;
  }

  return `${String(content || "").trim()}<h2>Links</h2>${link}`.trim();
}

function extractSectionName(instruction) {
  const match = String(instruction || "").match(/\b(?:under|in|inside|into)\s+(?:the\s+)?["“]?([^"”\n]+?)["”]?\s+(?:section|heading)\b/i);
  return match?.[1]?.trim() || null;
}

function insertMarkdownSection(content, sectionName, addition) {
  const lines = String(content || "").split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    return match && match[2].trim().toLowerCase() === sectionName.toLowerCase();
  });

  if (headingIndex === -1) return null;

  const nextHeadingIndex = lines.findIndex((line, index) => index > headingIndex && /^#{1,6}\s+/.test(line.trim()));
  const insertAt = nextHeadingIndex === -1 ? lines.length : nextHeadingIndex;
  lines.splice(insertAt, 0, "", addition);
  return lines.join("\n").trim();
}

function mergeContent({ existingContent, incomingContent, instruction, append }) {
  const cleanIncoming = String(incomingContent || "").trim();
  if (!cleanIncoming) return existingContent || "";

  const url = normalizeUrl(extractUrl(cleanIncoming) || extractUrl(instruction));
  if (url) {
    return isHtmlContent(existingContent)
      ? insertHtmlLink(existingContent || "", url)
      : insertMarkdownLink(existingContent || "", url);
  }

  const sectionName = extractSectionName(instruction);
  if (sectionName && !isHtmlContent(existingContent)) {
    const sectionUpdate = insertMarkdownSection(existingContent || "", sectionName, cleanIncoming);
    if (sectionUpdate) return sectionUpdate;
  }

  if (!append) return cleanIncoming;
  return `${existingContent || ""}\n\n${cleanIncoming}`.trim();
}

async function rebuildChunks(note, content) {
  await prisma.memoryChunk.deleteMany({ where: { memoryItemId: note.id } });
  const chunks = chunkText(content || "");

  for (let index = 0; index < chunks.length; index += 1) {
    const chunk = chunks[index];
    const created = await prisma.memoryChunk.create({
      data: {
        memoryItemId: note.id,
        workspaceId: note.workspaceId,
        content: chunk,
        chunkIndex: index,
        tokenCount: chunk.length,
        metadata: { title: note.title, type: note.type },
      },
      select: { id: true },
    });

    try {
      const embedding = await createEmbedding(chunk);
      if (embedding) {
        await prisma.memoryChunk.update({
          where: { id: created.id },
          data: { embedding },
        });
      }
    } catch (error) {
      console.error(`AGENT UPDATE NOTE EMBEDDING ERROR ${index}:`, error);
    }
  }
}

const updateNoteTool = {
  name: "update_note",
  description: "Update an existing workspace note when the user explicitly asks to change it.",
  parameters: {
    memoryItemId: "string",
    title: "string",
    content: "string",
    append: "boolean",
  },
  async execute({ memoryItemId, title, content, instruction = "", append = true, workspaceId }) {
    if (!memoryItemId) {
      return { note: null };
    }

    const existing = await prisma.memoryItem.findFirst({
      where: { id: memoryItemId, workspaceId },
      include: { collection: { select: { name: true } }, space: { select: { name: true } } },
    });

    if (!existing) {
      return { note: null };
    }

    const safeTitle = title ? String(title).trim().slice(0, 120) : existing.title;
    const safeContent = mergeContent({
      existingContent: existing.content || "",
      incomingContent: content,
      instruction,
      append,
    });

    const updated = await prisma.memoryItem.update({
      where: { id: existing.id },
      data: {
        title: safeTitle,
        content: safeContent,
        summary: stripHtml(safeContent).slice(0, 300),
        embeddingReady: false,
      },
      include: { collection: { select: { name: true } }, space: { select: { name: true } } },
    });

    await rebuildChunks(updated, safeContent);
    await prisma.memoryItem.update({ where: { id: updated.id }, data: { embeddingReady: true } });

    return { note: compactSource(updated) };
  },
};

export default updateNoteTool;
