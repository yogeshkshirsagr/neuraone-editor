import prisma from "./prisma";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function buildNoteRelationships(note) {
  try {
    //
    // GET OTHER NOTES
    //
    const otherNotes = await prisma.note.findMany({
      where: {
        workspaceId: note.workspaceId,
        NOT: {
          id: note.id,
        },
      },

      select: {
        id: true,
        title: true,
        summary: true,
        aiSummary: true,
      },

      take: 30,
    });

    if (otherNotes.length === 0) {
      return;
    }

    //
    // BUILD NOTE LIST
    //
    const noteList = otherNotes
      .map((n, i) => {
        return `
[${i}]
TITLE: ${n.title}

SUMMARY:
${n.summary || n.aiSummary || ""}
`;
      })
      .join("\n\n");

    //
    // ASK AI FOR RELATED NOTES
    //
    const completion =
      await openai.chat.completions.create({
        model: "gpt-4.1-mini",

        messages: [
          {
            role: "system",
            content: `
You are a knowledge graph engine.

Your task:
Find which notes are strongly related.

Return ONLY a JSON array.

Example:
[0,2,5]

Only include truly related notes.
`,
          },

          {
            role: "user",
            content: `
CURRENT NOTE:

TITLE:
${note.title}

CONTENT:
${note.content}

OTHER NOTES:
${noteList}
`,
          },
        ],

        response_format: {
          type: "json_object",
        },
      });

    //
    // PARSE AI RESPONSE
    //
    let parsed;

    try {
      parsed = JSON.parse(
        completion.choices[0].message.content
      );
    } catch {
      return;
    }

    const indexes =
      parsed.related || parsed.notes || [];

    //
    // CLEAR OLD RELATIONS
    //
    await prisma.noteRelation.deleteMany({
      where: {
        OR: [
          {
            fromNoteId: note.id,
          },
          {
            toNoteId: note.id,
          },
        ],
      },
    });

    //
    // CREATE RELATIONS
    //
    for (const index of indexes) {
      const relatedNote = otherNotes[index];

      if (!relatedNote) continue;

      await prisma.noteRelation.create({
        data: {
          fromNoteId: note.id,
          toNoteId: relatedNote.id,
        },
      });
    }

  } catch (error) {
    console.error(
      "RELATIONSHIP BUILD ERROR:",
      error
    );
  }
}