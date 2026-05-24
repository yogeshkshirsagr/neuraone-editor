import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";
import { rebuildMemoryItemIndex } from "@/lib/memoryIndexing";
import { enrichLinkMemory } from "@/lib/linkMemory";
import {
  createInitialMemoryContent,
  getMemoryPreviewText,
  MEMORY_TYPES,
  parseMemoryContent,
  serializeMemoryContent,
} from "@/lib/memoryTypes";

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.map((tag) => String(tag).trim()).filter(Boolean);
  if (typeof tags === "string") return tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  return [];
}

function extractLinks(content) {
  if (!content) return [];
  const plainText = String(content).replace(/<[^>]*>/g, " ");
  const wikiMatches = plainText.match(/\[\[(.*?)\]\]/g) || [];
  const atMatches = plainText.match(/@([a-zA-Z0-9\-_]+)/g) || [];
  const wikiLinks = wikiMatches.map((match) => match.replace("[[", "").replace("]]", "").trim());
  const atLinks = atMatches.map((match) => match.replace("@", "").trim());
  return [...new Set([...wikiLinks, ...atLinks])];
}

function compactTitle(value) {
  return (value || "").toLowerCase().replace(/\s+/g, "").trim();
}

async function verifyWorkspaceAccess(userId, workspaceId) {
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

export async function GET(_req, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) return NextResponse.json({ error: "Missing memory item id" }, { status: 400 });

    const memoryItem = await prisma.memoryItem.findUnique({
      where: { id },
      include: {
        collection: true,
        space: true,
        outgoingRelations: { include: { toMemory: true } },
        incomingRelations: { include: { fromMemory: true } },
      },
    });

    if (!memoryItem) return NextResponse.json({ error: "Memory item not found" }, { status: 404 });

    const hasAccess = await verifyWorkspaceAccess(userId, memoryItem.workspaceId);
    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(memoryItem);
  } catch (error) {
    console.error("GET MEMORY ITEM ERROR:", error);
    return NextResponse.json({ error: "Failed to fetch memory item" }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) return NextResponse.json({ error: "Missing memory item id" }, { status: 400 });

    const existing = await prisma.memoryItem.findUnique({
      where: { id },
      select: {
        id: true,
        workspaceId: true,
        collectionId: true,
        spaceId: true,
        title: true,
        content: true,
        summary: true,
        type: true,
        tags: true,
        fileUrl: true,
        externalUrl: true,
        coverImage: true,
        isPinned: true,
        isArchived: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Memory item not found" }, { status: 404 });
    }

    const hasAccess = await verifyWorkspaceAccess(userId, existing.workspaceId);
    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const safeType = normalizeType(body.type || existing.type);
    let safeTitle = String(body.title || existing.title || "Untitled").trim() || "Untitled";
    let safeTags = normalizeTags(body.tags ?? existing.tags);
    let rawContent =
      typeof body.content === "string"
        ? body.content
        : body.content && typeof body.content === "object"
          ? serializeMemoryContent(safeType, body.content)
          : existing.content || createInitialMemoryContent(safeType);

    let resolvedSummary = body.summary || getMemoryPreviewText({ type: safeType, content: rawContent, summary: "" }).slice(0, 280);

    if (safeType === "link") {
      const existingLinkContent = parseMemoryContent(
        "link",
        existing.content
      );
      const incomingLinkContent = parseMemoryContent(
        "link",
        rawContent
      );
      const nextUrl =
        String(
          body.externalUrl ||
            incomingLinkContent.url ||
            existing.externalUrl ||
            existingLinkContent.url ||
            ""
        ).trim();
      const previousUrl = String(
        existing.externalUrl ||
          existingLinkContent.url ||
          ""
      ).trim();

      if (
        nextUrl &&
        (body.reprocessLink === true ||
          nextUrl !== previousUrl ||
          !incomingLinkContent.aiSummary ||
          !incomingLinkContent.extractedText)
      ) {
        const enriched = await enrichLinkMemory({
          url: nextUrl,
          title: safeTitle,
        });

        safeTitle = enriched.title;
        rawContent = serializeMemoryContent(
          "link",
          enriched.content
        );
        resolvedSummary = body.summary || enriched.summary;

        if (!safeTags.length) {
          safeTags = enriched.tags;
        }
      }
    }

    const updated = await prisma.memoryItem.update({
      where: { id },
      data: {
        title: safeTitle,
        content: rawContent,
        type: safeType,
        tags: safeTags,
        summary: resolvedSummary,
        isPinned: body.isPinned ?? existing.isPinned,
        isArchived: body.isArchived ?? existing.isArchived,
        fileUrl: body.fileUrl ?? existing.fileUrl,
        externalUrl: body.externalUrl ?? existing.externalUrl,
        coverImage: body.coverImage ?? existing.coverImage,
      },
    });

    await rebuildMemoryItemIndex(updated);

    await prisma.memoryRelation.deleteMany({ where: { fromMemoryId: id } });

    if (safeType === "note") {
      const links = extractLinks(rawContent);
      const workspaceItems = await prisma.memoryItem.findMany({
        where: { workspaceId: updated.workspaceId, NOT: { id } },
        select: { id: true, title: true },
      });

      const relationTargetIds = new Set();
      for (const linkTitle of links) {
        const compactLink = compactTitle(linkTitle);
        const linkedItem = workspaceItems.find((candidate) => candidate.title === linkTitle || compactTitle(candidate.title) === compactLink);
        if (linkedItem) relationTargetIds.add(linkedItem.id);
      }

      if (relationTargetIds.size) {
        await prisma.memoryRelation.createMany({
          data: Array.from(relationTargetIds).map((toMemoryId) => ({ fromMemoryId: id, toMemoryId })),
        });
      }
    }

    const finalItem = await prisma.memoryItem.findUnique({
      where: { id },
      include: {
        collection: true,
        space: true,
        outgoingRelations: { include: { toMemory: true } },
        incomingRelations: { include: { fromMemory: true } },
      },
    });

    return NextResponse.json(finalItem);
  } catch (error) {
    console.error("UPDATE MEMORY ITEM ERROR:", error);
    return NextResponse.json({ error: "Failed to update memory item" }, { status: 500 });
  }
}
