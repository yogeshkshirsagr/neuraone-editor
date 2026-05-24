import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";
import { buildNoteRelationships } from "@/lib/buildRelations";
import { rebuildMemoryItemIndex } from "@/lib/memoryIndexing";
import { hybridRetrieveNotes } from "@/lib/retrieval";

import {
  createInitialMemoryContent,
  getMemoryPreviewText,
  MEMORY_TYPES,
  serializeMemoryContent,
} from "@/lib/memoryTypes";

import OpenAI from "openai";
import { enrichLinkMemory } from "@/lib/linkMemory";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.map((tag) => String(tag).trim()).filter(Boolean);
  if (typeof tags === "string") return tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  return [];
}

async function verifyWorkspaceAccess(userId, workspaceId) {
  if (!userId || !workspaceId) {
    return false;
  }

  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId,
    },
    select: { id: true },
  });

  return Boolean(membership);
}

function normalizeType(type) {
  return MEMORY_TYPES.includes(type) ? type : "note";
}

export async function GET(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const collectionId = searchParams.get("collectionId");
    const workspaceId = searchParams.get("workspaceId");

    if (!workspaceId) {
      return NextResponse.json([]);
    }

    const hasAccess = await verifyWorkspaceAccess(userId, workspaceId);
    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const where = {
      workspaceId,
      ...(collectionId ? { collectionId } : {}),
      isArchived: false,
    };

    const memoryItems = await prisma.memoryItem.findMany({
      where,
      orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
    });

    return NextResponse.json(memoryItems);
  } catch (error) {
    console.error("GET MEMORY ITEMS ERROR:", error);
    return NextResponse.json({ error: "Failed to fetch memory items" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      collectionId,
      workspaceId,
      title,
      content,
      type,
      tags,
      summary,
      isPinned,
      spaceId: requestedSpaceId,
      fileUrl,
      externalUrl,
      coverImage,
    } = body;

    if (!workspaceId) {
      return NextResponse.json({ error: "Missing workspaceId" }, { status: 400 });
    }

    const hasAccess = await verifyWorkspaceAccess(userId, workspaceId);
    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const safeType = normalizeType(type);
    const safeTags = normalizeTags(tags);
    const safeTitle = String(title || "Untitled").trim() || "Untitled";

    let resolvedCollectionId = collectionId || null;
    let resolvedSpaceId = requestedSpaceId || null;

    if (resolvedCollectionId) {
      const collection = await prisma.collection.findFirst({
        where: {
          id: resolvedCollectionId,
          workspaceId,
        },
        select: {
          id: true,
          spaceId: true,
        },
      });

      if (!collection) {
        return NextResponse.json({ error: "Collection not found" }, { status: 404 });
      }

      resolvedCollectionId = collection.id;
      resolvedSpaceId = resolvedSpaceId || collection.spaceId;
    }

    if (resolvedSpaceId) {
      const space = await prisma.space.findFirst({
        where: {
          id: resolvedSpaceId,
          workspaceId,
        },
        select: { id: true },
      });

      if (!space) {
        return NextResponse.json({ error: "Space not found" }, { status: 404 });
      }
    }

  let finalTitle = safeTitle;

let finalSummary =
  summary || "";

let rawContent = "";

/*
=====================================
LINK MEMORY PIPELINE
=====================================
*/

if (
  safeType === "link" &&
  externalUrl
) {
  const enriched = await enrichLinkMemory({
    url: externalUrl,
    title: safeTitle,
  });

  finalTitle = enriched.title;
  rawContent = serializeMemoryContent(
    "link",
    enriched.content
  );
  finalSummary = enriched.summary;

  if (!safeTags.length) {
    safeTags.push(...enriched.tags);
  }
}

/*
=====================================
TASK MEMORY PIPELINE
=====================================
*/

else if (safeType === "task") {

  const parsedContent =
    typeof content === "object"
      ? content
      : {};

  const taskBrief =
    parsedContent.description ||
    summary ||
    "";

/*
=========================
RETRIEVE RELATED MEMORIES
=========================
*/

const relatedMemories =
  await hybridRetrieveNotes({
    query: `
      ${safeTitle}
      ${taskBrief}
    `,
    workspaceId,
    limit: 5,
  });

const memoryContext =
  relatedMemories
    .map(
      (memory) => `
TITLE:
${memory.title}

TYPE:
${memory.type}

SUMMARY:
${memory.summary || ""}
`
    )
    .join("\n\n");


  /*
  =========================
  AI TASK GENERATION
  =========================
  */

  let generatedTask = {
    summary: "",
    priority: "medium",
    subtasks: [],
    labels: [],
    blockers: "",
    aiPlan: "",
  };

  try {

    const aiResponse =
      await openai.chat.completions.create({
        model: "gpt-4.1-mini",

        response_format: {
          type: "json_object",
        },

        messages: [
          {
            role: "system",

            content: `
You are an AI task planning system.

Generate structured execution plans.

Return JSON only.

Format:

{
  "summary": "...",
  "priority": "low | medium | high | urgent",
  "subtasks": ["..."],
  "labels": ["..."],
  "blockers": "...",
  "aiPlan": "..."
}
            `,
          },

          {
  role: "user",

  content: `
TASK TITLE:
${safeTitle}

TASK BRIEF:
${taskBrief}

RELEVANT WORKSPACE MEMORIES:
${memoryContext}

Use the workspace memories to generate:
- smarter subtasks
- useful labels
- execution strategy
- related knowledge connections
`,
},
        ],

        temperature: 0.4,
      });

    generatedTask =
      JSON.parse(
        aiResponse.choices?.[0]?.message?.content || "{}"
      );
  console.log("GENERATED TASK:", generatedTask);

  } catch (taskError) {

    console.error(
      "TASK GENERATION ERROR:",
      taskError
    );
  }

  /*
  =========================
  FINAL TASK CONTENT
  =========================
  */

  rawContent =
    serializeMemoryContent(
      "task",
      {

        description:
          taskBrief,

        status:
          "todo",

        priority:
          generatedTask.priority || "medium",

        dueDate:
          "",

        assignee:
          "",

        progress:
          0,

        labels:
          generatedTask.labels || [],

        aiSummary:
          generatedTask.summary || "",

        aiPlan:
          generatedTask.aiPlan || "",

        subtasks:
          generatedTask.subtasks || [],

        linkedMemories:
  relatedMemories.map(
    (memory) => ({
      id: memory.id,
      title: memory.title,
      type: memory.type,
      summary: memory.summary || "",
    })
  ),
        blockers:
          generatedTask.blockers || "",

        suggestedTools:
          [],

        executionNotes:
          "",

        completedAt:
          "",

        createdBy:
          userId,
      }
    );

  finalSummary =
    generatedTask.summary ||
    taskBrief ||
    "Task created";
}

/*
=====================================
OTHER MEMORY TYPES
=====================================
*/

else {

  rawContent =

    typeof content === "string"

      ? content

      : content &&
        typeof content === "object"

      ? serializeMemoryContent(
          safeType,
          content
        )

      : createInitialMemoryContent(
          safeType,
          {
            url:
              externalUrl || "",
          }
        );

  finalSummary =
    summary ||

    getMemoryPreviewText({
      type: safeType,
      content: rawContent,
      summary: "",
    }).slice(0, 280);
}

    const memoryItem = await prisma.memoryItem.create({
      data: {
        title: finalTitle,
        content: rawContent,
        type: safeType,
        tags: safeTags,
        summary: finalSummary,
        isPinned: Boolean(isPinned),
        embeddingReady: false,
        collectionId: resolvedCollectionId,
        spaceId: resolvedSpaceId,
        workspaceId,
        userId,
        fileUrl: fileUrl || null,
        externalUrl: externalUrl || null,
        coverImage: coverImage || null,
      },
    });

    await rebuildMemoryItemIndex(memoryItem);

    if (safeType === "note") {
      try {
        await buildNoteRelationships(memoryItem);
      } catch (relationError) {
        console.error("RELATIONSHIP ERROR:", relationError);
      }
    }

    return NextResponse.json(memoryItem);
  } catch (error) {
    console.error("CREATE MEMORY ITEM ERROR:", error);
    return NextResponse.json({ error: "Failed to create memory item" }, { status: 500 });
  }
}
