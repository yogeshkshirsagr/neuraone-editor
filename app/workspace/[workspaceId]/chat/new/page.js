import { auth } from "@clerk/nextjs/server";

import { redirect } from "next/navigation";

import prisma from "@/lib/prisma";

import NewChatClient from "@/components/chat/NewChatClient";

export default async function NewChatPage({
  params,
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const { workspaceId } =
    await params;

  const workspace =
    await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        ownerId: userId,
      },
    });

  if (!workspace) {
    redirect("/");
  }

  const conversations =
    await prisma.conversation.findMany({
      where: {
        workspaceId,
        userId,
      },

      orderBy: {
        updatedAt: "desc",
      },
    });

  return (
    <NewChatClient
      workspaceId={workspaceId}
      conversations={conversations}
    />
  );
}
