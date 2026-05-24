import Link from "next/link";

export default function Footer() {
  return (
    <footer className="landing-footer">
      <div className="landing-footer-left">
        © 2026 NeuraOne. All rights reserved.
      </div>

      <div className="landing-footer-right">
       <Link href="/privacy">
       Privacy Policy
       </Link>

       <Link href="/terms">
       Terms of Service
       </Link>
        <div className="landing-footer-socials">
          {/* X / Twitter */}
          <a
  href="https://x.com/NeuraOne"
  target="_blank"
  rel="noopener noreferrer"
  className="landing-footer-social"
  aria-label="X"
>
  <svg
    width="19"
    height="19"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M18.244 2H21.62L14.246 10.425L22.92 22H16.13L10.81 14.995L4.682 22H1.304L9.191 12.986L0.872 2H7.835L12.644 8.371L18.244 2ZM17.06 19.969H18.931L6.818 3.924H4.81L17.06 19.969Z"
      fill="#1A1A1A"
    />
  </svg>
</a>

          {/* Instagram */}
          <a
            href="https://www.instagram.com/neuraone.app"
            target="_blank"
            rel="noopener noreferrer"
            className="landing-footer-social"
            aria-label="Instagram"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="2"
                y="2"
                width="20"
                height="20"
                rx="6"
                stroke="#1A1A1A"
                strokeWidth="2"
              />

              <circle
                cx="12"
                cy="12"
                r="4"
                stroke="#1A1A1A"
                strokeWidth="2"
              />

              <circle
                cx="17.5"
                cy="6.5"
                r="1"
                fill="#1A1A1A"
              />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}