import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="section not-found">
      <div className="container">
        <span className="not-found-code">404</span>
        <h1>This road leads nowhere</h1>
        <p className="muted">The page you are looking for does not exist or has been moved.</p>
        <div className="hero-actions">
          <Link to="/" className="btn btn-primary">Back to home</Link>
          <Link to="/cars" className="btn btn-outline">Browse cars</Link>
        </div>
      </div>
    </section>
  );
}
