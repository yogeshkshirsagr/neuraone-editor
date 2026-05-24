export default function HeroSection() {
  return (
    <section className="landing-hero">
      {/* LEFT SIDE */}

      <div className="landing-hero-left">
        <h1 className="landing-title">
          Memory for teams
          <br />
          that move fast.
        </h1>

        <p className="landing-description">
          NeuraOne connects conversations,
          meetings, documents and notes
          into a continuously retrievable
          workspace intelligence system.
        </p>

        <div className="landing-actions">
          <button className="landing-primary-button">
            Start Building
          </button>
        </div>
      </div>

      {/* RIGHT SIDE */}

      <div className="landing-hero-right">
        <div className="graph-window">
          {/* GRID */}

          <div className="graph-grid" />

          {/* GLOW */}

          <div className="graph-glow" />

          {/* RING */}

          <div className="graph-core-ring" />

          {/* CENTER NODE */}

          <div className="graph-node center-node" />

          {/* CONNECTIONS */}

          <svg
  className="graph-lines"
  viewBox="0 0 900 900"
>
  {/* AI Product Roadmap */}
  <line x1="450" y1="450" x2="300" y2="210" />

  {/* Semantic Retrieval */}
  <line x1="450" y1="450" x2="250" y2="340" />

  {/* Hiring Discussion */}
  <line x1="450" y1="450" x2="330" y2="650" />

  {/* Infrastructure Notes */}
  <line x1="450" y1="450" x2="720" y2="620" />

  {/* Monday Team Sync */}
  <line x1="450" y1="450" x2="700" y2="240" />
</svg>
          {/* MEMORY CARD 1 */}

          <div className="graph-memory-card card-1">
            <div className="memory-card-dot" />

            <div>
              <div className="memory-card-title">
                AI Product Roadmap
              </div>

              <div className="memory-card-subtitle">
                Strategic planning
              </div>
            </div>
          </div>

          {/* MEMORY CARD 2 */}

          <div className="graph-memory-card card-2">
            <div className="memory-card-dot" />

            <div>
              <div className="memory-card-title">
                Semantic Retrieval
              </div>

              <div className="memory-card-subtitle">
                Vector embeddings
              </div>
            </div>
          </div>

          {/* MEMORY CARD 3 */}

          <div className="graph-memory-card card-3">
            <div className="memory-card-dot" />

            <div>
              <div className="memory-card-title">
                Hiring Discussion
              </div>

              <div className="memory-card-subtitle">
                Engineering team
              </div>
            </div>
          </div>

          {/* MEMORY CARD 4 */}

          <div className="graph-memory-card card-4">
            <div className="memory-card-dot" />

            <div>
              <div className="memory-card-title">
                Infrastructure Notes
              </div>

              <div className="memory-card-subtitle">
                Kubernetes cluster
              </div>
            </div>
          </div>

          {/* MEMORY CARD 5 */}

          <div className="graph-memory-card card-5">
            <div className="memory-card-dot" />

            <div>
              <div className="memory-card-title">
                Monday Team Sync
              </div>

              <div className="memory-card-subtitle">
                Decisions + blockers
              </div>
            </div>
          </div>

          {/* FLOATING PULSES */}

          <div className="graph-pulse pulse-1" />
          <div className="graph-pulse pulse-2" />
          <div className="graph-pulse pulse-3" />
        </div>
      </div>
    </section>
  );
}