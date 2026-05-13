import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

import { createEmbedding } from "@/lib/embeddings";

export async function POST(req) {
  try {
    const body = await req.json();

    const {
      query,
      workspaceId,
    } = body;

    //
    // VALIDATION
    //
    if (!query || !workspaceId) {
      return NextResponse.json(
        {
          error:
            "Missing query or workspaceId",
        },
        {
          status: 400,
        }
      );
    }

    //
    // CREATE QUERY EMBEDDING
    //
    const embedding =
      await createEmbedding(query);

    if (!embedding) {
      return NextResponse.json(
        {
          error:
            "Failed to create embedding",
        },
        {
          status: 500,
        }
      );
    }

    //
    // VECTOR SEARCH
    //
    const rawResults =
      await prisma.$queryRawUnsafe(
        `
        SELECT
          n.id,
          n.title,
          n.content,
          n.summary,
          n.type,
          n.tags,
          n."folderId",
          n."workspaceId",
          n."createdAt",

          f.name as "folderName",

          1 - (
            n.embedding <=> $1::vector
          ) AS similarity

        FROM "Note" n

        LEFT JOIN "Folder" f
        ON n."folderId" = f.id

        WHERE
          n."workspaceId" = $2
          AND n.embedding IS NOT NULL

        ORDER BY
          n.embedding <=> $1::vector

        LIMIT 12
        `,
        JSON.stringify(embedding),
        workspaceId
      );

    //
    // RELEVANCE FILTERING
    //
    const filtered =
      rawResults.filter(
        (note) =>
          Number(note.similarity) >
          0.72
      );

    //
    // FALLBACK
    //
    const finalResults =
      filtered.length > 0
        ? filtered.slice(0, 5)
        : rawResults.slice(0, 3);

    //
    // FORMAT RESULTS
    //
    const results =
      finalResults.map(
        (note) => {
          const preview =
            note.summary ||
            note.content
              ?.replace(/\n/g, " ")
              ?.slice(0, 220);

          return {
            id: note.id,

            noteId: note.id,

            title:
              note.title ||
              "Untitled",

            content:
              note.content,

            summary:
              note.summary,

            preview,

            similarity:
              Number(
                note.similarity
              ).toFixed(3),

            type:
              note.type ||
              "note",

            tags:
              note.tags || [],

            folderId:
              note.folderId,

            workspaceId:
              note.workspaceId,

            folderName:
              note.folderName ||
              "General",

            createdAt:
              note.createdAt,
          };
        }
      );

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error) {
    console.error(
      "SEMANTIC SEARCH ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Semantic search failed",
      },
      {
        status: 500,
      }
    );
  }
}