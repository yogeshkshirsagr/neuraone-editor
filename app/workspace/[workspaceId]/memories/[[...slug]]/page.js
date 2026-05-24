import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import MemoriesClient from "../MemoriesClient";

export default async function MemoriesPage({ params }) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const { workspaceId, slug = [] } = await params;

  let activeCollection = slug[0] || null;
  const memoryItemId = slug[1] || null;

  const spaces = await prisma.space.findMany({
    where: { workspaceId },
    include: {
      collections: {
        include: {
          _count: {
            select: {
              memoryItems: true,
            },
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

  let activeMemoryItem = null;
  if (memoryItemId) {
    activeMemoryItem = await prisma.memoryItem.findFirst({
      where: {
        id: memoryItemId,
        workspaceId,
      },
    });

    if (activeMemoryItem?.collectionId) {
      activeCollection = activeMemoryItem.collectionId;
    }
  }

  const memoryItems = activeCollection
    ? await prisma.memoryItem.findMany({
        where: {
          workspaceId,
          collectionId: activeCollection,
        },
        orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
      })
    : [];

  return (
    <MemoriesClient
      spaces={spaces}
      memoryItems={memoryItems}
      activeCollection={activeCollection}
      activeMemoryItem={activeMemoryItem}
      workspaceId={workspaceId}
    />
  );
}
