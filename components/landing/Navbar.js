import Link from "next/link";

export default function Navbar() {
  return (
    <header className="landing-navbar">
      <div className="landing-navbar-left">
        <div className="landing-logo-dot" />

          <span className="landing-logo-text">
    Neura<span className="landing-logo-accent">One</span>
  </span>
</div>

      <div className="landing-navbar-right">
        <Link
          href="/sign-in"
          className="landing-login"
        >
          Login
        </Link>

        <Link
          href="/sign-up"
          className="landing-cta"
        >
          Get started
        </Link>
      </div>
    </header>
  );
}