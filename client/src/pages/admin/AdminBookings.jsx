import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchAllBookings,
  updateBookingStatus,
  deleteBooking,
  clearBookingMessage,
} from "../../features/bookings/bookingsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatDate, formatPrice, FALLBACK_CAR_IMAGE } from "../../utils/format.js";

const STATUSES = ["pending", "confirmed", "completed", "cancelled"];

export default function AdminBookings() {
  const dispatch = useDispatch();
  const { allBookings, loading, error, success } = useSelector((state) => state.bookings);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    dispatch(fetchAllBookings(filter));
    dispatch(clearBookingMessage());
  }, [dispatch, filter]);

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Requests</span>
          <h1>Bookings</h1>
          <p className="muted">{allBookings.length} booking requests</p>
        </div>
        <label className="inline-field">
          <span>Filter</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </label>
      </div>

      <Message type="success" onClose={() => dispatch(clearBookingMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearBookingMessage())}>{error}</Message>

      <div className="panel">
        {loading ? (
          <Loader label="Loading bookings…" />
        ) : allBookings.length === 0 ? (
          <div className="empty-state">
            <h3>No bookings found</h3>
            <p>New test drive requests will appear here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Car</th>
                  <th>Type</th>
                  <th>Preferred</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {allBookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <strong>{booking.fullName}</strong>
                      <small>{booking.phone}</small>
                      <small>{booking.email}</small>
                    </td>
                    <td>
                      <div className="table-car">
                        <img src={booking.car?.images?.[0] || FALLBACK_CAR_IMAGE} alt="" />
                        <div>
                          <strong>{booking.car?.title || "Deleted car"}</strong>
                          {booking.car?.price && <small>{formatPrice(booking.car.price)}</small>}
                        </div>
                      </div>
                    </td>
                    <td className="capitalize">{booking.type}</td>
                    <td>{formatDate(booking.preferredDate || booking.createdAt)}</td>
                    <td className="cell-message">{booking.message || "—"}</td>
                    <td><StatusBadge status={booking.status} /></td>
                    <td>
                      <div className="row-actions">
                        <select
                          value={booking.status}
                          onChange={(e) =>
                            dispatch(updateBookingStatus({ id: booking._id, status: e.target.value }))
                          }
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
                          ))}
                        </select>
                        <Link to={`/cars/${booking.car?._id}`} className="btn btn-ghost btn-sm">View</Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            if (window.confirm("Delete this booking?")) dispatch(deleteBooking(booking._id));
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
