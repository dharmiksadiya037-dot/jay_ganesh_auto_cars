import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../features/auth/authSlice.js";
import Icon from "./AdminIcon.jsx";
import Logo from "./Logo.jsx";

const links = [
  { to: "/admin", label: "Overview", icon: "dashboard", end: true },
  { to: "/admin/pos", label: "POS", icon: "cart" },
  { to: "/admin/invoices", label: "Invoices", icon: "receipt" },
  { to: "/admin/customers", label: "Customers", icon: "users" },
  { to: "/admin/reports", label: "Reports", icon: "chart" },
  { to: "/admin/cars", label: "Cars", icon: "car" },
  { to: "/admin/inventory", label: "Inventory", icon: "box" },
  { to: "/admin/products", label: "Products", icon: "tag" },
  { to: "/admin/bookings", label: "Bookings", icon: "calendar" },
  { to: "/admin/accounting", label: "Accounting", icon: "wallet" },
  { to: "/admin/contacts", label: "Enquiries", icon: "mail" },
  { to: "/admin/users", label: "Users", icon: "users" },
];

const getPageTitle = (path) => {
  if (path === "/admin") return "Overview";
  if (path === "/admin/cars/new") return "Add car";
  if (/^\/admin\/cars\/[^/]+\/edit$/.test(path)) return "Edit car";
  if (path.startsWith("/admin/cars")) return "Cars";
  if (path.startsWith("/admin/inventory")) return "Inventory";
  if (path.startsWith("/admin/pos")) return "POS";
  if (path.startsWith("/admin/invoices")) return "Invoices";
  if (path.startsWith("/admin/products")) return "Products";
  if (path.startsWith("/admin/customers")) return "Customers";
  if (path.startsWith("/admin/reports")) return "Reports";
  if (path.startsWith("/admin/bookings")) return "Bookings";
  if (path.startsWith("/admin/accounting")) return "Accounting";
  if (path.startsWith("/admin/contacts")) return "Enquiries";
  if (path.startsWith("/admin/users")) return "Users";
  return "Admin";
};

const initialsOf = (name) =>
  (name || "Admin")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function AdminLayout() {
  const { user } = useSelector((state) => state.auth);
  const newContacts = useSelector((state) => state.stats.data?.newContacts || 0);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const pageTitle = getPageTitle(location.pathname);
  const initials = initialsOf(user?.name);
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  return (
    <div className={`admin-shell ${open ? "sidebar-open" : ""}`}>
      <aside className="admin-sidebar" id="admin-sidebar">
        <div className="admin-brand">
          <Link to="/admin" className="admin-brand-link">
            <Logo />
          </Link>
          <button
            type="button"
            className="admin-sidebar-close"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>

        <p className="admin-nav-label">Menu</p>
        <nav className="admin-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? "admin-link active" : "admin-link")}
            >
              <Icon name={link.icon} />
              <span>{link.label}</span>
              {link.to === "/admin/contacts" && newContacts > 0 && (
                <span className="admin-nav-badge">{newContacts}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-site-link">
            <Icon name="external" size={16} />
            <span>View website</span>
          </Link>

          <div className="admin-user">
            <span className="admin-avatar">{initials}</span>
            <div className="admin-user-info">
              <strong>{user?.name || "Admin"}</strong>
              <small>{user?.email}</small>
            </div>
            <button
              type="button"
              className="admin-logout"
              title="Logout"
              aria-label="Logout"
              onClick={handleLogout}
            >
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>

      <button
        type="button"
        className="admin-overlay"
        aria-label="Close menu"
        tabIndex={-1}
        onClick={() => setOpen(false)}
      />

      <div className="admin-frame">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-btn"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" />
          </button>

          <div className="admin-breadcrumb">
            <span>Admin</span>
            <span className="sep">/</span>
            <strong>{pageTitle}</strong>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-today">{today}</span>

            <Link to="/" className="admin-top-link">
              <Icon name="external" size={16} />
              <span>View site</span>
            </Link>

            <Link to="/admin/contacts" className="admin-icon-btn" aria-label="New enquiries">
              <Icon name="bell" size={18} />
              {newContacts > 0 && <span className="admin-badge">{newContacts}</span>}
            </Link>

            <Link to="/admin" className="admin-profile">
              <span className="admin-avatar">{initials}</span>
              <div>
                <strong>{user?.name || "Admin"}</strong>
                <small>Administrator</small>
              </div>
            </Link>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
