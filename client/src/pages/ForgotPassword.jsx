import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { forgotPassword, clearAuthMessage } from "../features/auth/authSlice.js";
import Message from "../components/Message.jsx";
import AuthShell from "../components/AuthShell.jsx";
import { ArrowRightIcon, MailIcon } from "../components/AuthIcons.jsx";

export default function ForgotPassword() {
  const dispatch = useDispatch();
  const { loading, error, success, devResetUrl } = useSelector((state) => state.auth);
  const [email, setEmail] = useState("");

  useEffect(() => {
    dispatch(clearAuthMessage());
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(forgotPassword({ email })).catch(() => {});
  };

  return (
    <AuthShell>
      <div className="auth-head">
        <span className="auth-kicker">Password help</span>
        <h2>Forgot password?</h2>
        <p className="auth-sub">
          Enter the email you registered with and we&rsquo;ll send you a link to set a new password.
        </p>
      </div>

      <Message type="error" onClose={() => dispatch(clearAuthMessage())}>{error}</Message>
      <Message type="success" onClose={() => dispatch(clearAuthMessage())}>{success}</Message>

      {devResetUrl && (
        <div className="auth-dev-link">
          <strong>Dev mode:</strong> email is not configured, so use this link directly —{" "}
          <a href={devResetUrl}>open reset link</a>
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label htmlFor="forgot-email">Email address</label>
          <div className="auth-control">
            <MailIcon />
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
          {loading ? "Sending…" : (
            <>
              Send reset link
              <ArrowRightIcon />
            </>
          )}
        </button>
      </form>

      <p className="auth-switch">
        Remembered it? <Link to="/login">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}
