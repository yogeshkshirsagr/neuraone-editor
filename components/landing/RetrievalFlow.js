export default function RetrievalFlow() {
  const flow = [
    "Capture",
    "Chunk",
    "Embed",
    "Retrieve",
    "Synthesize"
  ];

  return (
    <section className="retrieval-section" id="retrieval">
      <h2>How NeuraOne thinks</h2>

      <div className="retrieval-flow">
        {flow.map((item, index) => (
          <div className="flow-item" key={index}>
            <div className="flow-circle">
              {index + 1}
            </div>

            <span>{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
}