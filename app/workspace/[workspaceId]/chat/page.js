"use client";

import {
  use,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Sparkles,
  ArrowUp,
  Bot,
  User2,
} from "lucide-react";

import ConversationSidebar from "@/components/chat/ConversationSidebar";

import SourceCard from "@/components/chat/SourceCard";

export default function ChatPage({
  params,
}) {
  const resolvedParams =
  use(params);

  const workspaceId =
  resolvedParams.workspaceId;

  //
  // STATES
  //
  const [message, setMessage] =
    useState("");

  const [messages, setMessages] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [connecting, setConnecting] =
    useState(true);

  const [
    conversations,
    setConversations,
  ] = useState([]);

  const [
    conversationId,
    setConversationId,
  ] = useState(null);

  //
  // REFS
  //
  const initializedRef =
    useRef(false);

  const bottomRef = useRef(null);

  //
  // AUTOSCROLL
  //
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  //
  // LOAD CONVERSATIONS
  //
  async function loadConversations() {
    try {
      const res = await fetch(
        `/api/conversation/list?workspaceId=${workspaceId}`
      );

      const data = await res.json();

      if (Array.isArray(data)) {
        setConversations(data);
      }
    } catch (err) {
      console.error(err);
    }
  }

  //
  // LOAD MESSAGES
  //
  async function loadMessages(
    id
  ) {
    try {
      const res = await fetch(
        `/api/conversation/messages?conversationId=${id}`
      );

      const data = await res.json();

      if (Array.isArray(data)) {
  const normalized =
    data.map((msg) => ({
      ...msg,

      sources:
        Array.isArray(
          msg.sources
        )
          ? msg.sources
          : [],
    }));

  setMessages(normalized);
}
    } catch (error) {
      console.error(error);
    }
  }

  //
  // CREATE CHAT
  //
  async function createNewChat() {
    try {
      setConnecting(true);

      const res = await fetch(
        "/api/conversation/create",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            workspaceId,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error ||
            "Failed creating chat."
        );

        return;
      }

      setConversationId(data.id);

      setMessages([]);

      await loadConversations();
    } catch (error) {
      console.error(error);

      setError(
        "Unable to create chat."
      );
    } finally {
      setConnecting(false);
    }
  }

  //
// INITIAL LOAD
//
useEffect(() => {
  if (
    initializedRef.current ||
    !workspaceId
  ) {
    return;
  }

  initializedRef.current = true;

  async function init() {
    try {
      setConnecting(true);

      const res = await fetch(
        `/api/conversation/list?workspaceId=${workspaceId}`
      );

      const data = await res.json();

      if (!Array.isArray(data)) {
        setConnecting(false);
        return;
      }

      setConversations(data);

      //
      // LOAD MOST RECENT CHAT
      //
      if (data.length > 0) {
        const latest =
          data[0];

        setConversationId(
          latest.id
        );

        await loadMessages(
          latest.id
        );
      }
    } catch (error) {
      console.error(error);

      setError(
        "Failed loading chats."
      );
    } finally {
      setConnecting(false);
    }
  }

  init();
}, [workspaceId]);

  //
  // SEND MESSAGE
  //
  async function sendMessage() {
    if (
      !message.trim() ||
      loading ||
      !conversationId
    ) {
      return;
    }

    const currentMessage =
      message.trim();

    setLoading(true);

    setError("");

    //
    // OPTIMISTIC USER MESSAGE
    //
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: currentMessage,
      },
    ]);

    setMessage("");

    try {
      const res = await fetch(
        "/api/chat",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            message:
              currentMessage,

            workspaceId,

            conversationId,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error ||
            "Failed sending message."
        );

        return;
      }

      //
      // AI MESSAGE
      //
      const assistantMessage = {
  id:
    data.messageId ||
    crypto.randomUUID(),

  role: "assistant",

  content:
    data.message ||
    "No response.",

  sources:
    Array.isArray(
      data.sources
    )
      ? data.sources
      : [],
};

