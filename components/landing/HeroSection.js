import NeuralPreview from "./NeuralPreview";

export default function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-left">
        <div className="hero-badge">
          Workspace-aware AI memory
        </div>

        <h1>
          Your knowledge should think with you.
        </h1>

        <p>
          NeuraOne transforms notes, conversations,
          memories and documents into a continuously
          retrievable intelligence layer.
        </p>

        <div className="hero-buttons">
          <button className="hero-primary">
            Start Building
          </button>

          <button className="hero-secondary">
            Watch Demo
          </button>
        </div>

        <div className="hero-stats">
          <div>
            <strong>Semantic</strong>
            <span>Retrieval Engine</span>
          </div>

          <div>
            <strong>Workspace</strong>
            <span>Context Awareness</span>
          </div>

          <div>
            <strong>Persistent</strong>
            <span>AI Memory</span>
          </div>
        </div>
      </div>

      <div className="hero-right">
        <NeuralPreview />
      </div>
    </section>
  );
}