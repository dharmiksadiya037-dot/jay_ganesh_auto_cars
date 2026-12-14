import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginUser, clearAuthMessage } from "../features/auth/authSlice.js";
import Message from "../components/Message.jsx";
import AuthShell from "../components/AuthShell.jsx";
import {
  ArrowRightIcon,
  EyeIcon,
  LockIcon,
  MailIcon,
  ShieldIcon,
  UserIcon,
} from "../components/AuthIcons.jsx";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user, loading, error } = useSelector((state) => state.auth);

  const from = location.state?.from || "/dashboard";
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = user?.role === "admin" ? "/admin" : from;
  if (token) return <Navigate to={redirectTo} replace />;

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUser(form))
      .unwrap()
      .then((data) => {
        const target = data.user?.role === "admin" ? "/admin" : from;
        navigate(target, { replace: true });
      })
      .catch(() => {});
  };

  const fillDemo = (role) => {
    dispatch(clearAuthMessage());
    if (role === "admin") setForm({ email: "admin@jayganesh.com", password: "Admin@123" });
    else setForm({ email: "customer@example.com", password: "Customer@123" });
  };

  return (
    <AuthShell>
      <div className="auth-head">
        <span className="auth-kicker">Account access</span>
        <h2>Welcome back</h2>
        <p className="auth-sub">
          Sign in to manage test drives, enquiries and your saved cars.
        </p>
      </div>

      <Message type="error" onClose={() => dispatch(clearAuthMessage())}>{error}</Message>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <div className="auth-control">
            <MailIcon />
            <input
              id="login-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="auth-field auth-password">
          <label htmlFor="login-password">Password</label>
          <div className="auth-control">
            <LockIcon />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Enter your password"
              autoComplete="current-password"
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

        <div className="auth-row">
          <span className="auth-secure">
            <LockIcon />
            Encrypted sign-in
          </span>
          <Link to="/forgot-password" className="auth-help">Forgot password?</Link>
        </div>

        <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
          {loading ? "Signing in…" : (
            <>
              Sign in
              <ArrowRightIcon />
            </>
          )}
        </button>
      </form>

      <div className="auth-divider"><span>Quick demo access</span></div>

      <div className="auth-demo-grid">
        <button type="button" className="auth-demo-card" onClick={() => fillDemo("admin")}>
          <span className="auth-demo-icon"><ShieldIcon /></span>
          <span>
            <strong>Admin demo</strong>
            <small>Showroom dashboard</small>
          </span>
        </button>
        <button type="button" className="auth-demo-card" onClick={() => fillDemo("customer")}>
          <span className="auth-demo-icon"><UserIcon /></span>
          <span>
            <strong>Customer demo</strong>
            <small>Bookings & enquiries</small>
          </span>
        </button>
      </div>

      <p className="auth-switch">
        New to Jay Ganesh? <Link to="/register">Create an account</Link>
      </p>
    </AuthShell>
  );
}
