import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import OpenAI from "openai";

import prisma from "@/lib/prisma";
import { createEmbedding } from "@/lib/embeddings";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req) {
  try {
    //
    // AUTH
    //
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          error: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    //
    // BODY
    //
    const body = await req.json();

    const {
      message,
      workspaceId,
      conversationId,
    } = body;

    //
    // VALIDATION
    //
    if (
      !message ||
      !workspaceId ||
      !conversationId
    ) {
      return NextResponse.json(
        {
          error:
            "Missing required fields",
        },
        {
          status: 400,
        }
      );
    }

    //
    // VERIFY WORKSPACE
    //
    const workspace =
      await prisma.workspace.findFirst({
        where: {
          id: workspaceId,
          ownerId: userId,
        },
      });

    if (!workspace) {
      return NextResponse.json(
        {
          error:
            "Workspace not found",
        },
        {
          status: 404,
        }
      );
    }

    //
    // VERIFY CONVERSATION
    //
    const conversation =
      await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          workspaceId,
          userId,
        },

        select: {
          id: true,
          title: true,
          memorySummary: true,
        },
      });

    if (!conversation) {
      return NextResponse.json(
        {
          error:
            "Conversation not found",
        },
        {
          status: 404,
        }
      );
    }

    //
    // SAVE USER MESSAGE
    //
    await prisma.chatMessage.create({
      data: {
        conversationId,
        role: "user",
        content: message,
        sources: [],
      },
    });

    //
    // NORMALIZED QUERY
    //
    const normalizedMessage =
      message.toLowerCase();

    //
    // DETECT LIST QUESTIONS
    //
    const isListQuery =
      normalizedMessage.includes(
        "which notes"
      ) ||
      normalizedMessage.includes(
        "related notes"
      ) ||
      normalizedMessage.includes(
        "show notes"
      ) ||
      normalizedMessage.includes(
        "mention"
      ) ||
      normalizedMessage.includes(
        "list notes"
      );

    //
    // KEYWORDS
    //
    const keywords =
      normalizedMessage
        .replace(/[^\w\s]/g, "")
        .split(" ")
        .filter(
          (w) => w.length > 3
        );

    //
    // QUERY EMBEDDING
    //
    const queryEmbedding =
      await createEmbedding(message);

    //
    // VECTOR SEARCH
    //
    let retrievedChunks = [];

    try {
      retrievedChunks =
        await prisma.$queryRawUnsafe(
          `
          SELECT
            nc.id,
            nc.content,
            nc."chunkIndex",

            n.id as "noteId",
            n.title,
            n.summary,
            n."aiSummary",
            n.type,
            n."folderId",
            n."workspaceId",

            f.name as "folderName",

            1 - (
              nc.embedding <=> $1::vector
            ) AS similarity

          FROM "NoteChunk" nc

          JOIN "Note" n
            ON nc."noteId" = n.id

          LEFT JOIN "Folder" f
            ON n."folderId" = f.id

          WHERE
            nc."workspaceId" = $2
            AND nc.embedding IS NOT NULL

          ORDER BY
            nc.embedding <=> $1::vector

          LIMIT 15
          `,
          `[${queryEmbedding.join(",")}]`,
          workspaceId
        );

    } catch (vectorError) {
      console.error(
        "VECTOR SEARCH ERROR:",
        vectorError
      );
    }

    //
    // FILTER LOW RELEVANCE
    //
    retrievedChunks =
      retrievedChunks.filter(
        (chunk) =>
          Number(
            chunk.similarity || 0
          ) > 0.55
      );

    //
    // STRICT FILTER
    // FOR NOTE LIST QUERIES
    //
    if (isListQuery) {
      const usefulKeywords =
        keywords.filter(
          (k) =>
            ![
              "which",
              "notes",
              "related",
              "show",
              "mention",
              "list",
              "about",
            ].includes(k)
        );

      retrievedChunks =
        retrievedChunks.filter(
          (chunk) => {
            const combined =
              `
${chunk.title || ""}
${chunk.summary || ""}
${chunk.aiSummary || ""}
${chunk.content || ""}
`
                .toLowerCase();

            return usefulKeywords.some(
              (keyword) =>
                combined.includes(
                  keyword
                )
            );
          }
        );
    }

    //
    // MERGE CHUNKS INTO NOTES
    //
    const noteMap = new Map();

    retrievedChunks.forEach(
      (chunk) => {
        if (
          !noteMap.has(
            chunk.noteId
          )
        ) {
          noteMap.set(
            chunk.noteId,
            {
              id: chunk.noteId,

              title:
                chunk.title,

              summary:
                chunk.summary,

              aiSummary:
                chunk.aiSummary,

              type:
                chunk.type ||
                "Knowledge",

              folderId:
                chunk.folderId,

              folderName:
                chunk.folderName ||
                "General",

              workspaceId:
                chunk.workspaceId,

              content:
                chunk.content,

              similarity:
                Number(
                  chunk.similarity
                ),
            }
          );
        }
      }
    );

    //
    // FINAL NOTES
    //
    const retrievedNotes =
      Array.from(
        noteMap.values()
      ).slice(0, 5);

    //
    // NO MATCH
    //
    if (
      retrievedNotes.length === 0
    ) {
      const fallback =
        "I could not find relevant information in your workspace notes.";

      await prisma.chatMessage.create({
        data: {
          conversationId,
          role: "assistant",
          content: fallback,
          sources: [],
        },
      });

      return NextResponse.json({
        success: true,
        message: fallback,
        sources: [],
      });
    }

    //
    // CONTEXT
    //
    const context =
      retrievedNotes
        .map((note) => {
          return `
TITLE:
${note.title}

FOLDER:
${note.folderName}

SUMMARY:
${note.summary || note.aiSummary || ""}

CONTENT:
${String(
  note.content || ""
)
  .replace(/<[^>]*>/g, "")
  .slice(0, 1800)}
`;
        })
        .join(
          "\n\n------------------\n\n"
        );

    //
    // CHAT HISTORY
    //
    const history =
      await prisma.chatMessage.findMany({
        where: {
          conversationId,
        },

        orderBy: {
          createdAt: "asc",
        },

        take: 6,

        select: {
          role: true,
          content: true,
        },
      });

    //
    // AI COMPLETION
    //
    const completion =
      await openai.chat.completions.create({
        model: "gpt-4.1-mini",

        temperature: 0.1,

        messages: [
          {
            role: "system",

            content: `
You are NeuraOne AI.

You answer ONLY from workspace knowledge.

STRICT RULES:

1. Never hallucinate notes.

2. Never mention notes not present in context.

3. Use ONLY relevant notes.

4. If user asks:
- which notes
- related notes
- mention notes
- show notes

Return ONLY matching notes.

5. Never summarize unrelated notes.

6. Keep responses concise.

7. If answer unavailable say:
"I could not find that in workspace notes."

WORKSPACE:
${workspace.name}

MEMORY:
${conversation.memorySummary || ""}

WORKSPACE NOTES:
${context}
`,
          },

          ...history.map((m) => ({
            role: m.role,
            content: m.content,
          })),

          {
            role: "user",
            content: message,
          },
        ],
      });

    //
    // AI MESSAGE
    //
    const aiMessage =
      completion?.choices?.[0]
        ?.message?.content ||
      "I could not generate a response.";

    //
    // FILTER SOURCES
    //
    const cleanSources =
      retrievedNotes
        .filter((note) => {
          const lower =
            aiMessage.toLowerCase();

          return (
            lower.includes(
              note.title.toLowerCase()
            ) ||
            Number(
              note.similarity
            ) > 0.82
          );
        })
        .slice(0, 4)
        .map((note) => ({
          noteId: note.id,

          folderId:
            note.folderId,

          workspaceId:
            note.workspaceId,

          title:
            note.title,

          folderName:
            note.folderName,

          type:
            note.type,

          similarity:
            Number(
              note.similarity
            ).toFixed(3),

          preview: String(
            note.summary ||
              note.content ||
              ""
          )
            .replace(/\n/g, " ")
            .slice(0, 220),
        }));

    //
    // SAVE AI MESSAGE
    //
    await prisma.chatMessage.create({
      data: {
        conversationId,
        role: "assistant",
        content: aiMessage,
        sources: cleanSources,
      },
    });

    //
    // UPDATE MEMORY
    //
    await prisma.conversation.update({
      where: {
        id: conversationId,
      },

      data: {
        lastMessage: message,

        memorySummary:
          aiMessage.slice(
            0,
            1200
          ),

        discussedNotes:
          cleanSources.map(
            (s) => s.title
          ),

        activeTopics: keywords,

        lastAIState:
          "Answered workspace question",
      },
    });

    //
    // AUTO TITLE
    //
    if (
      conversation.title ===
      "New Chat"
    ) {
      await prisma.conversation.update({
        where: {
          id: conversationId,
        },

        data: {
          title:
            message
              .replace(/\n/g, " ")
              .slice(0, 42) ||
            "New Chat",
        },
      });
    }

    //
    // RESPONSE
    //
    return NextResponse.json({
      success: true,
      message: aiMessage,
      sources: cleanSources,
    });

  } catch (error) {
    console.error(
      "CHAT ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Chat is unavailable right now.",
      },
      {
        status: 500,
      }
    );
  }
}