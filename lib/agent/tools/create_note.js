import prisma from "@/lib/prisma";
import { chunkText } from "@/lib/chunkText";
import { createEmbedding } from "@/lib/embeddings";
import { compactSource } from "@/lib/agent/actions";

async function indexChunks(note, content) {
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
      console.error(`AGENT CREATE NOTE EMBEDDING ERROR ${index}:`, error);
    }
  }
}

const createNoteTool = {
  name: "create_note",
  description: "Create a new workspace note when the user explicitly asks for one.",
  parameters: {
    title: "string",
    content: "string",
  },
  async execute({ title, content, workspaceId, userId }) {
    const safeTitle = String(title || "Untitled").trim().slice(0, 120) || "Untitled";
    const safeContent = String(content || "").trim();

    const note = await prisma.memoryItem.create({
      data: {
        workspaceId,
        userId,
        title: safeTitle,
        content: safeContent,
        type: "note",
        summary: safeContent.replace(/<[^>]*>/g, " ").slice(0, 300),
      },
      include: { collection: { select: { name: true } }, space: { select: { name: true } } },
    });

    await indexChunks(note, safeContent);
    await prisma.memoryItem.update({ where: { id: note.id }, data: { embeddingReady: true } });

    return { note: compactSource(note) };
  },
};

export default createNoteTool;
