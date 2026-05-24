import prisma from "./prisma";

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

export async function buildNoteRelationships(memoryItem) {
  try {
    const others = await prisma.memoryItem.findMany({
      where: {
        workspaceId: memoryItem.workspaceId,
        NOT: { id: memoryItem.id },
        isArchived: false,
      },
      select: { id: true, title: true, summary: true, content: true },
      orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
      take: 40,
    });

    await prisma.memoryRelation.deleteMany({
      where: {
        OR: [{ fromMemoryId: memoryItem.id }, { toMemoryId: memoryItem.id }],
      },
    });

    const targetText = `${memoryItem.title || ""} ${memoryItem.summary || ""} ${memoryItem.content || ""}`;
    const relations = others
      .map((candidate) => {
        const score = overlapScore(targetText, `${candidate.title || ""} ${candidate.summary || ""} ${candidate.content || ""}`);
        return { id: candidate.id, score };
      })
      .filter((item) => item.score >= 0.28)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    if (!relations.length) return;

    await prisma.memoryRelation.createMany({
      data: relations.map((item) => ({ fromMemoryId: memoryItem.id, toMemoryId: item.id, score: item.score })),
    });
  } catch (error) {
    console.error("RELATIONSHIP BUILD ERROR:", error);
  }
}
