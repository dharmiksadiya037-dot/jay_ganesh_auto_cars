import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  clearCustomerCurrent,
  fetchCustomerDetail,
  fetchCustomers,
} from "../../features/customers/customersSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import { formatDate, formatMoney, formatPrice } from "../../utils/format.js";

const PAYMENT_LABELS = { unpaid: "Unpaid", partial: "Partial", paid: "Paid" };

const initialsOf = (name) =>
  String(name || "C")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function AdminCustomers() {
  const dispatch = useDispatch();
  const { items, total, summary, current, loading, detailLoading, error } = useSelector(
    (state) => state.customers
  );

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("value");

  const refresh = (term = search, nextSort = sort) => {
    const params = { sort: nextSort };
    if (term.trim()) params.search = term.trim();
    dispatch(fetchCustomers(params));
  };

  useEffect(() => {
    dispatch(fetchCustomers({ sort: "value" }));
    dispatch(clearCustomerCurrent());
  }, [dispatch]);

  const openCustomer = (customer) => dispatch(fetchCustomerDetail(customer.key));

  const changeSort = (value) => {
    setSort(value);
    refresh(search, value);
  };

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Relationships</span>
          <h1>Customers</h1>
          <p className="muted">{total} customers — invoice history, spend and outstanding balance in one place.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/pos" className="btn btn-outline">New sale</Link>
          <Link to="/admin/invoices" className="btn btn-primary">Invoices</Link>
        </div>
      </div>

      <Message type="error">{error}</Message>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon stat-icon-red" aria-hidden="true">👥</span>
          <div className="stat-copy">
            <span>Customers</span>
            <strong>{summary.totalCustomers}</strong>
            <small>{summary.activeCustomers} with purchases</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-blue" aria-hidden="true">₹</span>
          <div className="stat-copy">
            <span>Lifetime billed</span>
            <strong>{formatPrice(summary.totalBilled)}</strong>
            <small>avg invoice {formatMoney(summary.averageInvoice)}</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-green" aria-hidden="true">🔁</span>
          <div className="stat-copy">
            <span>Repeat customers</span>
            <strong>{summary.repeatCustomers}</strong>
            <small>more than one invoice</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-gold" aria-hidden="true">!</span>
          <div className="stat-copy">
            <span>Outstanding</span>
            <strong>{formatPrice(summary.outstanding)}</strong>
            <small>to collect</small>
          </div>
        </div>
      </div>

      {current && (
        <div className="panel customer-detail">
          <div className="stock-panel-head">
            <div className="customer-detail-head">
              <span className="customer-avatar">{initialsOf(current.customer.name)}</span>
              <div>
                <h3>{current.customer.name}</h3>
                <p className="muted">
                  {current.customer.phone || "No phone"} · {current.customer.email || "No email"}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => dispatch(clearCustomerCurrent())}
            >
              Close
            </button>
          </div>

          {detailLoading ? (
            <Loader label="Loading customer…" />
          ) : (
            <>
              <div className="customer-metrics">
                <div><span>Invoices</span><strong>{current.summary.invoiceCount}</strong></div>
                <div><span>Billed</span><strong>{formatMoney(current.summary.totalBilled)}</strong></div>
                <div><span>Paid</span><strong>{formatMoney(current.summary.totalPaid)}</strong></div>
                <div><span>Outstanding</span><strong>{formatMoney(current.summary.outstanding)}</strong></div>
                <div><span>Bookings</span><strong>{current.bookings.length}</strong></div>
                <div><span>Enquiries</span><strong>{current.enquiries.length}</strong></div>
              </div>

              <h4 className="customer-detail-title">Invoice history</h4>
              {current.invoices.length === 0 ? (
                <p className="muted">No invoices for this customer yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Date</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Paid</th>
                        <th>Balance</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.invoices.map((invoice) => (
                        <tr key={invoice._id}>
                          <td><strong>{invoice.invoiceNumber}</strong></td>
                          <td>{formatDate(invoice.date)}</td>
                          <td>{invoice.items.map((item) => item.name).slice(0, 2).join(", ")}</td>
                          <td>{formatMoney(invoice.total)}</td>
                          <td>{formatMoney(invoice.paidAmount)}</td>
                          <td>{formatMoney(invoice.balance)}</td>
                          <td>
                            <span className={`status status-${invoice.paymentStatus}`}>
                              {PAYMENT_LABELS[invoice.paymentStatus]}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(current.bookings.length > 0 || current.enquiries.length > 0) && (
                <div className="customer-activity">
                  {current.bookings.length > 0 && (
                    <div>
                      <h4>Recent bookings</h4>
                      <ul className="mini-list">
                        {current.bookings.slice(0, 5).map((booking) => (
                          <li key={booking._id}>
                            <strong>{booking.car?.title || "Vehicle"}</strong>
                            <span>{booking.type} · {booking.status}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {current.enquiries.length > 0 && (
                    <div>
                      <h4>Recent enquiries</h4>
                      <ul className="mini-list">
                        {current.enquiries.slice(0, 5).map((enquiry) => (
                          <li key={enquiry._id}>
                            <strong>{enquiry.subject || "Enquiry"}</strong>
                            <span>{enquiry.status} · {formatDate(enquiry.createdAt)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className="panel">
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            refresh();
          }}
        >
          <input
            type="search"
            placeholder="Search name, phone or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={sort} onChange={(e) => changeSort(e.target.value)} aria-label="Sort customers">
            <option value="value">Highest spend</option>
            <option value="recent">Most recent</option>
            <option value="balance">Highest balance</option>
            <option value="name">Name A–Z</option>
          </select>
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
          {(search || sort !== "value") && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearch("");
                setSort("value");
                dispatch(fetchCustomers({ sort: "value" }));
              }}
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <Loader label="Loading customers…" />
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>No customers yet</h3>
            <p>Customers appear here after their first invoice or registration.</p>
            <Link to="/admin/pos" className="btn btn-primary">Open POS</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Invoices</th>
                  <th>Billed</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Last purchase</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((customer) => (
                  <tr key={customer.key}>
                    <td>
                      <div className="customer-cell">
                        <span className="customer-avatar small">{initialsOf(customer.name)}</span>
                        <div>
                          <strong>{customer.name}</strong>
                          <small>{customer.phone || customer.email || "No contact"}</small>
                        </div>
                      </div>
                    </td>
                    <td>{customer.invoiceCount}</td>
                    <td><strong>{formatMoney(customer.totalBilled)}</strong></td>
                    <td>{formatMoney(customer.totalPaid)}</td>
                    <td>
                      <span className={customer.balance > 0 ? "money-loss" : "money-profit"}>
                        {formatMoney(customer.balance)}
                      </span>
                    </td>
                    <td>{customer.lastInvoiceAt ? formatDate(customer.lastInvoiceAt) : "—"}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openCustomer(customer)}
                        >
                          View
                        </button>
                        <Link to="/admin/invoices" className="btn btn-ghost btn-sm">Invoices</Link>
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
