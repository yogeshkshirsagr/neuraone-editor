import prisma from "@/lib/prisma";
import { compactSource, sanitizeText } from "@/lib/agent/actions";

const readNoteTool = {
  name: "read_note",
  description: "Read a note selected from the current workspace.",
  parameters: {
    noteId: "string",
  },
  async execute({ noteId, workspaceId }) {
    if (!noteId) {
      return { note: null };
    }

    const note = await prisma.memoryItem.findFirst({
      where: { id: noteId, workspaceId },
      include: {
        collection: { select: { name: true } },
        space: { select: { name: true } },
        outgoingRelations: { include: { toMemory: { select: { id: true, title: true, workspaceId: true, type: true, updatedAt: true, summary: true } } } },
        incomingRelations: { include: { fromMemory: { select: { id: true, title: true, workspaceId: true, type: true, updatedAt: true, summary: true } } } },
      },
    });

    if (!note) {
      return { note: null };
    }

    return {
      note: {
        ...compactSource(note),
        content: sanitizeText(note.content, 2200),
        related: [
          ...note.outgoingRelations.map((relation) => compactSource(relation.toMemory, { direction: "outgoing" })),
          ...note.incomingRelations.map((relation) => compactSource(relation.fromMemory, { direction: "incoming" })),
        ].filter(Boolean).slice(0, 8),
      },
    };
  },
};

export default readNoteTool;
