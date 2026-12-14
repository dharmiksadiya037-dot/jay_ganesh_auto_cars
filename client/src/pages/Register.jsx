import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { registerUser, clearAuthMessage } from "../features/auth/authSlice.js";
import Message from "../components/Message.jsx";
import AuthShell from "../components/AuthShell.jsx";
import {
  ArrowRightIcon,
  EyeIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
} from "../components/AuthIcons.jsx";

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, user, loading, error } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [localError, setLocalError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (token) return <Navigate to={user?.role === "admin" ? "/admin" : "/dashboard"} replace />;

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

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
    dispatch(registerUser({ name: form.name, email: form.email, phone: form.phone, password: form.password }))
      .unwrap()
      .then(() => navigate("/dashboard"))
      .catch(() => {});
  };

  return (
    <AuthShell>
      <div className="auth-head">
        <span className="auth-kicker">Create your account</span>
        <h2>Join Jay Ganesh</h2>
        <p className="auth-sub">
          Save your details, book test drives faster and track every enquiry.
        </p>
      </div>

      <Message
        type="error"
        onClose={() => {
          dispatch(clearAuthMessage());
          setLocalError("");
        }}
      >
        {localError || error}
      </Message>

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field">
          <label htmlFor="register-name">Full name</label>
          <div className="auth-control">
            <UserIcon />
            <input
              id="register-name"
              value={form.name}
              onChange={setField("name")}
              placeholder="Your full name"
              autoComplete="name"
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Email address</label>
          <div className="auth-control">
            <MailIcon />
            <input
              id="register-email"
              type="email"
              value={form.email}
              onChange={setField("email")}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-phone">Phone number <span className="auth-optional">(optional)</span></label>
          <div className="auth-control">
            <PhoneIcon />
            <input
              id="register-phone"
              value={form.phone}
              onChange={setField("phone")}
              placeholder="+91 98765 43210"
              autoComplete="tel"
              inputMode="tel"
            />
          </div>
        </div>

        <div className="auth-grid-2">
          <div className="auth-field auth-password">
            <label htmlFor="register-password">Password</label>
            <div className="auth-control">
              <LockIcon />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={setField("password")}
                placeholder="Min. 6 characters"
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
            <label htmlFor="register-confirm">Confirm password</label>
            <div className="auth-control">
              <LockIcon />
              <input
                id="register-confirm"
                type={showConfirm ? "text" : "password"}
                value={form.confirm}
                onChange={setField("confirm")}
                placeholder="Repeat password"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowConfirm((visible) => !visible)}
                aria-label={showConfirm ? "Hide password" : "Show password"}
                aria-pressed={showConfirm}
              >
                <EyeIcon open={showConfirm} />
              </button>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
          {loading ? "Creating account…" : (
            <>
              Create account
              <ArrowRightIcon />
            </>
          )}
        </button>
      </form>

      <p className="auth-note">We respect your privacy and never share your details.</p>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
