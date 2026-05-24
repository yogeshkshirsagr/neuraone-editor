import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";

export async function GET(req) {
  try {
    //
    // AUTH
    //
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          error: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    //
    // QUERY PARAM
    //
    const { searchParams } =
      new URL(req.url);

    const conversationId =
      searchParams.get(
        "conversationId"
      );

    if (!conversationId) {
      return NextResponse.json(
        {
          error:
            "conversationId required",
        },
        {
          status: 400,
        }
      );
    }

    //
    // VERIFY CONVERSATION
    //
    const conversation =
      await prisma.conversation.findFirst(
        {
          where: {
            id: conversationId,
            userId,
          },
        }
      );

    if (!conversation) {
      return NextResponse.json(
        {
          error:
            "Conversation not found",
        },
        {
          status: 404,
        }
      );
    }

    //
    // LOAD MESSAGES
    //
    const messages = await prisma.chatMessage.findMany({
      where: {
        conversationId,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const executions = await prisma.chatToolExecution.findMany({
      where: {
        conversationId,
        messageId: {
          in: messages.map((message) => message.id).filter(Boolean),
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const executionsByMessageId = new Map();
    for (const execution of executions) {
      const list = executionsByMessageId.get(execution.messageId) || [];
      list.push({
        id: execution.id,
        toolName: execution.toolName,
        status: execution.status,
        label: execution.label,
        description: execution.description,
        summary: execution.output?.summary || null,
        startedAt: execution.startedAt,
        completedAt: execution.completedAt,
      });
      executionsByMessageId.set(execution.messageId, list);
    }

    return NextResponse.json(
      messages.map((message) => ({
        ...message,
        executions: executionsByMessageId.get(message.id) || [],
      }))
    );
  } catch (error) {
    console.error(
      "MESSAGES ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Failed loading messages",
      },
      {
        status: 500,
      }
    );
  }
}
