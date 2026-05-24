import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";

async function getAuthorizedSpace(userId, spaceId) {
  const space = await prisma.space.findUnique({
    where: { id: spaceId },
    select: {
      id: true,
      workspaceId: true,
    },
  });

  if (!space) {
    return null;
  }

  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId: space.workspaceId,
    },
    select: { id: true },
  });

  if (!membership) {
    return false;
  }

  return space;
}

export async function PATCH(req, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const space = await getAuthorizedSpace(userId, id);

    if (space === false) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!space) {
      return Response.json({ error: "Space not found" }, { status: 404 });
    }

    const body = await req.json();
    const updated = await prisma.space.update({
      where: { id },
      data: {
        name: body.name ? String(body.name).trim() : undefined,
        icon: body.icon ?? undefined,
        color: body.color ?? undefined,
      },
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
    });

    return Response.json(updated);
  } catch (error) {
    console.error("UPDATE SPACE ERROR:", error);
    return Response.json({ error: "Failed to update space" }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const space = await getAuthorizedSpace(userId, id);

    if (space === false) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!space) {
      return Response.json({ error: "Space not found" }, { status: 404 });
    }

    const collectionCount = await prisma.collection.count({
      where: { spaceId: id },
    });

    if (collectionCount > 0) {
      return Response.json({ error: "Delete collections in this space before removing it." }, { status: 400 });
    }

    await prisma.space.delete({
      where: { id },
    });

    return Response.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE SPACE ERROR:", error);
    return Response.json({ error: "Failed to delete space" }, { status: 500 });
  }
}
