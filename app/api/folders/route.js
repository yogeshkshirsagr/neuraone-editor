import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";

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

export async function GET(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId");
    const spaceId = searchParams.get("spaceId");

    if (!workspaceId) {
      return Response.json({ error: "Missing workspaceId" }, { status: 400 });
    }

    const hasAccess = await verifyWorkspaceAccess(userId, workspaceId);
    if (!hasAccess) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const collections = await prisma.collection.findMany({
      where: {
        workspaceId,
        ...(spaceId ? { spaceId } : {}),
      },
      include: {
        _count: {
          select: { memoryItems: true },
        },
      },
      orderBy: [{ name: "asc" }],
    });

    return Response.json(collections);
  } catch (error) {
    console.error("GET COLLECTIONS ERROR:", error);
    return Response.json({ error: "Failed to fetch collections" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { userId } = await auth();
    if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { name, workspaceId, spaceId, icon } = await req.json();
    if (!name || !workspaceId || !spaceId) {
      return Response.json({ error: "Missing name, workspaceId, or spaceId" }, { status: 400 });
    }

    const hasAccess = await verifyWorkspaceAccess(userId, workspaceId);
    if (!hasAccess) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const collection = await prisma.collection.create({
      data: {
        name: String(name).trim(),
        workspaceId,
        spaceId,
        icon: icon || "collection",
      },
      include: {
        _count: {
          select: { memoryItems: true },
        },
      },
    });

    return Response.json(collection);
  } catch (err) {
    console.error("COLLECTION CREATE ERROR:", err);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