setMessages((prev) => [
  ...prev,
  assistantMessage,
]);

      await loadConversations();
    } catch (error) {
      console.error(error);

      setError(
        "Unable to send message."
      );
    } finally {
      setLoading(false);
    }
  }

  //
  // ENTER SEND
  //
  function handleKeyDown(e) {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();

      sendMessage();
    }
  }

  return (
    <main
      style={{
        height: "100vh",
        display: "flex",
        overflow: "hidden",
        background: "#f8fafc",
      }}
    >
      {/* SIDEBAR */}

      <ConversationSidebar
        conversations={
          conversations
        }
        activeConversationId={
          conversationId
        }
        onNewChat={
          createNewChat
        }
        onSelect={async (
          conversation
        ) => {
          setConversationId(
            conversation.id
          );

          await loadMessages(
            conversation.id
          );
        }}
      />

      {/* MAIN CHAT */}

      <section
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          height: "100vh",
          background:
            "linear-gradient(to bottom, #ffffff, #f8fafc)",
        }}
      >
        {/* HEADER */}

        <div
          style={{
            height: 72,
            borderBottom:
              "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            padding: "0 28px",
            background:
              "rgba(255,255,255,0.8)",
            backdropFilter:
              "blur(12px)",
            flexShrink: 0,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: "#0f172a",
              }}
            >
              NeuraOne AI
            </div>

            <div
              style={{
                fontSize: 13,
                color: "#64748b",
                marginTop: 2,
              }}
            >
              Workspace Intelligence
            </div>
          </div>
        </div>

        {/* MESSAGES */}

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding:
              "40px 24px 140px",
          }}
        >
          <div
            style={{
              maxWidth: 920,
              margin: "0 auto",
            }}
          >
            {messages.length ===
              0 &&
              !connecting && (
                <div
                  style={{
                    paddingTop: 120,
                    textAlign:
                      "center",
                  }}
                >
                  <div
                    style={{
                      width: 90,
                      height: 90,
                      borderRadius:
                        28,
                      background:
                        "#0f172a",
                      display: "flex",
                      alignItems:
                        "center",
                      justifyContent:
                        "center",
                      margin:
                        "0 auto 24px",
                    }}
                  >
                    <Sparkles
                      color="white"
                      size={42}
                    />
                  </div>

                  <h1
                    style={{
                      fontSize: 52,
                      fontWeight: 800,
                      marginBottom: 12,
                      letterSpacing:
                        "-2px",
                    }}
                  >
                    NeuraOne
                  </h1>

                  <p
                    style={{
                      color: "#64748b",
                      fontSize: 18,
                    }}
                  >
                    AI workspace memory
                    with semantic
                    retrieval
                  </p>
                </div>
              )}

            {messages.map((m, index) => {
  const isUser =
    m.role === "user";

  return (
    <div
      key={m.id || index}
      style={{
        marginBottom: 42,
      }}
    >
      {/* USER MESSAGE */}

      {isUser ? (
        <div
          style={{
            display: "flex",
            justifyContent:
              "flex-end",
          }}
        >
          <div
            style={{
              maxWidth: "72%",
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "#64748b",
                marginBottom: 10,
                textAlign: "right",
              }}
            >
              You
            </div>

            <div
              style={{
                background:
                  "#eef2ff",

                color: "#0f172a",

                borderRadius: 24,

                padding:
                  "18px 22px",

                fontSize: 15,

                lineHeight: 1.8,

                whiteSpace:
                  "pre-wrap",

                border:
                  "1px solid #dbeafe",
              }}
            >
              {m.content}
            </div>
          </div>
        </div>
      ) : (
        /* AI MESSAGE */
        <div
          style={{
            maxWidth: "90%",
          }}
        >
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#64748b",
              marginBottom: 12,
            }}
          >
            NeuraOne
          </div>

          {/* AI TEXT */}

          <div
            style={{
              fontSize: 15,

              lineHeight: 1.95,

              color: "#0f172a",

              whiteSpace:
                "pre-wrap",
            }}
          >
            {m.content}
          </div>

          {/* SOURCES */}

          {!isUser &&
            Array.isArray(
              m.sources
            ) &&
            m.sources.length >
              0 && (
              <div
                style={{
                  marginTop: 26,
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color:
                      "#64748b",
                    marginBottom: 14,
                  }}
                >
                  Sources
                </div>

                <div
                  style={{
                    display:
                      "grid",
                    gap: 14,
                  }}
                >
                  {m.sources.map(
                    (
                      source,
                      idx
                    ) => (
                      <div
                        key={
                      source.noteId ||
                      source.id ||
                      idx
                      }
                        style={{
                          border:
                            "1px solid #e2e8f0",

                          borderRadius:
                            22,

                          background:
                            "#ffffff",

                          padding:
                            "18px",

                          boxShadow:
                            "0 1px 2px rgba(0,0,0,0.03)",
                        }}
                      >
                        <SourceCard
                         source={source}
                         workspaceId={workspaceId}
                        />
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
})}

            {loading && (
              <div
                style={{
                  display: "flex",
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    background:
                      "#e2e8f0",
                    display: "flex",
                    alignItems:
                      "center",
                    justifyContent:
                      "center",
                  }}
                >
                  <Bot size={18} />
                </div>

                <div
                  style={{
                    background:
                      "#ffffff",
                    border:
                      "1px solid #e2e8f0",
                    borderRadius: 22,
                    padding:
                      "18px 20px",
                    color: "#64748b",
                  }}
                >
                  Thinking...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* INPUT */}

        <div
          style={{
            position: "sticky",
            bottom: 0,
            padding:
              "18px 24px 26px",
            background:
              "linear-gradient(to top, #f8fafc 80%, transparent)",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              maxWidth: 920,
              margin: "0 auto",
            }}
          >
            {error && (
              <div
                style={{
                  marginBottom: 14,
                  background:
                    "#fef2f2",
                  border:
                    "1px solid #fecaca",
                  color: "#991b1b",
                  padding:
                    "12px 14px",
                  borderRadius: 14,
                  fontSize: 14,
                }}
              >
                {error}
              </div>
            )}

            <div
              style={{
                background:
                  "rgba(255,255,255,0.9)",

                backdropFilter:
                  "blur(12px)",

                border:
                  "1px solid #dbe4ee",

                borderRadius: 28,

                padding: 14,

                display: "flex",

                alignItems:
                  "flex-end",

                gap: 12,

                boxShadow:
                  "0 8px 30px rgba(15,23,42,0.06)",
              }}
            >
              <textarea
                value={message}
                onChange={(e) =>
                  setMessage(
                    e.target.value
                  )
                }
                onKeyDown={
                  handleKeyDown
                }
                rows={1}
                placeholder="Ask anything about your workspace..."
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  resize: "none",
                  background:
                    "transparent",
                  fontSize: 16,
                  lineHeight: 1.7,
                  padding:
                    "10px 14px",
                  maxHeight: 220,
                  minHeight: 28,
                  fontFamily:
                    "inherit",
                }}
              />

              <button
                onClick={
                  sendMessage
                }
                disabled={
                  loading ||
                  connecting
                }
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 18,
                  border: "none",
                  background:
                    "#0f172a",
                  color: "white",
                  cursor:
                    "pointer",
                  display: "flex",
                  alignItems:
                    "center",
                  justifyContent:
                    "center",
                }}
              >
                <ArrowUp
                  size={18}
                />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}