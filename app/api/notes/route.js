import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

import { chunkText } from "@/lib/chunkText";
import { createEmbedding } from "@/lib/embeddings";

import { buildNoteRelationships } from "@/lib/buildRelations";

//
// =========================
// GET NOTES
// =========================
//
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);

    const folderId =
      searchParams.get("folderId");

    const workspaceId =
      searchParams.get("workspaceId");

    if (!folderId && !workspaceId) {
      return NextResponse.json([]);
    }

    const where = {
      ...(workspaceId
        ? { workspaceId }
        : {}),

      ...(folderId
        ? { folderId }
        : {}),
    };

    const notes =
      await prisma.note.findMany({
        where,

        orderBy: [
          {
            isPinned: "desc",
          },

          {
            updatedAt: "desc",
          },
        ],
      });

    return NextResponse.json(notes);

  } catch (error) {
    console.error(
      "GET NOTES ERROR:",
      error
    );

    return NextResponse.json(
      {
        error: "Failed to fetch notes",
      },
      {
        status: 500,
      }
    );
  }
}

//
// =========================
// CREATE NOTE
// =========================
//
export async function POST(req) {
  try {
    console.log(
      "🚀 NOTE CREATE STARTED"
    );

    const body = await req.json();

    const {
      folderId,
      workspaceId,
      userId,

      title,
      content,

      type,
      tags,
      summary,

      isPinned,
    } = body;

    //
    // VALIDATION
    //
    if (!workspaceId || !userId) {
      return NextResponse.json(
        {
          error:
            "Missing workspaceId or userId",
        },
        {
          status: 400,
        }
      );
    }

    //
    // SAFE VALUES
    //
    const safeTitle =
      title || "Untitled";

    const safeContent =
      content || "";

    //
    // CREATE NOTE
    //
    const note =
      await prisma.note.create({
        data: {
          title: safeTitle,

          content: safeContent,

          type: type || "note",

          tags: tags || [],

          summary: summary || "",

          aiSummary:
            summary ||
            safeContent.slice(0, 500),

          isPinned:
            isPinned || false,

          embeddingReady: false,

          folderId,
          workspaceId,
          userId,
        },
      });

    console.log(
      "✅ NOTE CREATED:",
      note.id
    );

    //
    // CREATE CHUNKS
    //
    const chunks =
      chunkText(safeContent);

    console.log(
      "📦 TOTAL CHUNKS:",
      chunks.length
    );

    //
    // INSERT CHUNKS
    //
    for (
      let i = 0;
      i < chunks.length;
      i++
    ) {
      try {
        const chunk = chunks[i];

        //
        // CREATE EMBEDDING
        //
        let embedding = null;

        try {
          embedding =
            await createEmbedding(
              chunk
            );
        } catch (
          embeddingError
        ) {
          console.error(
            `CHUNK ${i} EMBEDDING ERROR:`,
            embeddingError
          );
        }

        //
        // CREATE CHUNK
        //
        const createdChunk =
          await prisma.noteChunk.create({
            data: {
              noteId: note.id,

              workspaceId,

              content: chunk,

              chunkIndex: i,

              tokenCount:
                chunk.length,

              metadata: {
                title: safeTitle,
                type:
                  type || "note",
              },
            },
          });

        //
        // OPTIONAL:
        // SAVE VECTOR VIA RAW SQL
        //
        if (embedding) {
          try {
            await prisma.$executeRawUnsafe(
              `
              UPDATE "NoteChunk"
              SET embedding = $1::vector
              WHERE id = $2
              `,
              JSON.stringify(embedding),
              createdChunk.id
            );
          } catch (vectorError) {
            console.error(
              `VECTOR SAVE ERROR ${i}:`,
              vectorError
            );
          }
        }

        console.log(
          `✅ CHUNK ${i} CREATED:`,
          createdChunk.id
        );

      } catch (chunkError) {
        console.error(
          `❌ CHUNK ${i} ERROR:`,
          chunkError
        );
      }
    }

    //
    // BUILD RELATIONSHIPS
    //
    try {
      console.log(
        "🕸️ BUILDING RELATIONSHIPS"
      );

      await buildNoteRelationships(
        note
      );

      console.log(
        "✅ RELATIONSHIPS CREATED"
      );

    } catch (relationError) {
      console.error(
        "RELATIONSHIP ERROR:",
        relationError
      );
    }

    //
    // MARK READY
    //
    await prisma.note.update({
      where: {
        id: note.id,
      },

      data: {
        embeddingReady: true,
      },
    });

    console.log(
      "🎉 NOTE PIPELINE COMPLETE"
    );

    return NextResponse.json({
      success: true,
      note,
    });

  } catch (error) {
    console.error(
      "CREATE NOTE ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Failed to create note",
      },
      {
        status: 500,
      }
    );
  }
}