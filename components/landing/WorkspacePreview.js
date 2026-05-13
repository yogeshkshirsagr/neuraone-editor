export default function WorkspacePreview() {
  return (
    <section className="workspace-preview" id="workspace">
      <div className="workspace-sidebar">
        <div>Product Roadmap</div>
        <div>AI Memory</div>
        <div>Retrieval Engine</div>
        <div>Architecture Notes</div>
      </div>

      <div className="workspace-main">
        <h3>
          What decisions were made about vector retrieval?
        </h3>

        <p>
          Based on previous meetings and architecture
          discussions, NeuraOne now uses semantic
          chunk retrieval with workspace-aware context.
        </p>
      </div>

      <div className="workspace-ai">
        <span>AI Context Sources</span>

        <ul>
          <li>Meeting Notes</li>
          <li>Memory Chunks</li>
          <li>Architecture Docs</li>
          <li>Roadmap Discussions</li>
        </ul>
      </div>
    </section>
  );
}