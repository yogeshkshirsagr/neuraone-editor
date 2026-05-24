import prisma from "@/lib/prisma";
import { compactSource } from "@/lib/agent/actions";

function tokenize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3);
}

function overlapScore(a, b) {
  const left = new Set(tokenize(a));
  const right = new Set(tokenize(b));
  if (!left.size || !right.size) return 0;
  let overlap = 0;
  for (const token of left) {
    if (right.has(token)) overlap += 1;
  }
  return overlap / Math.min(left.size, right.size);
}

function sharedTagsScore(a = [], b = []) {
  const left = new Set(a.map((tag) => String(tag).toLowerCase()));
  const right = new Set(b.map((tag) => String(tag).toLowerCase()));
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const tag of left) {
    if (right.has(tag)) shared += 1;
  }
  return shared / Math.min(left.size, right.size);
}

function confidenceLabel(score) {
  if (score >= 0.9) return "strong";
  if (score >= 0.76) return "good";
  return "weak";
}

const findRelatedNotesTool = {
  name: "find_related_notes",
  description: "Find notes directly connected to a workspace note.",
  parameters: {
    noteId: "string",
  },
  async execute({ noteId, workspaceId }) {
    if (!noteId) {
      return { related: [] };
    }

    const target = await prisma.memoryItem.findFirst({
      where: { id: noteId, workspaceId },
      select: {
        id: true,
        title: true,
        summary: true,
        tags: true,
      },
    });

    if (!target) {
      return { related: [] };
    }

    const relations = await prisma.memoryRelation.findMany({
      where: {
        OR: [
          { fromMemoryId: noteId },
          { toMemoryId: noteId },
        ],
      },
      include: {
        fromMemory: {
          select: {
            id: true,
            workspaceId: true,
            title: true,
            summary: true,
            tags: true,
            type: true,
            updatedAt: true,
            collection: { select: { name: true } },
            space: { select: { name: true } },
          },
        },
        toMemory: {
          select: {
            id: true,
            workspaceId: true,
            title: true,
            summary: true,
            tags: true,
            type: true,
            updatedAt: true,
            collection: { select: { name: true } },
            space: { select: { name: true } },
          },
        },
      },
      take: 12,
    });

    const pairKeys = new Set(relations.map((relation) => `${relation.fromMemoryId}:${relation.toMemoryId}`));
    const targetText = `${target.title} ${target.summary || ""}`;

    const related = relations
      .map((relation) => {
        const note = relation.fromMemoryId === noteId ? relation.toMemory : relation.fromMemory;
        if (note.workspaceId !== workspaceId) return null;
        const mutual = pairKeys.has(`${note.id}:${noteId}`) && pairKeys.has(`${noteId}:${note.id}`);
        const noteText = `${note.title} ${note.summary || ""}`;
        const semanticOverlap = overlapScore(targetText, noteText);
        const tagOverlap = sharedTagsScore(target.tags, note.tags);
        const score = Math.min(0.99, (mutual ? 0.9 : 0.78) + semanticOverlap * 0.08 + tagOverlap * 0.08);
        if (score < 0.76) return null;

        return compactSource(note, {
          confidence: confidenceLabel(score),
          confidenceScore: score.toFixed(3),
          similarity: score.toFixed(3),
          relationStrength: mutual ? "bidirectional" : "direct",
          relationDirection: relation.fromMemoryId === noteId ? "outgoing" : "incoming",
        });
      })
      .filter(Boolean)
      .sort((a, b) => Number(b.confidenceScore || 0) - Number(a.confidenceScore || 0))
      .slice(0, 4);

    return { related };
  },
};

export default findRelatedNotesTool;
