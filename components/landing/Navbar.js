import Link from "next/link";

export default function Navbar() {
  return (
    <header className="navbar-wrapper">
      <nav className="navbar">
        <div className="navbar-logo">
          <div className="logo-dot"></div>
          <span>NeuraOne</span>
        </div>

        <div className="navbar-links">
          <a href="#memory">Memory</a>
          <a href="#retrieval">Retrieval</a>
          <a href="#workspace">Workspace</a>
          <a href="#architecture">Architecture</a>
        </div>

        <div className="navbar-actions">
          <Link href="/sign-in" className="signin-btn">
            Sign in
          </Link>

          <Link href="/sign-up" className="primary-btn">
            Get Started
          </Link>
        </div>
      </nav>
    </header>
  );
}