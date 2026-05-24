"use client";

import { useState, useRef, useEffect } from "react";

import {
  ArrowUp,
  Paperclip,
  ChevronDown,
} from "lucide-react";

const MODELS = [
  {
    id: "gpt-4o-mini",
    label: "gpt-4o-mini",
    provider: "OpenAI",
  },

  {
    id: "gpt-5.5",
    label: "gpt-5.5",
    provider: "OpenAI",
  },

  {
    id: "claude-4.5",
    label: "claude-4.5",
    provider: "Anthropic",
    comingSoon: true,
  },

  {
    id: "grok-3",
    label: "grok-3",
    provider: "xAI",
    comingSoon: true,
  },
];

export default function ChatInput({
  value,
  onChange,
  onSend,
  loading,
  onKeyDown,
}) {
  const [showModels, setShowModels] =
    useState(false);

  const [selectedModel, setSelectedModel] =
    useState(MODELS[0]);

  const dropdownRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(
      textarea.scrollHeight,
      156
    )}px`;
  }, [value]);

  useEffect(() => {
    function handleClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(
          event.target
        )
      ) {
        setShowModels(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClick
      );
    };
  }, []);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 980,
        margin: "0 auto",
      }}
    >
      <div
        className="chat-composer"
        style={{
          background: "#ffffff",

          border: "1px solid rgba(226,232,240,0.95)",

          borderRadius: 18,

          padding: 10,

          boxShadow:
            "0 14px 44px rgba(15,23,42,0.08)",

          display: "flex",

          flexDirection: "column",

          gap: 12,
        }}
      >
        {/* TEXTAREA */}

        <textarea
          ref={textareaRef}
          value={value || ""}
          onChange={(e) => onChange(e)}
          onKeyDown={onKeyDown}
          placeholder="Ask anything..."
          rows={1}
          style={{
            width: "100%",
            minHeight: 42,
            maxHeight: 156,
            border: "none",
            outline: "none",
            resize: "none",
            background: "transparent",
            fontSize: 15,
            lineHeight: 1.55,
            color: "#0f172a",
            padding: "2px 4px",
            overflowY: "auto",
          }}
        />

        {/* BOTTOM BAR */}

        <div
          style={{
            display: "flex",

            alignItems: "center",

            justifyContent:
              "space-between",
          }}
        >
          {/* LEFT */}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
              flexWrap: "wrap",
            }}
          >
            {/* ATTACH */}

            <button
              style={actionButtonStyle}
            >
              <Paperclip size={15} />

              <span>Attach</span>
            </button>

            {/* MODEL */}

            <div
              ref={dropdownRef}
              style={{
                position: "relative",
              }}
            >
              <button
                onClick={() =>
                  setShowModels(
                    !showModels
                  )
                }
                style={actionButtonStyle}
              >
                <span>
                  {
                    selectedModel.label
                  }
                </span>

                <ChevronDown
                  size={14}
                />
              </button>

              {showModels && (
                <div
                  style={{
                    position:
                      "absolute",

                    bottom: 52,

                    left: 0,

                    width: 270,

                    background:
                      "#ffffff",

                    border:
                      "1px solid #e5e7eb",

                    borderRadius: 18,

                    padding: 8,

                    boxShadow:
                      "0 20px 40px rgba(0,0,0,0.12)",

                    zIndex: 999,
                  }}
                >
                  {MODELS.map(
                    (model) => (
                      <button
                        key={model.id}
                        onClick={() => {
                          if (
                            model.comingSoon
                          )
                            return;

                          setSelectedModel(
                            model
                          );

                          setShowModels(
                            false
                          );
                        }}
                        style={{
                          width: "100%",

                          border:
                            "none",

                          background:
                            "transparent",

                          borderRadius: 12,

                          padding:
                            "12px 14px",

                          cursor:
                            model.comingSoon
                              ? "not-allowed"
                              : "pointer",

                          display:
                            "flex",

                          alignItems:
                            "center",

                          justifyContent:
                            "space-between",

                          opacity:
                            model.comingSoon
                              ? 0.5
                              : 1,
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: 14,
                              fontWeight: 600,
                              color:
                                "#111827",
                              textAlign:
                                "left",
                            }}
                          >
                            {
                              model.label
                            }
                          </div>

                          <div
                            style={{
                              fontSize: 12,
                              color:
                                "#6b7280",
                              marginTop: 2,
                              textAlign:
                                "left",
                            }}
                          >
                            {
                              model.provider
                            }
                          </div>
                        </div>

                        {model.comingSoon ? (
                          <span
                            style={{
                              fontSize: 11,
                              color:
                                "#6366f1",
                            }}
                          >
                            Soon
                          </span>
                        ) : null}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {/* SEND */}

          <button
            onClick={onSend}
            disabled={loading || !String(value || "").trim()}
            title="Send message"
            style={{
              width: 38,
              height: 38,

              borderRadius: 12,

              border: "none",

              background:
                loading ||
                !String(value || "").trim()
                  ? "#cbd5e1"
                  : "#0f172a",

              color: "#ffffff",

              display: "flex",

              alignItems: "center",

              justifyContent: "center",

              cursor: "pointer",

              transition: "0.2s",

              flexShrink: 0,
            }}
          >
            <ArrowUp size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

const actionButtonStyle = {
  height: 34,

  padding: "0 11px",

  borderRadius: 10,

  border: "1px solid #e5e7eb",

  background: "#ffffff",

  display: "flex",

  alignItems: "center",

  gap: 8,

  cursor: "pointer",

  fontSize: 13,

  color: "#111827",

  fontWeight: 500,
};
