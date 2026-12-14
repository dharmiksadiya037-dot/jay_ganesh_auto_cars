import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchStats } from "../../features/stats/statsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Icon from "../../components/AdminIcon.jsx";
import { formatDate, formatPrice, FALLBACK_CAR_IMAGE } from "../../utils/format.js";

const STATUS_COLORS = {
  pending: "#f59e0b",
  confirmed: "#2563eb",
  completed: "#16a34a",
  cancelled: "#94a3b8",
};

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const { data, loading, error } = useSelector((state) => state.stats);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(fetchStats());
  }, [dispatch]);

  const cards = data
    ? [
        {
          label: "Total cars",
          value: data.totalCars,
          meta: `${data.availableCars} available · ${data.soldCars} sold`,
          icon: "car",
          tone: "red",
        },
        {
          label: "Bookings",
          value: data.totalBookings,
          meta: `${data.pendingBookings} pending`,
          icon: "calendar",
          tone: "blue",
        },
        {
          label: "Customers",
          value: data.totalUsers,
          meta: "registered buyers",
          icon: "users",
          tone: "green",
        },
        {
          label: "New enquiries",
          value: data.newContacts,
          meta: "waiting for reply",
          icon: "mail",
          tone: "gold",
        },
        {
          label: "Stock investment",
          value: formatPrice(data.inventory?.investment),
          meta: `${data.inventory?.available || 0} available · ${data.inventory?.reserved || 0} reserved`,
          icon: "box",
          tone: "blue",
          to: "/admin/inventory",
        },
        {
          label: "Expected profit",
          value: formatPrice(data.inventory?.expectedProfit),
          meta: `realised ${formatPrice(data.inventory?.realisedProfit)}`,
          icon: "trend",
          tone: "green",
          to: "/admin/inventory",
        },
        {
          label: "Income",
          value: formatPrice(data.finance?.income),
          meta: `${data.finance?.count || 0} ledger entries`,
          icon: "arrow-down-left",
          tone: "green",
          to: "/admin/accounting",
        },
        {
          label: "Net profit",
          value: formatPrice(data.finance?.net),
          meta: `expense ${formatPrice(data.finance?.expense)}`,
          icon: "wallet",
          tone: data.finance?.net >= 0 ? "green" : "red",
          to: "/admin/accounting",
        },
      ]
    : [];

  const trend = data?.bookingsByMonth || [];
  const maxTrend = Math.max(1, ...trend.map((item) => item.count));

  const breakdown = (data?.statusBreakdown || []).filter((item) => item.count > 0);
  const statusTotal = breakdown.reduce((sum, item) => sum + item.count, 0);
  let cursor = 0;
  const donut = statusTotal
    ? breakdown
        .map(({ status, count }) => {
          const start = (cursor / statusTotal) * 100;
          cursor += count;
          const end = (cursor / statusTotal) * 100;
          return `${STATUS_COLORS[status] || "#94a3b8"} ${start}% ${end}%`;
        })
        .join(", ")
    : "#eef0f3 0% 100%";

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Dashboard</span>
          <h1>Welcome back, {user?.name?.split(" ")[0] || "Admin"}</h1>
          <p className="muted">Here’s what’s happening at your showroom today.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/cars" className="btn btn-outline">Manage cars</Link>
          <Link to="/admin/cars/new" className="btn btn-primary">
            <Icon name="plus" size={16} />
            Add car
          </Link>
        </div>
      </div>

      {loading && <Loader label="Loading dashboard…" />}
      {error && <Message type="error">{error}</Message>}

      {data && (
        <>
          <div className="stat-grid">
            {cards.map((card) => {
              const Tag = card.to ? Link : "div";
              return (
                <Tag className={`stat-card${card.to ? " stat-card-link" : ""}`} key={card.label} to={card.to}>
                  <span className={`stat-icon stat-icon-${card.tone}`}>
                    <Icon name={card.icon} size={21} />
                  </span>
                  <div className="stat-copy">
                    <span>{card.label}</span>
                    <strong>{card.value}</strong>
                    <small>{card.meta}</small>
                  </div>
                </Tag>
              );
            })}
          </div>

          <div className="dashboard-grid">
            <div className="panel chart-panel">
              <div className="panel-head">
                <div>
                  <h2>Bookings trend</h2>
                  <p className="panel-sub">Requests received over the last 6 months</p>
                </div>
                <span className="panel-chip">
                  <Icon name="trend" size={14} />
                  6 months
                </span>
              </div>

              <div className="trend-chart" role="img" aria-label="Bar chart of bookings per month">
                <div className="trend-bars">
                  {trend.map((item) => (
                    <div className="trend-col" key={`${item.month}-${item.year}`}>
                      <span className="trend-value">{item.count}</span>
                      <div className="trend-track">
                        <div
                          className="trend-bar"
                          style={{
                            height: item.count ? `${Math.max(10, (item.count / maxTrend) * 100)}%` : "0",
                            opacity: item.count ? 1 : 0,
                          }}
                          title={`${item.count} bookings in ${item.month} ${item.year}`}
                        />
                      </div>
                      <span className="trend-label">{item.month}</span>
                    </div>
                  ))}
                </div>
                {trend.every((item) => item.count === 0) && (
                  <p className="chart-empty">No bookings in the last 6 months yet.</p>
                )}
              </div>
            </div>

            <div className="panel status-panel">
              <div className="panel-head">
                <div>
                  <h2>Booking status</h2>
                  <p className="panel-sub">All time</p>
                </div>
              </div>

              <div className="status-donut-wrap">
                <div className="status-donut" style={{ background: donut }}>
                  <div className="status-donut-hole">
                    <strong>{data.totalBookings}</strong>
                    <span>total</span>
                  </div>
                </div>

                <ul className="status-legend">
                  {breakdown.length === 0 && <li className="muted">No bookings yet.</li>}
                  {breakdown.map((item) => (
                    <li key={item.status}>
                      <span
                        className="legend-dot"
                        style={{ background: STATUS_COLORS[item.status] || "#94a3b8" }}
                      />
                      <span className="capitalize">{item.status}</span>
                      <strong>{item.count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h2>Recent bookings</h2>
                <p className="panel-sub">Latest customer requests</p>
              </div>
              <Link to="/admin/bookings" className="link-btn">View all →</Link>
            </div>

            {data.recentBookings.length === 0 ? (
              <div className="empty-state">
                <h3>No bookings yet</h3>
                <p>New test drive requests will appear here.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Car</th>
                      <th>Customer</th>
                      <th>Type</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentBookings.map((booking) => (
                      <tr key={booking._id}>
                        <td>
                          <div className="table-car">
                            <img src={booking.car?.images?.[0] || FALLBACK_CAR_IMAGE} alt="" />
                            <div>
                              <strong>{booking.car?.title || "Deleted car"}</strong>
                              {booking.car?.price && <small>{formatPrice(booking.car.price)}</small>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>{booking.user?.name || "—"}</strong>
                          <small>{booking.user?.email}</small>
                        </td>
                        <td className="capitalize">{booking.type}</td>
                        <td>{formatDate(booking.createdAt)}</td>
                        <td><StatusBadge status={booking.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
