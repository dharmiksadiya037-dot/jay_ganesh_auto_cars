import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";
import { ArrowLeftIcon, CheckIcon } from "./AuthIcons.jsx";

const POINTS = [
  {
    title: "150-point inspected",
    text: "Every car is verified for condition, service and accident history.",
  },
  {
    title: "Transparent pricing",
    text: "Real market pricing with finance and paperwork handled for you.",
  },
  {
    title: "Doorstep test drives",
    text: "Pick a car and a slot — we bring it to your home or office.",
  },
];

export default function AuthShell({ children }) {
  const year = new Date().getFullYear();

  return (
    <div className="auth-shell">
      <aside className="auth-visual">
        <div className="auth-visual-bg" aria-hidden="true" />
        <div className="auth-visual-overlay" aria-hidden="true" />

        <div className="auth-visual-content">
          <Link to="/" className="auth-brand" aria-label="Jay Ganesh Auto Cars home">
            <Logo />
          </Link>

          <div className="auth-visual-copy">
            <span className="auth-pill">
              <span className="auth-pill-dot" />
              Trusted since 2009 · Rajkot
            </span>
            <h1>
              Find the car you&rsquo;ll
              <br />
              <em>love to drive.</em>
            </h1>
            <p>
              Gujarat&rsquo;s trusted destination for new and pre-owned cars.
              Transparent pricing, verified inventory and paperwork handled
              end-to-end.
            </p>

            <ul className="auth-points">
              {POINTS.map((point) => (
                <li key={point.title}>
                  <span className="auth-point-check">
                    <CheckIcon />
                  </span>
                  <span>
                    <strong>{point.title}</strong>
                    <span>{point.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="auth-proof">
            <div className="auth-avatars" aria-hidden="true">
              <span>AR</span>
              <span>MK</span>
              <span>SP</span>
              <span>+</span>
            </div>
            <div>
              <span className="auth-stars" aria-hidden="true">★★★★★</span>
              <small>4.8/5 from 1,200+ happy drivers</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="auth-panel">
        <div className="auth-panel-top">
          <Link to="/" className="auth-mobile-brand" aria-label="Jay Ganesh Auto Cars home">
            <Logo />
          </Link>
          <Link to="/" className="auth-back">
            <ArrowLeftIcon />
            Back to website
          </Link>
        </div>

        <div className="auth-form-wrap">{children}</div>

        <div className="auth-panel-foot">
          <span>© {year} Jay Ganesh Auto Cars</span>
          <span>Rajkot, Gujarat</span>
        </div>
      </main>
    </div>
  );
}
