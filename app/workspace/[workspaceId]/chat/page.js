import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import prisma from "@/lib/prisma";

export default async function ChatIndexPage({
  params,
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const { workspaceId } =
    await params;

  const latestConversation =
    await prisma.conversation.findFirst({
      where: {
        workspaceId,
        userId,
      },

      orderBy: {
        updatedAt: "desc",
      },

      select: {
        id: true,
      },
    });

  if (
    latestConversation?.id
  ) {
    redirect(
      `/workspace/${workspaceId}/chat/${latestConversation.id}`
    );
  }

  redirect(
    `/workspace/${workspaceId}/chat/new`
  );
}