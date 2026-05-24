import "server-only";

import prisma from "@/lib/prisma";
import { chunkText } from "@/lib/chunkText";
import {
  createEmbedding,
  extractKeywords,
  generateAISummary,
} from "@/lib/embeddings";
import { getMemorySearchText } from "@/lib/memoryTypes";

export async function rebuildMemoryItemIndex(
  memoryItem
) {
  const memoryItemId = memoryItem?.id;

  const workspaceId =
    memoryItem?.workspaceId;

  if (!memoryItemId || !workspaceId) {
    return;
  }

  /*
    =====================================
    SEARCHABLE TEXT
    =====================================
  */

  const searchText =
    getMemorySearchText(memoryItem);
  const keywords =
  await extractKeywords(searchText);

  const summary =
  await generateAISummary(searchText);

await prisma.memoryItem.update({
  where: { id: memoryItemId },

  data: {
    summary,
    tags: keywords.slice(0, 12),
  },
});

  if (!searchText?.trim()) {
    return;
  }

  /*
    =====================================
    CHUNKING
    =====================================
  */

  const chunks = chunkText(searchText);

  /*
    =====================================
    DELETE OLD CHUNKS
    =====================================
  */

  await prisma.memoryChunk.deleteMany({
    where: { memoryItemId },
  });

  /*
    =====================================
    CREATE CHUNK EMBEDDINGS
    =====================================
  */

  for (
    let index = 0;
    index < chunks.length;
    index += 1
  ) {
    const chunk = chunks[index];

    try {
      const embedding =
        await createEmbedding(
          chunk.text
        );

      await prisma.memoryChunk.create({
        data: {
          memoryItemId,

          workspaceId,

          content: chunk.text,

          chunkIndex: chunk.index,

          tokenCount:
            chunk.tokenEstimate,

          charCount:
            chunk.charCount,

          embedding,

          keywords:
            memoryItem.tags || [],

          metadata: {
            title: memoryItem.title,

            type: memoryItem.type,
          },
        },
      });
    } catch (error) {
      console.error(
        `CHUNK EMBEDDING ERROR ${index}:`,
        error
      );
    }
  }

  /*
    =====================================
    MEMORY-LEVEL EMBEDDING
    =====================================
  */

  try {
    const combinedEmbedding =
      await createEmbedding(
        searchText
      );

    await prisma.memoryItem.update({
      where: { id: memoryItemId },

      data: {
        embedding:
          combinedEmbedding,

        embeddingReady: true,

        indexedAt: new Date(),
      },
    });
  } catch (error) {
    console.error(
      "MEMORY ITEM EMBEDDING ERROR:",
      error
    );

    await prisma.memoryItem.update({
      where: { id: memoryItemId },

      data: {
        embeddingReady: true,

        indexedAt: new Date(),
      },
    });
  }
}
