import prisma from "@/lib/prisma";
import { createEmbedding } from "@/lib/embeddings";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "any",
  "are",
  "about",
  "for",
  "from",
  "how",
  "into",
  "is",
  "list",
  "mention",
  "notes",
  "note",
  "of",
  "on",
  "or",
  "show",
  "the",
  "to",
  "what",
  "which",
  "with",
  "within",
  "workspace",
]);

function tokenize(input) {
  return (input || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (token) =>
        token.length >= 3 &&
        !STOP_WORDS.has(token)
    );
}

function normalizePreview(value) {
  return (value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cosineSimilarity(vecA, vecB) {
  if (
    !Array.isArray(vecA) ||
    !Array.isArray(vecB) ||
    vecA.length !== vecB.length
  ) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (!normA || !normB) {
    return 0;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function keywordScore(text, terms) {
  if (!text || !terms.length) return 0;

  const lower = text.toLowerCase();

  let matches = 0;

  for (const term of terms) {
    if (lower.includes(term)) {
      matches += 1;
    }
  }

  return matches / terms.length;
}

function buildSourceRow(item, score) {
  return {
    noteId: item.id,
    memoryItemId: item.id,
    collectionId: item.collectionId,
    workspaceId: item.workspaceId,

    title: item.title || "Untitled",

    collectionName:
      item.collection?.name || "General",

    spaceName:
      item.space?.name || "General",

    type: item.type || "note",

    preview: normalizePreview(
      item.summary || ""
    ).slice(0, 240),

    similarity: Number(score).toFixed(3),

    score: Number(score).toFixed(3),

    confidence:
      score >= 0.78
        ? "high"
        : score >= 0.55
        ? "medium"
        : "low",

    confidenceScore:
      Number(score).toFixed(3),

    relationCount:
      (item.outgoingRelations?.length || 0) +
      (item.incomingRelations?.length || 0),

    updatedAt: item.updatedAt || null,
  };
}

export async function hybridRetrieveNotes({
  query,
  workspaceId,
  limit = 6,
  minScore = 0.25,
}) {
  const trimmed = (query || "").trim();

  if (!trimmed || !workspaceId) {
    return [];
  }

  const queryEmbedding =
    await createEmbedding(trimmed);

  const terms = tokenize(trimmed);

  const items =
    await prisma.memoryItem.findMany({
      where: {
        workspaceId,
        isArchived: false,
        embeddingReady: true,
      },

      include: {
        collection: {
          select: { name: true },
        },

        space: {
          select: { name: true },
        },

        outgoingRelations: {
          select: { id: true },
        },

        incomingRelations: {
          select: { id: true },
        },
      },

      take: 80,
    });

  const ranked = items.map((item) => {
    const semanticScore =
      cosineSimilarity(
        queryEmbedding,
        item.embedding || []
      );

    const haystack = `
      ${item.title || ""}
      ${item.summary || ""}
      ${JSON.stringify(item.content || "")}
      ${(item.tags || []).join(" ")}
    `;

    const keyword =
      keywordScore(haystack, terms);

    const hybridScore =
      semanticScore * 0.75 +
      keyword * 0.25;

    return {
      ...item,

      semanticScore,

      keywordScore: keyword,

      hybridScore,

      source: buildSourceRow(
        item,
        hybridScore
      ),
    };
  });

  return ranked
    .filter(
      (item) =>
        item.hybridScore >= minScore
    )
    .sort(
      (a, b) =>
        b.hybridScore - a.hybridScore
    )
    .slice(0, limit);
}

export function pickSourcesUsedInAnswer(
  retrieved,
  _answer,
  maxSources = 4
) {
  return (retrieved || [])
    .slice(0, maxSources)
    .map((row) => row.source)
    .filter(
      (source, index, all) =>
        all.findIndex(
          (item) =>
            item.noteId === source.noteId
        ) === index
    );
}