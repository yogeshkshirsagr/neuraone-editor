"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ConversationSidebar({
  conversations = [],
  activeConversationId,
  workspaceId,
  collapsed = false,
  onSelect,
  onNewChat,
}) {
  const router = useRouter();

  const resolvedWorkspaceId =
    workspaceId ||
    conversations?.[0]?.workspaceId ||
    "";

  function navigateToConversation(
    conversation
  ) {
    if (onSelect) {
      onSelect(conversation);
      return;
    }

    if (!conversation?.workspaceId) {
      return;
    }

    router.push(
      `/workspace/${conversation.workspaceId}/chat/${conversation.id}`,
      { scroll: false }
    );
  }

  function navigateToNewChat() {
    if (onNewChat) {
      onNewChat();
      return;
    }

    if (!resolvedWorkspaceId) {
      return;
    }

    router.push(
      `/workspace/${resolvedWorkspaceId}/chat/new`,
      { scroll: false }
    );
  }

  return (
    <aside
      className="chat-conversation-sidebar"
      aria-hidden={collapsed}
      style={{
        width: collapsed ? 0 : 268,
        minWidth: collapsed ? 0 : 268,

        height: "100%",

        background: "#fbfcfe",

        borderRight: "1px solid #edf0f3",

        display: "flex",

        flexDirection: "column",

        flexShrink: 0,

        overflow: "hidden",

        transition:
          "width 180ms ease, min-width 180ms ease, opacity 160ms ease",

        opacity: collapsed ? 0 : 1,
      }}
    >
      {/* HEADER */}

      <div
        style={{
          height: 72,

          padding: "0 16px",

          borderBottom: "1px solid #edf0f3",

          display: "flex",

          alignItems: "center",

          justifyContent: "space-between",

          flexShrink: 0,
        }}
      >
        <div>
          <h2
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: "#111827",
              margin: 0,
            }}
          >
            Conversations
          </h2>

          <p
            style={{
              fontSize: 13,
              color: "#6b7280",
              marginTop: 2,
            }}
          >
            Workspace assistant
          </p>
        </div>

        <button
          onClick={navigateToNewChat}
          title="New Chat"
          style={{
            width: 34,
            height: 34,

            borderRadius: 9,

            border: "1px solid #e5e7eb",

            background: "#ffffff",

            display: "flex",

            alignItems: "center",

            justifyContent: "center",

            cursor: "pointer",
          }}
        >
          <Plus size={16} />
        </button>
      </div>

      {/* LIST */}

      <div
        style={{
          flex: 1,

          overflowY: "auto",

          padding: 10,
        }}
      >
        {!conversations.length ? (
          <div
            style={{
              color: "#94a3b8",
              fontSize: 13,
              padding: "12px 8px",
            }}
          >
            No conversations yet
          </div>
        ) : null}

        {conversations.map((conversation) => {
          const active =
            activeConversationId === conversation.id;

          return (
            <button
              key={conversation.id}
              onClick={() =>
                navigateToConversation(
                  conversation
                )
              }
              title={conversation.title || "New Chat"}
              style={{
                width: "100%",

                border:
                  active
                    ? "1px solid #e3e7eb"
                    : "1px solid transparent",

                background:
                  active
                    ? "#f3f4f6"
                    : "transparent",

                borderRadius: 11,

                padding: "10px 11px",

                marginBottom: 5,

                cursor: "pointer",

                textAlign: "left",

                transition: "0.15s ease",
              }}
            >
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 650,
                  color: "#111827",

                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {conversation.title || "New Chat"}
              </div>

              <div
                style={{
                  marginTop: 6,

                  fontSize: 12,

                  color: "#6b7280",

                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {conversation.lastMessage ||
                  "Start a conversation"}
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
