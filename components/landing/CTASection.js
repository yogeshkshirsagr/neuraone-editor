import Link from "next/link";

export default function CTASection() {
  return (
    <section className="cta-section">
      <h2>
        Stop searching.
        <br />
        Start remembering.
      </h2>

      <p>
        Build an intelligence layer around your work.
      </p>

      <Link href="/sign-up" className="cta-button">
        Launch Workspace
      </Link>
    </section>
  );
}