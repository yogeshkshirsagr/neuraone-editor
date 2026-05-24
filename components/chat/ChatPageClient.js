"use client";

import { useState } from "react";

import ChatInput from "./ChatInput";

export default function ChatPageClient({
  workspaceId,
  conversationId,
  onUserMessage,
  onAssistantStart,
  onAssistantEvent,
  onAssistantFinal,
  onError,
}) {
  const [message, setMessage] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  async function handleSend() {
    const trimmedMessage =
      message.trim();

    if (!trimmedMessage || loading) return;

    const userTempId = `user-${Date.now()}`;
    const assistantTempId = `assistant-${Date.now()}`;

    try {
      setLoading(true);
      setMessage("");

      onUserMessage?.({
        id: userTempId,
        role: "user",
        content: trimmedMessage,
        sources: [],
        executions: [],
        optimistic: true,
      });

      onAssistantStart?.({
        id: assistantTempId,
        role: "assistant",
        content: "",
        sources: [],
        executions: [],
        streaming: true,
      });

      const res = await fetch(
        "/api/chat",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            message: trimmedMessage,

            workspaceId,

            conversationId,

            stream: true,
          }),
        }
      );

      if (!res.ok || !res.body) {
        const data = await res.json().catch(
          () => ({})
        );

        throw new Error(
          data.error ||
            "Chat is unavailable right now."
        );
      }

      const reader =
        res.body.getReader();
      const decoder =
        new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } =
          await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, {
          stream: true,
        });

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) {
            continue;
          }

          const event = JSON.parse(line);

          if (event.type === "error") {
            throw new Error(event.error);
          }

          if (
            event.type === "user_saved"
          ) {
            onAssistantEvent?.({
              type: "user_saved",
              userTempId,
              userMessageId:
                event.messageId,
              conversationId:
                event.conversationId,
              assistantTempId,
            });
          } else if (
            event.type === "plan" ||
            event.type === "tool"
          ) {
            onAssistantEvent?.({
              ...event,
              assistantTempId,
            });
          } else if (
            event.type === "final"
          ) {
            onAssistantFinal?.({
              ...event,
              assistantTempId,
            });
          }
        }
      }
    } catch (error) {
      console.error(error);
      onError?.(
        error.message ||
          "Chat is unavailable right now."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();

      handleSend();
    }
  }

  return (
    <ChatInput
      value={message}
      onChange={(e) =>
        setMessage(e.target.value)
      }
      onSend={handleSend}
      loading={loading}
      onKeyDown={handleKeyDown}
    />
  );
}
