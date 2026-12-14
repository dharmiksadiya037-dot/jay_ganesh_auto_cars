import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { updateProfile, clearAuthMessage } from "../features/auth/authSlice.js";
import { fetchMyBookings, deleteBooking, clearBookingMessage } from "../features/bookings/bookingsSlice.js";
import Loader from "../components/Loader.jsx";
import Message from "../components/Message.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatPrice, formatDate, FALLBACK_CAR_IMAGE } from "../utils/format.js";

export default function Dashboard() {
  const dispatch = useDispatch();
  const { user, updating, error: authError, success: authSuccess } = useSelector((state) => state.auth);
  const { myBookings, loading, error, success } = useSelector((state) => state.bookings);

  const [profile, setProfile] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    password: "",
  });

  useEffect(() => {
    dispatch(fetchMyBookings());
    dispatch(clearBookingMessage());
    dispatch(clearAuthMessage());
  }, [dispatch]);

  const updateProfileSubmit = (e) => {
    e.preventDefault();
    const payload = { name: profile.name, phone: profile.phone };
    if (profile.password) payload.password = profile.password;
    dispatch(updateProfile(payload));
    setProfile((p) => ({ ...p, password: "" }));
  };

  const cancelBooking = (id) => {
    if (window.confirm("Cancel this booking request?")) dispatch(deleteBooking(id));
  };

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">My Account</span>
            <h1>Hello, {user?.name?.split(" ")[0] || "there"} 👋</h1>
            <p className="muted">Manage your profile and test drive requests.</p>
          </div>
          <Link to="/cars" className="btn btn-primary">Browse cars</Link>
        </div>

        <div className="dashboard-layout">
          <div className="dashboard-main">
            <div className="panel">
              <div className="panel-head">
                <h2>My bookings</h2>
                <span className="muted">{myBookings.length} total</span>
              </div>

              <Message type="success" onClose={() => dispatch(clearBookingMessage())}>{success}</Message>
              <Message type="error" onClose={() => dispatch(clearBookingMessage())}>{error}</Message>

              {loading ? (
                <Loader label="Loading your bookings…" />
              ) : myBookings.length === 0 ? (
                <div className="empty-state">
                  <h3>No bookings yet</h3>
                  <p>Find a car you love and book a free test drive.</p>
                  <Link to="/cars" className="btn btn-primary">Explore inventory</Link>
                </div>
              ) : (
                <div className="booking-list">
                  {myBookings.map((booking) => (
                    <article key={booking._id} className="booking-item">
                      <img
                        src={booking.car?.images?.[0] || FALLBACK_CAR_IMAGE}
                        alt={booking.car?.title || "Car"}
                      />
                      <div className="booking-item-body">
                        <div className="booking-item-head">
                          <h3>{booking.car?.title || "Car unavailable"}</h3>
                          <StatusBadge status={booking.status} />
                        </div>
                        <p className="muted">
                          {booking.type === "test-drive" ? "Test drive" : "Enquiry"} ·{" "}
                          {formatDate(booking.preferredDate || booking.createdAt)}
                        </p>
                        {booking.car?.price && <strong>{formatPrice(booking.car.price)}</strong>}
                        {booking.message && <p className="booking-message">“{booking.message}”</p>}
                      </div>
                      <div className="booking-item-actions">
                        {booking.car?._id && (
                          <Link to={`/cars/${booking.car._id}`} className="btn btn-outline btn-sm">View car</Link>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => cancelBooking(booking._id)}
                        >
                          Cancel
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          <aside className="dashboard-side">
            <div className="panel">
              <h2>Profile</h2>
              <Message type="success" onClose={() => dispatch(clearAuthMessage())}>{authSuccess}</Message>
              <Message type="error" onClose={() => dispatch(clearAuthMessage())}>{authError}</Message>

              <form onSubmit={updateProfileSubmit} className="form">
                <div className="form-row">
                  <label>Name</label>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Email</label>
                  <input value={user?.email || ""} disabled />
                </div>
                <div className="form-row">
                  <label>Phone</label>
                  <input
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="form-row">
                  <label>New password (optional)</label>
                  <input
                    type="password"
                    value={profile.password}
                    onChange={(e) => setProfile({ ...profile, password: e.target.value })}
                    minLength={6}
                    placeholder="Leave blank to keep current"
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-block" disabled={updating}>
                  {updating ? "Saving…" : "Update profile"}
                </button>
              </form>
            </div>

            <div className="panel panel-note">
              <h3>Need help?</h3>
              <p className="muted">Our team is happy to help with finance, exchange or paperwork.</p>
              <a href="tel:+917874433410" className="btn btn-outline btn-block">📞 Call us</a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
