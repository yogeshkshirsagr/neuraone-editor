"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  FileText,
  FolderOpen,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Presentation,
} from "lucide-react";

import ConversationSidebar from "./ConversationSidebar";
import ChatPageClient from "./ChatPageClient";
import useChatSidebarState from "./useChatSidebarState";

const SUGGESTIONS = [
  {
    label: "Draft an email",
    icon: Mail,
  },
  {
    label: "Prep for a meeting",
    icon: Calendar,
  },
  {
    label: "Work on a document",
    icon: FileText,
  },
  {
    label: "Organize files",
    icon: FolderOpen,
  },
  {
    label: "Create a presentation",
    icon: Presentation,
  },
];

export default function NewChatClient({
  workspaceId,
  conversations,
}) {
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] =
    useChatSidebarState();
  const [previewMessages, setPreviewMessages] =
    useState([]);
  const [liveStatus, setLiveStatus] =
    useState("");
  const [error, setError] = useState("");

  function toggleSidebar() {
    setSidebarCollapsed((value) => {
      return !value;
    });
  }

  return (
    <main className="chat-page-shell">
      <section className="chat-frame">
        <ConversationSidebar
          workspaceId={workspaceId}
          conversations={conversations}
          activeConversationId={null}
          collapsed={sidebarCollapsed}
        />

        <section className="chat-main">
          <div className="chat-topbar">
            <button
              type="button"
              onClick={toggleSidebar}
              title={
                sidebarCollapsed
                  ? "Show conversations"
                  : "Hide conversations"
              }
              className="chat-icon-button"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>

            <div
              style={{
                fontSize: 13,
                fontWeight: 650,
                color: "#334155",
              }}
            >
              New chat
            </div>
          </div>

          <div className="chat-new-content">
            {previewMessages.length ? (
              <div className="chat-thread chat-new-preview">
                {previewMessages.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      justifyContent:
                        item.role === "user"
                          ? "flex-end"
                          : "flex-start",
                      marginBottom: 18,
                    }}
                  >
                    <div
                      className={
                        item.role === "user"
                          ? "chat-user-bubble"
                          : "chat-thinking"
                      }
                    >
                      {item.content ||
                        liveStatus ||
                        "Thinking..."}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <h1 className="chat-new-title">
                What are we working on?
              </h1>
            )}
          </div>

          <div className="chat-input-dock">
            <div className="chat-input-inner">
              {error ? (
                <div className="chat-error">
                  {error}
                </div>
              ) : null}

              <div className="chat-suggestions">
                {SUGGESTIONS.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.label}
                      type="button"
                      className="chat-suggestion-button"
                    >
                      <Icon size={15} />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <ChatPageClient
                workspaceId={workspaceId}
                conversationId={null}
                onUserMessage={(message) => {
                  setError("");
                  setPreviewMessages([
                    message,
                  ]);
                }}
                onAssistantStart={(message) =>
                  setPreviewMessages((current) => [
                    ...current,
                    message,
                  ])
                }
                onAssistantEvent={(event) => {
                  if (event.message) {
                    setLiveStatus(event.message);
                  }
                }}
                onAssistantFinal={(event) => {
                  setLiveStatus("");
                  if (event.conversationId) {
                    router.push(
                      `/workspace/${workspaceId}/chat/${event.conversationId}`,
                      { scroll: false }
                    );
                  }
                }}
                onError={(message) => {
                  setError(message);
                  setLiveStatus("");
                }}
              />
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
