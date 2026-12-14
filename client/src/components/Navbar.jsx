import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../features/auth/authSlice.js";
import Logo from "./Logo.jsx";

const navLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/cars", label: "Inventory" },
  { to: "/sell-your-car", label: "Sell Your Car" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const { user, token } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  return (
    <header className="site-header">
      <div className="topbar">
        <div className="container topbar-inner">
          <span>📍 Opp. Hotel Krishna Park, Rajkot - 360003</span>
          <span className="topbar-divider">•</span>
          <span>Mon–Sat: 9:30 AM – 8:00 PM</span>
          <a className="topbar-call" href="tel:+917874433410">
            📞 +91 78744 33410
          </a>
        </div>
      </div>

      <div className="container nav-inner">
        <Link to="/" className="brand" aria-label="Jay Ganesh Auto Cars home">
          <Logo />
        </Link>

        <nav className={`main-nav ${open ? "is-open" : ""}`}>
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {link.label}
            </NavLink>
          ))}

          {user?.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
              Admin
            </NavLink>
          )}

          <div className="nav-auth">
            {token && user ? (
              <>
                <Link to="/dashboard" className="btn btn-ghost btn-sm">
                  {user.name?.split(" ")[0] || "Account"}
                </Link>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Login
                </Link>
                <Link to="/cars" className="btn btn-primary btn-sm">
                  Book a Test Drive
                </Link>
              </>
            )}
          </div>
        </nav>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
