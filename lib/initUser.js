import prisma from "./prisma";

export async function initUser(userId) {
  if (!userId) {
    throw new Error("Cannot initialize workspace without a Clerk user id.");
  }

  // Ensure user exists
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!dbUser) {
    await prisma.user.create({
      data: {
        id: userId,
      },
    });
  }

  // Find or create workspace
  let workspace = await prisma.workspace.findFirst({
    where: { ownerId: userId },
  });

  if (!workspace) {
    workspace = await prisma.workspace.create({
      data: {
        name: "My Workspace",
        type: "personal",
        ownerId: userId,
      },
    });

    await prisma.workspaceMember.create({
      data: {
        userId,
        workspaceId: workspace.id,
        role: "owner",
      },
    });
  }

  /*
    ==========================================
    DEFAULT SPACE
    ==========================================
  */

  let generalSpace = await prisma.space.findFirst({
    where: {
      workspaceId: workspace.id,
      name: "General",
    },
  });

  if (!generalSpace) {
    generalSpace = await prisma.space.create({
      data: {
        name: "General",
        icon: "sparkles",
        color: "#3b82f6",
        workspaceId: workspace.id,
      },
    });
  }

  /*
    ==========================================
    DEFAULT COLLECTION
    ==========================================
  */

  let starterCollection = await prisma.collection.findFirst({
    where: {
      spaceId: generalSpace.id,
      name: "Getting Started",
    },
  });

  if (!starterCollection) {
    starterCollection = await prisma.collection.create({
      data: {
        name: "Getting Started",
        workspaceId: workspace.id,
        spaceId: generalSpace.id,
        icon: "collection",
      },
    });
  }

  /*
    ==========================================
    DEFAULT MEMORY ITEM
    ==========================================
  */

  const existingMemoryItem = await prisma.memoryItem.findFirst({
    where: {
      collectionId: starterCollection.id,
      title: "About NeuraOne",
    },
  });

  if (!existingMemoryItem) {
    await prisma.memoryItem.create({
      data: {
        title: "About NeuraOne",
        type: "note",
        content: `
# Welcome to NeuraOne

NeuraOne is your AI-native workspace memory system.

You can store:
- Notes
- Documents
- Links
- Images
- Research
- Team knowledge

Everything becomes searchable and connected through AI.
        `,
        workspaceId: workspace.id,
        collectionId: starterCollection.id,
        userId,
      },
    });
  }

  return workspace.id;
}
