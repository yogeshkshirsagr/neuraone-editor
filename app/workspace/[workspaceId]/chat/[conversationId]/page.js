"use client";

import {
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";

import ConversationSidebar from "@/components/chat/ConversationSidebar";
import SourceCard from "@/components/chat/SourceCard";
import ExecutionTimeline from "@/components/chat/ExecutionTimeline";
import ChatPageClient from "@/components/chat/ChatPageClient";
import useChatSidebarState from "@/components/chat/useChatSidebarState";

function normalizeMessages(messages) {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages.map((message) => ({
    ...message,

    sources: Array.isArray(
      message.sources
    )
      ? message.sources
      : [],

    executions: Array.isArray(
      message.executions
    )
      ? message.executions
      : [],
  }));
}

function mergeExecution(
  existing,
  incoming
) {
  const current = Array.isArray(existing)
    ? existing
    : [];

  const index = current.findIndex(
    (item) => item.id === incoming.id
  );

  if (index === -1) {
    return [...current, incoming];
  }

  return current.map(
    (item, itemIndex) =>
      itemIndex === index
        ? {
            ...item,
            ...incoming,
          }
        : item
  );
}

export default function ConversationPage({
  params,
}) {
  const resolvedParams = use(params);

  const workspaceId =
    resolvedParams.workspaceId;

  const conversationId =
    resolvedParams.conversationId;

  const router = useRouter();

  const bottomRef = useRef(null);

  const [messages, setMessages] =
    useState([]);

  const [conversations, setConversations] =
    useState([]);

  const [connecting, setConnecting] =
    useState(true);

  const [liveStatus, setLiveStatus] =
    useState("");

  const [error, setError] =
    useState("");

  const [
    sidebarCollapsed,
    setSidebarCollapsed,
  ] = useChatSidebarState();

  const assistantStatus =
    useMemo(() => liveStatus, [liveStatus]);

  async function loadMessages() {
    try {
      setConnecting(true);
      setError("");
      setMessages([]);
      setLiveStatus("");

      const response = await fetch(
        `/api/conversation/messages?conversationId=${conversationId}`,
        {
          cache: "no-store",
        }
      );

      const data =
        await response.json();

      setMessages(
        normalizeMessages(data)
      );
    } catch (error) {
      console.error(error);

      setError(
        "Failed loading messages."
      );
    } finally {
      setConnecting(false);
    }
  }

  async function loadConversations() {
    try {
      const response = await fetch(
        `/api/conversation/list?workspaceId=${workspaceId}`,
        {
          cache: "no-store",
        }
      );

      const data =
        await response.json();

      setConversations(
        Array.isArray(data)
          ? data
          : []
      );
    } catch (error) {
      console.error(error);
    }
  }

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
  useEffect(() => {
    loadMessages();
    loadConversations();
  }, [conversationId]);
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  function toggleSidebar() {
    setSidebarCollapsed((value) => {
      return !value;
    });
  }

  function updateAssistantMessage(
    assistantTempId,
    updater
  ) {
    setMessages((current) =>
      current.map((item) =>
        item.id === assistantTempId
          ? updater(item)
          : item
      )
    );
  }

  function handleAssistantEvent(event) {
    if (event.type === "user_saved") {
      setMessages((current) =>
        current.map((item) =>
          item.id === event.userTempId
            ? {
                ...item,
                id: event.userMessageId,
                optimistic: false,
              }
            : item
        )
      );
      return;
    }

    if (event.message) {
      setLiveStatus(event.message);
    }

    if (event.type === "plan") {
      updateAssistantMessage(
        event.assistantTempId,
        (item) => ({
          ...item,
          executions:
            event.steps?.map((step, index) => ({
              id: `${event.assistantTempId}-plan-${index}`,
              ...step,
            })) || item.executions,
        })
      );
      return;
    }

    if (
      event.type === "tool" &&
      event.execution
    ) {
      updateAssistantMessage(
        event.assistantTempId,
        (item) => ({
          ...item,
          executions: mergeExecution(
            (item.executions || []).filter(
              (execution) =>
                !(
                  String(
                    execution.id || ""
                  ).startsWith(
                    `${event.assistantTempId}-plan-`
                  ) &&
                  execution.toolName ===
                    event.execution.toolName
                )
            ),
            event.execution
          ),
        })
      );
    }
  }

  function handleAssistantFinal(event) {
    setLiveStatus("");

    updateAssistantMessage(
      event.assistantTempId,
      (item) => ({
        ...item,
        id:
          event.messageId ||
          event.assistantTempId,
        content: event.message || "",
        sources: Array.isArray(event.sources)
          ? event.sources
          : [],
        executions: Array.isArray(
          event.executions
        )
          ? event.executions
          : item.executions,
        streaming: false,
      })
    );

    loadConversations();
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: 10,
        boxSizing: "border-box",
        overflow: "hidden",
        background: "#f6f7fb",
      }}
    >
      <section
        style={{
          display: "flex",

          height:
            "calc(100vh - 20px)",

          background: "#fff",

          border:
            "1px solid #e5e7eb",

          borderRadius: 12,

          overflow: "hidden",
        }}
      >
        {/* SIDEBAR */}

        <ConversationSidebar
          workspaceId={workspaceId}
          conversations={conversations}
          activeConversationId={
            conversationId
          }
          collapsed={sidebarCollapsed}
          onSelect={(conversation) => {
            router.push(
              `/workspace/${workspaceId}/chat/${conversation.id}`,
              { scroll: false }
            );
          }}
          onNewChat={() => {
            router.push(
              `/workspace/${workspaceId}/chat/new`,
              { scroll: false }
            );
          }}
        />

        {/* MAIN */}

        <section
          style={{
            flex: 1,

            display: "flex",

            flexDirection: "column",

            background: "#ffffff",

            overflow: "hidden",

            position: "relative",
          }}
        >
          <div
            className="chat-topbar"
            style={{
              height: 54,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "0 18px",
              borderBottom:
                "1px solid #f1f5f9",
              background:
                "rgba(255,255,255,0.86)",
              backdropFilter: "blur(14px)",
            }}
          >
            <button
  type="button"
  onClick={toggleSidebar}
  title={
    sidebarCollapsed
      ? "Show conversations"
      : "Hide conversations"
  }
  className="chat-icon-button"
  style={{ border: "none", background: "transparent", cursor: "pointer", padding: 6 }}
>
  <MessageCircle size={18} />
</button>

          </div>

          {/* CHAT */}

          <div
            className="chat-scroll"
            style={{
              flex: 1,

              overflowY: "auto",

              padding:
                "26px 24px 132px",
            }}
          >
            <div
              className="chat-thread"
              style={{
                maxWidth: 820,
                margin: "0 auto",
              }}
            >
              {connecting ? (
                <div
                  style={{
                    color: "#6b7280",
                    fontSize: 14,
                  }}
                >
                  Loading...
                </div>
              ) : null}

              {messages.map(
                (item, index) => {
                  const isUser =
                    item.role ===
                    "user";

                  return (
                    <div
                      key={
                        item.id ||
                        index
                      }
                      style={{
                        marginBottom: 22,
                      }}
                    >
                      {isUser ? (
                        <div
                          style={{
                            display:
                              "flex",

                            justifyContent:
                              "flex-end",
                          }}
                        >
                          <div
                            className="chat-user-bubble"
                            style={{
                              background:
                                "#f4f6f8",

                              color:
                                "#111827",

                              padding:
                                "8px 14px",

                              borderRadius: 18,

                              maxWidth:
                                "72%",

                              fontSize: 15,

                              lineHeight: 1.55,

                              whiteSpace:
                                "pre-wrap",
                            }}
                          >
                            {
                              item.content
                            }
                          </div>
                        </div>
                      ) : (
                        <div
                          className="chat-assistant-message"
                        >
                          <ExecutionTimeline
                            executions={
                              item.executions
                            }
                            liveMessage={
                              item.streaming
                                ? assistantStatus
                                : ""
                            }
                          />

                          {item.content ? (
                            <div
                              style={{
                                color:
                                  "#111827",

                                lineHeight: 1.75,

                                fontSize: 15,

                                marginTop: 10,

                                whiteSpace:
                                  "pre-wrap",
                              }}
                            >
                              {
                                item.content
                              }
                            </div>
                          ) : item.streaming ? (
                            <div
                              className="chat-thinking"
                            >
                              Thinking...
                            </div>
                          ) : null}

                          {item.sources
                            ?.length ? (
                            <div
                              style={{
                                display:
                                  "grid",

                                gap: 16,

                                marginTop: 14,
                              }}
                            >
                              {item.sources.map(
                                (
                                  source,
                                  sourceIndex
                                ) => (
                                  <SourceCard
                                    key={
                                      source.noteId ||
                                      sourceIndex
                                    }
                                    source={
                                      source
                                    }
                                    workspaceId={
                                      workspaceId
                                    }
                                  />
                                )
                              )}
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                  );
                }
              )}

              <div ref={bottomRef} />
            </div>
          </div>

          {/* INPUT */}

          <div
            style={{
              position: "sticky",

              bottom: 0,

              zIndex: 30,

              padding:
                "0 24px 20px",

              background:
                "linear-gradient(to top, #ffffff 75%, transparent)",

              pointerEvents: "none",
            }}
          >
            <div
              style={{
                maxWidth: 920,

                margin: "0 auto",

                pointerEvents:
                  "auto",
              }}
            >
              {error ? (
                <div
                  style={{
                    marginBottom: 12,

                    color: "#b91c1c",

                    fontSize: 14,
                  }}
                >
                  {error}
                </div>
              ) : null}

              <ChatPageClient
                workspaceId={
                  workspaceId
                }
                conversationId={
                  conversationId
                }
                onUserMessage={(message) =>
                  {
                    setError("");
                    setMessages((current) => [
                      ...current,
                      message,
                    ]);
                  }
                }
                onAssistantStart={(message) =>
                  setMessages((current) => [
                    ...current,
                    message,
                  ])
                }
                onAssistantEvent={
                  handleAssistantEvent
                }
                onAssistantFinal={
                  handleAssistantFinal
                }
                onError={(message) => {
                  setError(message);
                  setLiveStatus("");
                  setMessages((current) =>
                    current.map((item) =>
                      item.streaming
                        ? {
                            ...item,
                            streaming: false,
                            content:
                              "Chat is unavailable right now.",
                          }
                        : item
                    )
                  );
                }}
              />
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
