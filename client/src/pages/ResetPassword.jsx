import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { resetPassword, clearAuthMessage } from "../features/auth/authSlice.js";
import Message from "../components/Message.jsx";
import AuthShell from "../components/AuthShell.jsx";
import { ArrowRightIcon, EyeIcon, LockIcon } from "../components/AuthIcons.jsx";

export default function ResetPassword() {
  const { token } = useParams();
  const dispatch = useDispatch();
  const { loading, error, success } = useSelector((state) => state.auth);
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [localError, setLocalError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    dispatch(clearAuthMessage());
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError("");
    if (form.password !== form.confirm) {
      setLocalError("Passwords do not match");
      return;
    }
    if (form.password.length < 6) {
      setLocalError("Password must be at least 6 characters");
      return;
    }
    dispatch(resetPassword({ token, password: form.password })).catch(() => {});
  };

  return (
    <AuthShell>
      <div className="auth-head">
        <span className="auth-kicker">Password reset</span>
        <h2>Choose a new password</h2>
        <p className="auth-sub">Pick something you haven&rsquo;t used before, at least 6 characters.</p>
      </div>

      <Message type="error" onClose={() => dispatch(clearAuthMessage())}>
        {localError || error}
      </Message>
      <Message type="success" onClose={() => dispatch(clearAuthMessage())}>{success}</Message>

      {success ? (
        <p className="auth-switch">
          <Link to="/login" className="btn btn-primary auth-submit">Go to sign in</Link>
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field auth-password">
            <label htmlFor="reset-password">New password</label>
            <div className="auth-control">
              <LockIcon />
              <input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>
          </div>

          <div className="auth-field auth-password">
            <label htmlFor="reset-confirm">Confirm new password</label>
            <div className="auth-control">
              <LockIcon />
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                placeholder="Repeat the password"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? "Updating…" : (
              <>
                Update password
                <ArrowRightIcon />
              </>
            )}
          </button>
        </form>
      )}

      <p className="auth-switch">
        <Link to="/login">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}
