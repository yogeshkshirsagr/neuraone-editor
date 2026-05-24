export default function ChatLoading() {
  return (
    <main className="chat-page-shell">
      <section className="chat-frame">
        <aside
          style={{
            width: 268,
            minWidth: 268,
            borderRight: "1px solid #edf0f3",
            background: "#fbfcfe",
          }}
        />

        <section className="chat-main">
          <div className="chat-topbar">
            <div className="chat-icon-button" />
            <div
              className="chat-loading-line"
              style={{ width: 80 }}
            />
          </div>

          <div className="chat-loading-shell">
            <div
              style={{
                width: "min(100%, 820px)",
                margin: "0 auto",
                display: "grid",
                gap: 16,
              }}
            >
              <div
                className="chat-loading-line"
                style={{ width: "34%" }}
              />
              <div
                className="chat-loading-line"
                style={{
                  width: "72%",
                  height: 14,
                }}
              />
              <div
                className="chat-loading-line"
                style={{ width: "58%" }}
              />
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
