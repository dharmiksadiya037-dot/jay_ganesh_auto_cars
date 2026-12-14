import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchSalesReport } from "../../features/reports/reportsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import { formatDate, formatMoney, formatPrice } from "../../utils/format.js";

const toInput = (date) => date.toISOString().slice(0, 10);
const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

const KIND_LABELS = { car: "Cars", product: "Accessories", service: "Services", custom: "Custom items" };

export default function AdminReports() {
  const dispatch = useDispatch();
  const { data, loading, error } = useSelector((state) => state.reports);

  const [range, setRange] = useState({
    from: toInput(daysAgo(29)),
    to: toInput(new Date()),
  });

  const load = (nextRange = range) => {
    const params = {};
    if (nextRange.from) params.from = nextRange.from;
    if (nextRange.to) params.to = nextRange.to;
    dispatch(fetchSalesReport(params));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const daily = data?.daily || [];
  const maxDaily = useMemo(() => Math.max(1, ...daily.map((day) => day.revenue)), [daily]);
  const maxPayment = useMemo(
    () => Math.max(1, ...(data?.paymentMethods || []).map((row) => row.total)),
    [data]
  );
  const maxCategory = useMemo(
    () => Math.max(1, ...(data?.categories || []).map((row) => row.total)),
    [data]
  );

  const downloadCsv = () => {
    if (!data) return;
    const lines = ["Date,Invoices,Revenue"];
    for (const day of daily) {
      lines.push(`${day.date},${day.count},${day.revenue}`);
    }
    lines.push("");
    lines.push("Customer,Phone,Invoices,Revenue,Balance");
    for (const customer of data.topCustomers) {
      const phone = String(customer.phone || "").replace(/,/g, " ");
      lines.push(`${customer.name},${phone},${customer.count},${customer.total},${customer.balance}`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sales-report-${range.from}-to-${range.to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Analytics</span>
          <h1>Sales reports</h1>
          <p className="muted">Revenue, collections, tax and customer trends for the selected period.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/invoices" className="btn btn-outline">Invoices</Link>
          <button type="button" className="btn btn-primary" onClick={downloadCsv} disabled={!data}>
            Download CSV
          </button>
        </div>
      </div>

      <Message type="error">{error}</Message>

      <div className="panel report-filter">
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
        >
          <label className="inline-label">From</label>
          <input
            type="date"
            value={range.from}
            onChange={(e) => setRange((prev) => ({ ...prev, from: e.target.value }))}
            aria-label="Report start date"
          />
          <label className="inline-label">To</label>
          <input
            type="date"
            value={range.to}
            onChange={(e) => setRange((prev) => ({ ...prev, to: e.target.value }))}
            aria-label="Report end date"
          />
          <button type="submit" className="btn btn-outline btn-sm">Apply</button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const next = { from: toInput(daysAgo(29)), to: toInput(new Date()) };
              setRange(next);
              load(next);
            }}
          >
            Last 30 days
          </button>
        </form>
      </div>

      {loading ? (
        <Loader label="Building report…" />
      ) : !data ? (
        <div className="empty-state">
          <h3>No report data</h3>
          <p>Create an invoice to start seeing sales analytics.</p>
          <Link to="/admin/pos" className="btn btn-primary">Open POS</Link>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-icon stat-icon-red" aria-hidden="true">₹</span>
              <div className="stat-copy">
                <span>Revenue</span>
                <strong>{formatPrice(data.summary.revenue)}</strong>
                <small>{data.summary.invoiceCount} invoices · avg {formatMoney(data.summary.averageInvoice)}</small>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-icon-green" aria-hidden="true">✓</span>
              <div className="stat-copy">
                <span>Collected</span>
                <strong>{formatPrice(data.summary.collected)}</strong>
                <small>payments received in period</small>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-icon-gold" aria-hidden="true">!</span>
              <div className="stat-copy">
                <span>Outstanding</span>
                <strong>{formatPrice(data.summary.outstanding)}</strong>
                <small>balance on period invoices</small>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-icon-blue" aria-hidden="true">%</span>
              <div className="stat-copy">
                <span>GST &amp; discounts</span>
                <strong>{formatPrice(data.summary.tax)}</strong>
                <small>discounts {formatMoney(data.summary.discount)}</small>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Daily revenue</h2>
              <span className="panel-chip">{formatDate(data.range.from)} – {formatDate(data.range.to)}</span>
            </div>

            <div className="report-chart">
              {daily.map((day) => (
                <div className="report-bar-wrap" key={day.date} title={`${day.date}: ${formatMoney(day.revenue)}`}>
                  <div
                    className={`report-bar${day.revenue === 0 ? " is-empty" : ""}`}
                    style={{ height: `${Math.max(2, (day.revenue / maxDaily) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="report-labels">
              {daily.map((day, index) => (
                <span key={day.date}>
                  {index % Math.max(1, Math.ceil(daily.length / 8)) === 0
                    ? new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                    : ""}
                </span>
              ))}
            </div>
          </div>

          <div className="report-grid">
            <div className="panel">
              <div className="panel-head">
                <h2>Payments by method</h2>
              </div>
              {data.paymentMethods.length === 0 ? (
                <p className="muted">No payments in this period.</p>
              ) : (
                <ul className="report-breakdown">
                  {data.paymentMethods.map((row) => (
                    <li key={row.method}>
                      <div className="report-breakdown-head">
                        <strong>{row.method}</strong>
                        <span>{formatMoney(row.total)}</span>
                      </div>
                      <div className="report-track">
                        <span style={{ width: `${Math.max(2, (row.total / maxPayment) * 100)}%` }} />
                      </div>
                      <small>{row.count} payment{row.count === 1 ? "" : "s"}</small>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Revenue by item type</h2>
              </div>
              {data.categories.length === 0 ? (
                <p className="muted">No invoice items in this period.</p>
              ) : (
                <ul className="report-breakdown">
                  {data.categories.map((row) => (
                    <li key={row.kind}>
                      <div className="report-breakdown-head">
                        <strong>{KIND_LABELS[row.kind] || row.kind}</strong>
                        <span>{formatMoney(row.total)}</span>
                      </div>
                      <div className="report-track">
                        <span style={{ width: `${Math.max(2, (row.total / maxCategory) * 100)}%` }} />
                      </div>
                      <small>{row.quantity} item units · {row.count} lines</small>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Top customers</h2>
              <Link to="/admin/customers" className="btn btn-ghost btn-sm">View all customers</Link>
            </div>
            {data.topCustomers.length === 0 ? (
              <p className="muted">No customer sales in this period.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Customer</th>
                      <th>Invoices</th>
                      <th>Revenue</th>
                      <th>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topCustomers.map((customer, index) => (
                      <tr key={customer.key}>
                        <td>{index + 1}</td>
                        <td>
                          <strong>{customer.name}</strong>
                          <small>{customer.phone || "No phone"}</small>
                        </td>
                        <td>{customer.count}</td>
                        <td><strong>{formatMoney(customer.total)}</strong></td>
                        <td>
                          <span className={customer.balance > 0 ? "money-loss" : "money-profit"}>
                            {formatMoney(customer.balance)}
                          </span>
                        </td>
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
