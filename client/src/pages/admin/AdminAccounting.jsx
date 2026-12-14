import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  clearAccountingMessage,
  createTransaction,
  deleteTransaction,
  fetchTransactions,
  updateTransaction,
} from "../../features/accounting/accountingSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import Icon from "../../components/AdminIcon.jsx";
import { formatDate, formatMoney, formatPrice } from "../../utils/format.js";
import { CATEGORY_OPTIONS, PAYMENT_METHODS, TRANSACTION_TYPES, TYPE_LABELS } from "../../utils/accountingOptions.js";

const today = () => new Date().toISOString().slice(0, 10);

const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");

const emptyForm = () => ({
  type: "income",
  category: CATEGORY_OPTIONS.income[0],
  amount: "",
  date: today(),
  method: "Cash",
  reference: "",
  description: "",
});

const EMPTY_FILTERS = { type: "", from: "", to: "" };

export default function AdminAccounting() {
  const dispatch = useDispatch();
  const { items, total, summary, monthly, categoryTotals, loading, saving, error, success } =
    useSelector((state) => state.accounting);

  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const buildParams = (searchText = search, nextFilters = filters) => {
    const params = { limit: 100, sort: "newest" };
    if (searchText.trim()) params.search = searchText.trim();
    if (nextFilters.type) params.type = nextFilters.type;
    if (nextFilters.from) params.from = nextFilters.from;
    if (nextFilters.to) params.to = nextFilters.to;
    return params;
  };

  useEffect(() => {
    dispatch(fetchTransactions({ limit: 100, sort: "newest" }));
    dispatch(clearAccountingMessage());
  }, [dispatch]);

  const refresh = (searchText = search, nextFilters = filters) => {
    dispatch(fetchTransactions(buildParams(searchText, nextFilters)));
  };

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const changeType = (e) => {
    const type = e.target.value;
    setForm((prev) => ({ ...prev, type, category: CATEGORY_OPTIONS[type][0] }));
  };

  const toggleForm = () => {
    dispatch(clearAccountingMessage());
    if (showForm) {
      setEditingId(null);
      setForm(emptyForm());
      setShowForm(false);
      return;
    }
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (transaction) => {
    dispatch(clearAccountingMessage());
    setEditingId(transaction._id);
    setForm({
      type: transaction.type,
      category: transaction.category,
      amount: transaction.amount ?? "",
      date: toDateInput(transaction.date),
      method: transaction.method || "Cash",
      reference: transaction.reference || "",
      description: transaction.description || "",
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      amount: Number(form.amount),
      reference: form.reference.trim(),
      description: form.description.trim(),
    };

    const action = editingId
      ? updateTransaction({ id: editingId, ...payload })
      : createTransaction(payload);

    dispatch(action)
      .unwrap()
      .then(() => {
        closeForm();
        refresh();
      })
      .catch(() => {});
  };

  const handleSearch = (e) => {
    e.preventDefault();
    refresh();
  };

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    refresh(search, next);
  };

  const resetAll = () => {
    setSearch("");
    setFilters(EMPTY_FILTERS);
    dispatch(fetchTransactions({ limit: 100, sort: "newest" }));
  };

  const handleDelete = (transaction) => {
    if (window.confirm(`Delete this ${transaction.type} entry of ${formatMoney(transaction.amount)}?`)) {
      dispatch(deleteTransaction(transaction._id))
        .unwrap()
        .then(() => refresh())
        .catch(() => {});
    }
  };

  const maxTrend = Math.max(1, ...monthly.map((item) => Math.max(item.income, item.expense)));
  const maxCategory = categoryTotals[0]?.total || 1;
  const hasFilters = Boolean(search.trim() || filters.type || filters.from || filters.to);

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Finance</span>
          <h1>Accounting</h1>
          <p className="muted">{total} entries · track showroom income, expenses and profit.</p>
        </div>
        <div className="admin-head-actions">
          <button
            type="button"
            className={`btn btn-sm finance-add-btn${showForm ? " is-open" : ""}`}
            onClick={toggleForm}
            aria-expanded={showForm}
          >
            <span className="finance-add-icon" aria-hidden="true">{showForm ? "×" : "+"}</span>
            {showForm ? "Close form" : "Add entry"}
          </button>
        </div>
      </div>

      <Message type="success" onClose={() => dispatch(clearAccountingMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearAccountingMessage())}>{error}</Message>

      {showForm && (
        <div className="panel finance-form-panel">
          <h3>{editingId ? "Edit accounting entry" : "Add accounting entry"}</h3>
          <p className="muted">
            {editingId
              ? "Update this entry. Summary cards and the cash-flow chart refresh after saving."
              : "Record a sale, purchase payment, salary or any other showroom expense."}
          </p>

          <form onSubmit={handleSubmit} className="form">
            <div className="form-three">
              <div className="form-row">
                <label>Type *</label>
                <select value={form.type} onChange={changeType}>
                  {TRANSACTION_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Category *</label>
                <select value={form.category} onChange={setField("category")}>
                  {CATEGORY_OPTIONS[form.type].map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Amount (₹) *</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.amount}
                  onChange={setField("amount")}
                  required
                  placeholder="e.g. 650000"
                />
              </div>
            </div>

            <div className="form-three">
              <div className="form-row">
                <label>Date *</label>
                <input type="date" value={form.date} onChange={setField("date")} required />
              </div>
              <div className="form-row">
                <label>Payment method</label>
                <select value={form.method} onChange={setField("method")}>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Reference / invoice</label>
                <input value={form.reference} onChange={setField("reference")} placeholder="JG-1001 or INV-204" />
              </div>
            </div>

            <div className="form-row">
              <label>Description</label>
              <input
                value={form.description}
                onChange={setField("description")}
                placeholder="e.g. Sale of Hyundai Creta SX to Rahul Patel"
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : editingId ? "Save changes" : "Save entry"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={closeForm}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon stat-icon-green"><Icon name="arrow-down-left" size={21} /></span>
          <div className="stat-copy">
            <span>Total income</span>
            <strong>{formatPrice(summary.income)}</strong>
            <small>money received</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-red"><Icon name="arrow-up-right" size={21} /></span>
          <div className="stat-copy">
            <span>Total expense</span>
            <strong>{formatPrice(summary.expense)}</strong>
            <small>money spent</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-blue"><Icon name="wallet" size={21} /></span>
          <div className="stat-copy">
            <span>Net profit</span>
            <strong className={summary.net >= 0 ? "money-profit" : "money-loss"}>{formatPrice(summary.net)}</strong>
            <small>{summary.net >= 0 ? "profit" : "loss"} for current view</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-gold"><Icon name="receipt" size={21} /></span>
          <div className="stat-copy">
            <span>Entries</span>
            <strong>{summary.count}</strong>
            <small>in current view</small>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h2>Cash flow</h2>
              <p className="panel-sub">Income vs expenses over the last 6 months</p>
            </div>
            <div className="finance-legend">
              <span><i className="finance-dot income" />Income</span>
              <span><i className="finance-dot expense" />Expense</span>
            </div>
          </div>

          <div className="finance-chart" role="img" aria-label="Grouped bar chart of monthly income and expenses">
            <div className="finance-bars">
              {monthly.map((item) => (
                <div className="finance-col" key={`${item.month}-${item.year}`}>
                  <div className="finance-track">
                    <div
                      className="finance-bar finance-income"
                      style={{ height: item.income ? `${Math.max(6, (item.income / maxTrend) * 100)}%` : "0" }}
                      title={`${formatMoney(item.income)} income in ${item.month} ${item.year}`}
                    />
                    <div
                      className="finance-bar finance-expense"
                      style={{ height: item.expense ? `${Math.max(6, (item.expense / maxTrend) * 100)}%` : "0" }}
                      title={`${formatMoney(item.expense)} expense in ${item.month} ${item.year}`}
                    />
                  </div>
                  <span className="trend-label">{item.month}</span>
                </div>
              ))}
            </div>
            {monthly.every((item) => !item.income && !item.expense) && (
              <p className="chart-empty">No entries in the last 6 months yet.</p>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Top categories</h2>
              <p className="panel-sub">Based on current filters</p>
            </div>
          </div>

          {categoryTotals.length === 0 ? (
            <p className="muted finance-cat-empty">No entries to summarise.</p>
          ) : (
            <ul className="finance-cat-list">
              {categoryTotals.map((row) => (
                <li key={`${row.type}-${row.category}`}>
                  <div className="finance-cat-head">
                    <span className={`finance-cat-name ${row.type}`}>{row.category}</span>
                    <strong>{formatPrice(row.total)}</strong>
                  </div>
                  <div className="finance-cat-track">
                    <span
                      className={`finance-cat-bar ${row.type}`}
                      style={{ width: `${Math.max(4, (row.total / maxCategory) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>Transaction ledger</h2>
            <p className="panel-sub">Newest entries first</p>
          </div>
        </div>

        <form className="toolbar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search description, reference or method…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={filters.type} onChange={(e) => handleFilterChange("type", e.target.value)} aria-label="Filter by type">
            <option value="">All entries</option>
            {TRANSACTION_TYPES.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
          <input
            type="date"
            value={filters.from}
            onChange={(e) => handleFilterChange("from", e.target.value)}
            aria-label="From date"
            title="From date"
          />
          <input
            type="date"
            value={filters.to}
            onChange={(e) => handleFilterChange("to", e.target.value)}
            aria-label="To date"
            title="To date"
          />
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>Clear</button>
          )}
        </form>

        {loading ? (
          <Loader label="Loading transactions…" />
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>No transactions found</h3>
            <p>Add your first income or expense entry to start the ledger.</p>
            <button type="button" className="btn btn-primary" onClick={toggleForm}>Add entry</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Details</th>
                  <th>Method</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((transaction) => (
                  <tr key={transaction._id}>
                    <td>{formatDate(transaction.date)}</td>
                    <td>
                      <strong>{transaction.description || transaction.category}</strong>
                      <small>
                        {transaction.category}
                        {transaction.reference ? ` · ${transaction.reference}` : ""}
                      </small>
                    </td>
                    <td>{transaction.method}</td>
                    <td>
                      <span className={`badge ${transaction.type === "income" ? "badge-green" : "badge-gold"}`}>
                        {TYPE_LABELS[transaction.type]}
                      </span>
                    </td>
                    <td>
                      <span className={transaction.type === "income" ? "money-profit" : "money-loss"}>
                        {transaction.type === "income" ? "+" : "−"}{formatMoney(transaction.amount)}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openEdit(transaction)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(transaction)}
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
