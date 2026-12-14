import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  addInvoicePayment,
  cancelInvoice,
  clearInvoiceMessage,
  createInvoice,
  deleteInvoice,
  deleteInvoicePayment,
  downloadInvoicePdf,
  fetchInvoices,
  updateInvoice,
} from "../../features/invoices/invoicesSlice.js";
import { fetchProducts } from "../../features/products/productsSlice.js";
import { fetchCars } from "../../features/cars/carsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import InvoiceForm from "../../components/invoices/InvoiceForm.jsx";
import InvoiceView from "../../components/invoices/InvoiceView.jsx";
import { formatDate, formatMoney, formatPrice } from "../../utils/format.js";
import { saveBlob } from "../../utils/saveBlob.js";

const EMPTY_FILTERS = { status: "", paymentStatus: "", from: "", to: "" };

const PAYMENT_LABELS = { unpaid: "Unpaid", partial: "Partial", paid: "Paid" };

export default function AdminInvoices() {
  const dispatch = useDispatch();
  const { items, total, summary, loading, saving, error, success } = useSelector((state) => state.invoices);
  const products = useSelector((state) => state.products.items);
  const cars = useSelector((state) => state.cars.items);

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const buildParams = (searchText = search, nextFilters = filters) => {
    const params = { limit: 50, sort: "newest" };
    if (searchText.trim()) params.search = searchText.trim();
    if (nextFilters.status) params.status = nextFilters.status;
    if (nextFilters.paymentStatus) params.paymentStatus = nextFilters.paymentStatus;
    if (nextFilters.from) params.from = nextFilters.from;
    if (nextFilters.to) params.to = nextFilters.to;
    return params;
  };

  const refresh = (searchText = search, nextFilters = filters) => {
    dispatch(fetchInvoices(buildParams(searchText, nextFilters)));
  };

  useEffect(() => {
    dispatch(fetchInvoices({ limit: 50, sort: "newest" }));
    dispatch(fetchProducts({ limit: 300, active: "true" }));
    dispatch(fetchCars({ status: "available", limit: 48, sort: "price-desc" }));
    dispatch(clearInvoiceMessage());
  }, [dispatch]);

  const handleSearch = (e) => {
    e.preventDefault();
    refresh();
  };

  const changeFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    refresh(search, next);
  };

  const resetFilters = () => {
    setSearch("");
    setFilters(EMPTY_FILTERS);
    dispatch(fetchInvoices({ limit: 50, sort: "newest" }));
  };

  const openCreate = () => {
    dispatch(clearInvoiceMessage());
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (invoice) => {
    dispatch(clearInvoiceMessage());
    setViewing(null);
    setEditing(invoice);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
  };

  const submitForm = (payload) => {
    const action = editing
      ? dispatch(updateInvoice({ id: editing._id, ...payload }))
      : dispatch(createInvoice(payload));

    action
      .unwrap()
      .then((invoice) => {
        closeForm();
        refresh();
        setViewing(invoice);
      })
      .catch(() => {});
  };

  const handleAddPayment = (payment) => {
    if (!viewing) return;
    dispatch(addInvoicePayment({ id: viewing._id, ...payment }))
      .unwrap()
      .then((invoice) => {
        setViewing(invoice);
        refresh();
      })
      .catch(() => {});
  };

  const handleRemovePayment = (paymentId) => {
    if (!viewing) return;
    if (!window.confirm("Remove this payment? The linked income entry will also be removed.")) return;
    dispatch(deleteInvoicePayment({ id: viewing._id, paymentId }))
      .unwrap()
      .then((invoice) => {
        setViewing(invoice);
        refresh();
      })
      .catch(() => {});
  };

  const handleCancelInvoice = () => {
    if (!viewing) return;
    if (!window.confirm(`Cancel invoice ${viewing.invoiceNumber}? Stock changes will be reverted.`)) return;
    dispatch(cancelInvoice(viewing._id))
      .unwrap()
      .then((invoice) => {
        setViewing(invoice);
        refresh();
      })
      .catch(() => {});
  };

  const handleDeleteInvoice = () => {
    if (!viewing) return;
    if (!window.confirm(`Delete invoice ${viewing.invoiceNumber}? This cannot be undone.`)) return;
    dispatch(deleteInvoice(viewing._id))
      .unwrap()
      .then(() => {
        setViewing(null);
        refresh();
      })
      .catch(() => {});
  };

  const handleDownloadPdf = () => {
    if (!viewing) return;
    setDownloadingPdf(true);
    dispatch(
      downloadInvoicePdf({ id: viewing._id, invoiceNumber: viewing.invoiceNumber })
    )
      .unwrap()
      .then(({ blob, filename }) => saveBlob(blob, filename))
      .catch(() => {})
      .finally(() => setDownloadingPdf(false));
  };

  const hasFilters = Boolean(
    search.trim() || filters.status || filters.paymentStatus || filters.from || filters.to
  );

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Billing</span>
          <h1>Invoices</h1>
          <p className="muted">{total} invoices · customer-wise billing, payments and outstanding balance.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/pos" className="btn btn-outline">Open POS</Link>
          <button type="button" className="btn btn-primary" onClick={openCreate}>+ New invoice</button>
        </div>
      </div>

      <Message type="success" onClose={() => dispatch(clearInvoiceMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearInvoiceMessage())}>{error}</Message>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon stat-icon-red" aria-hidden="true">🧾</span>
          <div className="stat-copy">
            <span>Invoices</span>
            <strong>{summary.count}</strong>
            <small>matching the current filter</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-blue" aria-hidden="true">₹</span>
          <div className="stat-copy">
            <span>Total billed</span>
            <strong>{formatPrice(summary.totalBilled)}</strong>
            <small>{formatMoney(summary.totalBilled)}</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-green" aria-hidden="true">✓</span>
          <div className="stat-copy">
            <span>Collected</span>
            <strong>{formatPrice(summary.collected)}</strong>
            <small>GST {formatMoney(summary.tax)}</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-gold" aria-hidden="true">!</span>
          <div className="stat-copy">
            <span>Outstanding</span>
            <strong>{formatPrice(summary.outstanding)}</strong>
            <small>balance to collect</small>
          </div>
        </div>
      </div>

      {showForm && (
        <InvoiceForm
          initial={editing}
          products={products}
          cars={cars}
          saving={saving}
          onSubmit={submitForm}
          onCancel={closeForm}
        />
      )}

      <div className="panel">
        <form className="toolbar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search invoice no., customer, phone or salesperson…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={filters.status}
            onChange={(e) => changeFilter("status", e.target.value)}
            aria-label="Filter invoice status"
          >
            <option value="">All statuses</option>
            <option value="issued">Issued</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={filters.paymentStatus}
            onChange={(e) => changeFilter("paymentStatus", e.target.value)}
            aria-label="Filter payment status"
          >
            <option value="">All payments</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
          <input
            type="date"
            value={filters.from}
            onChange={(e) => changeFilter("from", e.target.value)}
            aria-label="From date"
          />
          <input
            type="date"
            value={filters.to}
            onChange={(e) => changeFilter("to", e.target.value)}
            aria-label="To date"
          />
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>Clear</button>
          )}
        </form>

        {loading ? (
          <Loader label="Loading invoices…" />
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>No invoices yet</h3>
            <p>Create your first invoice or ring up a sale from the POS screen.</p>
            <div className="empty-actions">
              <button type="button" className="btn btn-primary" onClick={openCreate}>New invoice</button>
              <Link to="/admin/pos" className="btn btn-outline">Open POS</Link>
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((invoice) => (
                  <tr key={invoice._id} className={invoice.status === "cancelled" ? "row-muted" : ""}>
                    <td>
                      <strong>{invoice.invoiceNumber}</strong>
                      <small>{formatDate(invoice.date)}</small>
                    </td>
                    <td>
                      <strong>{invoice.customer.name}</strong>
                      <small>{invoice.customer.phone || invoice.customer.email || "No contact"}</small>
                    </td>
                    <td>
                      <strong>{invoice.items.length}</strong>
                      <small>{invoice.items.map((item) => item.name).slice(0, 2).join(", ")}</small>
                    </td>
                    <td><strong>{formatMoney(invoice.total)}</strong></td>
                    <td>{formatMoney(invoice.paidAmount)}</td>
                    <td>
                      <span className={invoice.balance > 0 ? "money-loss" : "money-profit"}>
                        {formatMoney(invoice.balance)}
                      </span>
                    </td>
                    <td>
                      <span className="invoice-status-stack">
                        <span className={`status status-${invoice.paymentStatus}`}>
                          {PAYMENT_LABELS[invoice.paymentStatus]}
                        </span>
                        {invoice.status === "cancelled" && <span className="status status-cancelled">Cancelled</span>}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setViewing(invoice)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEdit(invoice)}
                          disabled={invoice.status === "cancelled"}
                        >
                          Edit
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

      {viewing && (
        <InvoiceView
          invoice={viewing}
          saving={saving}
          downloading={downloadingPdf}
          onClose={() => setViewing(null)}
          onEdit={() => openEdit(viewing)}
          onAddPayment={handleAddPayment}
          onRemovePayment={handleRemovePayment}
          onCancel={handleCancelInvoice}
          onDelete={handleDeleteInvoice}
          onDownloadPdf={handleDownloadPdf}
        />
      )}
    </>
  );
}
