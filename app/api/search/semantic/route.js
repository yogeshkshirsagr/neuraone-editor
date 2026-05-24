import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import { hybridRetrieveNotes } from "@/lib/retrieval";
import prisma from "@/lib/prisma";

export async function POST(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { query, workspaceId } = body;

    if (!query || !workspaceId) {
      return NextResponse.json({ error: "Missing query or workspaceId" }, { status: 400 });
    }

    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        ownerId: userId,
      },
      select: { id: true },
    });

    if (!workspace) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const results = await hybridRetrieveNotes({
      query,
      workspaceId,
      limit: 8,
      minScore: 0.16,
    });

    return NextResponse.json({
      success: true,
      results: results.map((row) => ({
        id: row.memoryItemId,
        noteId: row.memoryItemId,
        title: row.title || "Untitled",
        summary: row.summary,
        preview: row.source.preview,
        similarity: Number(row.semanticScore || 0).toFixed(3),
        score: Number(row.hybridScore || 0).toFixed(3),
        type: row.type || "note",
        folderId: row.collectionId,
        workspaceId: row.workspaceId,
        folderName: row.collectionName || row.spaceName || "General",
      })),
    });
  } catch (error) {
    console.error("SEMANTIC SEARCH ERROR:", error);

    return NextResponse.json({ error: "Semantic search failed" }, { status: 500 });
  }
}
