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
    if (!workspaceId) {
      return Response.json({ error: "Missing workspaceId" }, { status: 400 });
    }

    const hasAccess = await verifyWorkspaceAccess(userId, workspaceId);
    if (!hasAccess) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const spaces = await prisma.space.findMany({
      where: { workspaceId },
      include: {
        collections: {
          include: {
            _count: {
              select: { memoryItems: true },
            },
          },
          orderBy: [{ name: "asc" }],
        },
        _count: {
          select: {
            memoryItems: true,
            collections: true,
          },
        },
      },
      orderBy: [{ createdAt: "asc" }],
    });

    return Response.json(spaces);
  } catch (error) {
    console.error("GET SPACES ERROR:", error);
    return Response.json({ error: "Failed to fetch spaces" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspaceId, name, icon, color } = await req.json();
    if (!workspaceId || !name) {
      return Response.json({ error: "Missing workspaceId or name" }, { status: 400 });
    }

    const hasAccess = await verifyWorkspaceAccess(userId, workspaceId);
    if (!hasAccess) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const space = await prisma.space.create({
      data: {
        workspaceId,
        name: String(name).trim(),
        icon: icon || "folder",
        color: color || "#94a3b8",
      },
      include: {
        collections: true,
        _count: {
          select: {
            memoryItems: true,
            collections: true,
          },
        },
      },
    });

    return Response.json(space);
  } catch (error) {
    console.error("CREATE SPACE ERROR:", error);
    return Response.json({ error: "Failed to create space" }, { status: 500 });
  }
}
