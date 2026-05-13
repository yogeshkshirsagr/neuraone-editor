export default function MemoryEngine() {
  const items = [
    {
      title: "Semantic Chunking",
      desc: "Every note becomes retrievable knowledge."
    },
    {
      title: "Workspace Awareness",
      desc: "AI understands relationships across projects."
    },
    {
      title: "Persistent Memory",
      desc: "Context survives across sessions."
    },
    {
      title: "AI Synthesis",
      desc: "Generate answers from your knowledge graph."
    }
  ];

  return (
    <section className="memory-section" id="memory">
      <div className="memory-left">
        <h2>
          Built for retrieval-first intelligence
        </h2>
      </div>

      <div className="memory-right">
        {items.map((item, index) => (
          <div className="memory-feature-card" key={index}>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}