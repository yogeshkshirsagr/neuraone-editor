import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

import prisma from "@/lib/prisma";
import { runAgent } from "@/lib/agent/executor";

function createTopicHints(message) {
  return (message || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 4)
    .slice(0, 12);
}

function streamEvent(
  controller,
  encoder,
  event
) {
  controller.enqueue(
    encoder.encode(
      `${JSON.stringify(event)}\n`
    )
  );
}

async function loadConversation({
  conversationId,
  workspaceId,
  userId,
}) {
  return prisma.conversation.findFirst({
    where: {
      id: conversationId,
      workspaceId,
      userId,
    },

    select: {
      id: true,
      title: true,
      memorySummary: true,
      workspaceId: true,

      workspace: {
        select: {
          name: true,
        },
      },
    },
  });
}

async function saveUserMessage({
  conversationId,
  message,
}) {
  return prisma.chatMessage.create({
    data: {
      conversationId,

      role: "user",

      content: message,

      sources: [],
    },

    select: {
      id: true,
    },
  });
}

async function saveAssistantResult({
  conversation,
  message,
  result,
}) {
  const savedAssistantMessage =
    await prisma.chatMessage.create({
      data: {
        conversationId:
          conversation.id,

        role: "assistant",

        content: result.message,

        sources: result.sources,
      },

      select: {
        id: true,
      },
    });

  await prisma.chatToolExecution.updateMany({
    where: {
      id: {
        in: result.executions.map(
          (execution) =>
            execution.id
        ),
      },
    },

    data: {
      messageId:
        savedAssistantMessage.id,
    },
  });

  const topics =
    createTopicHints(message);

  await prisma.conversation.update({
    where: {
      id: conversation.id,
    },

    data: {
      title:
        conversation.title ===
        "New Chat"
          ? message
              .replace(/\s+/g, " ")
              .slice(0, 48) ||
            "New Chat"
          : conversation.title,

      lastMessage: message,

      memorySummary:
        result.message.slice(0, 1200),

      discussedNotes:
        result.sources
          .map((item) => item.title)
          .filter(Boolean),

      activeTopics: topics,

      lastAIState:
        "Executed workspace agent",

      updatedAt: new Date(),
    },
  });

  const executions =
    await prisma.chatToolExecution.findMany(
      {
        where: {
          messageId:
            savedAssistantMessage.id,
        },

        orderBy: {
          createdAt: "asc",
        },
      }
    );

  return {
    messageId:
      savedAssistantMessage.id,

    executions: executions.map(
      (execution) => ({
        id: execution.id,

        toolName:
          execution.toolName,

        status: execution.status,

        label: execution.label,

        description:
          execution.description,

        summary:
          execution.output
            ?.summary || null,

        startedAt:
          execution.startedAt,

        completedAt:
          execution.completedAt,
      })
    ),
  };
}

export async function POST(req) {
  try {
    const { userId } =
      await auth();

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

    const body = await req.json();

    const {
      message,
      workspaceId,

      conversationId,

      stream = false,
    } = body;

    // ONLY message + workspace required now

    if (!message || !workspaceId) {
      return NextResponse.json(
        {
          error:
            "Missing required fields",
        },

        {
          status: 400,
        }
      );
    }

    // =====================================
    // CREATE CONVERSATION AUTOMATICALLY
    // =====================================

    let activeConversationId =
      conversationId;

    let conversation = null;

    // NEW CHAT
    if (!activeConversationId) {
      const createdConversation =
        await prisma.conversation.create(
          {
            data: {
              workspaceId,

              userId,

              title:
                message.slice(0, 48) ||
                "New Chat",

              lastMessage: message,
            },

            select: {
              id: true,
            },
          }
        );

      activeConversationId =
        createdConversation.id;
    }

    // LOAD CONVERSATION

    conversation =
      await loadConversation({
        conversationId:
          activeConversationId,

        workspaceId,

        userId,
      });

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

    // =====================================
    // NORMAL RESPONSE
    // =====================================

    if (!stream) {
      const userMessage =
        await saveUserMessage({
          conversationId:
            activeConversationId,

          message,
        });

      const result =
        await runAgent({
          message,

          workspaceId,

          userId,

          conversation,

          userMessageId:
            userMessage.id,
        });

      const saved =
        await saveAssistantResult({
          conversation,

          message,

          result,
        });

      return NextResponse.json({
        success: true,

        conversationId:
          activeConversationId,

        message: result.message,

        messageId:
          saved.messageId,

        sources: result.sources,

        executions:
          saved.executions,
      });
    }

    // =====================================
    // STREAMING RESPONSE
    // =====================================

    const encoder =
      new TextEncoder();

    const readable =
      new ReadableStream({
        async start(controller) {
          try {
            const userMessage =
              await saveUserMessage({
                conversationId:
                  activeConversationId,

                message,
              });

            streamEvent(
              controller,
              encoder,
              {
                type: "user_saved",

                messageId:
                  userMessage.id,

                conversationId:
                  activeConversationId,
              }
            );

            const result =
              await runAgent({
                message,

                workspaceId,

                userId,

                conversation,

                userMessageId:
                  userMessage.id,

                onEvent: async (
                  event
                ) =>
                  streamEvent(
                    controller,
                    encoder,
                    event
                  ),
              });

            const saved =
              await saveAssistantResult({
                conversation,

                message,

                result,
              });

            streamEvent(
              controller,
              encoder,
              {
                type: "final",

                success: true,

                conversationId:
                  activeConversationId,

                message:
                  result.message,

                messageId:
                  saved.messageId,

                sources:
                  result.sources,

                executions:
                  saved.executions,
              }
            );
          } catch (error) {
            console.error(
              "CHAT STREAM ERROR:",
              error
            );

            streamEvent(
              controller,
              encoder,
              {
                type: "error",

                error:
                  "Chat is unavailable right now.",
              }
            );
          } finally {
            controller.close();
          }
        },
      });

    return new Response(readable, {
      headers: {
        "Content-Type":
          "application/x-ndjson; charset=utf-8",

        "Cache-Control":
          "no-cache, no-transform",
      },
    });
  } catch (error) {
    console.error(
      "CHAT ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Chat is unavailable right now.",
      },

      {
        status: 500,
      }
    );
  }
}