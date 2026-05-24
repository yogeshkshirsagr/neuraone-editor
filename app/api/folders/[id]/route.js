import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";

async function getAuthorizedCollection(userId, collectionId) {
  const collection = await prisma.collection.findUnique({
    where: { id: collectionId },
    select: {
      id: true,
      workspaceId: true,
      _count: {
        select: { memoryItems: true },
      },
    },
  });

  if (!collection) {
    return null;
  }

  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId: collection.workspaceId,
    },
    select: { id: true },
  });

  if (!membership) {
    return false;
  }

  return collection;
}

export async function PATCH(req, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const collection = await getAuthorizedCollection(userId, id);

    if (collection === false) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!collection) {
      return Response.json({ error: "Collection not found" }, { status: 404 });
    }

    const body = await req.json();
    const updated = await prisma.collection.update({
      where: { id },
      data: {
        name: body.name ? String(body.name).trim() : undefined,
        icon: body.icon ?? undefined,
      },
      include: {
        _count: {
          select: { memoryItems: true },
        },
      },
    });

    return Response.json(updated);
  } catch (error) {
    console.error("UPDATE COLLECTION ERROR:", error);
    return Response.json({ error: "Failed to update collection" }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const collection = await getAuthorizedCollection(userId, id);

    if (collection === false) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!collection) {
      return Response.json({ error: "Collection not found" }, { status: 404 });
    }

    if (collection._count.memoryItems > 0) {
      return Response.json({ error: "Archive or move memories before deleting this collection." }, { status: 400 });
    }

    await prisma.collection.delete({
      where: { id },
    });

    return Response.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE COLLECTION ERROR:", error);
    return Response.json({ error: "Failed to delete collection" }, { status: 500 });
  }
}
