import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  clearInventoryMessage,
  fetchInventory,
  updateInventory,
} from "../../features/inventory/inventorySlice.js";
import { fetchFilterMeta } from "../../features/cars/carsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatDate, formatMoney, formatPrice, FALLBACK_CAR_IMAGE } from "../../utils/format.js";

const EMPTY_FILTERS = { status: "", category: "", brand: "" };
const STATUSES = ["available", "reserved", "sold"];

const emptyStock = {
  stockNumber: "",
  vendor: "",
  purchasePrice: "",
  purchaseDate: "",
  status: "available",
  soldPrice: "",
  soldDate: "",
};

const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");

export default function AdminInventory() {
  const dispatch = useDispatch();
  const { items, total, summary, loading, saving, error, success } = useSelector((state) => state.inventory);
  const { filterMeta } = useSelector((state) => state.cars);

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState(null);
  const [stock, setStock] = useState(emptyStock);

  const buildParams = (searchText = search, nextFilters = filters) => {
    const params = { limit: 100, sort: "newest" };
    if (searchText.trim()) params.search = searchText.trim();
    if (nextFilters.status) params.status = nextFilters.status;
    if (nextFilters.category) params.category = nextFilters.category;
    if (nextFilters.brand) params.brand = nextFilters.brand;
    return params;
  };

  useEffect(() => {
    dispatch(fetchInventory({ limit: 100, sort: "newest" }));
    dispatch(fetchFilterMeta());
    dispatch(clearInventoryMessage());
  }, [dispatch]);

  const refresh = (searchText = search, nextFilters = filters) => {
    dispatch(fetchInventory(buildParams(searchText, nextFilters)));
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
    dispatch(fetchInventory({ limit: 100, sort: "newest" }));
  };

  const openStock = (car) => {
    dispatch(clearInventoryMessage());
    setSelected(car);
    setStock({
      stockNumber: car.stockNumber || "",
      vendor: car.vendor || "",
      purchasePrice: car.purchasePrice ?? "",
      purchaseDate: toDateInput(car.purchaseDate),
      status: car.status || "available",
      soldPrice: car.soldPrice ?? "",
      soldDate: toDateInput(car.soldDate),
    });
  };

  const closeStock = () => {
    setSelected(null);
    setStock(emptyStock);
  };

  const setStockField = (key) => (e) => setStock((prev) => ({ ...prev, [key]: e.target.value }));

  const saveStock = (e) => {
    e.preventDefault();
    if (!selected) return;

    const payload = {
      id: selected._id,
      stockNumber: stock.stockNumber.trim(),
      vendor: stock.vendor.trim(),
      purchasePrice: Number(stock.purchasePrice) || 0,
      purchaseDate: stock.purchaseDate || null,
      status: stock.status,
      soldPrice: Number(stock.soldPrice) || 0,
      soldDate: stock.soldDate || null,
    };

    dispatch(updateInventory(payload))
      .unwrap()
      .then(() => {
        closeStock();
        refresh();
      })
      .catch(() => {});
  };

  const changeStatus = (car, status) => {
    dispatch(updateInventory({ id: car._id, status }))
      .unwrap()
      .then(() => refresh())
      .catch(() => {});
  };

  const marginPercent = summary.investment
    ? Math.round((summary.expectedProfit / summary.investment) * 100)
    : 0;

  const hasFilters = Boolean(search.trim() || filters.status || filters.category || filters.brand);

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Stock control</span>
          <h1>Inventory</h1>
          <p className="muted">{total} vehicles in the system · track purchase cost, stock status and margins.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/cars/new" className="btn btn-primary">+ Add vehicle</Link>
        </div>
      </div>

      <Message type="success" onClose={() => dispatch(clearInventoryMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearInventoryMessage())}>{error}</Message>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon stat-icon-red" aria-hidden="true">🚗</span>
          <div className="stat-copy">
            <span>Total units</span>
            <strong>{summary.total}</strong>
            <small>{summary.available} available · {summary.reserved} reserved · {summary.sold} sold</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-blue" aria-hidden="true">₹</span>
          <div className="stat-copy">
            <span>Stock investment</span>
            <strong>{formatPrice(summary.investment)}</strong>
            <small>purchase cost of unsold stock</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-gold" aria-hidden="true">◆</span>
          <div className="stat-copy">
            <span>Retail value</span>
            <strong>{formatPrice(summary.expectedRevenue)}</strong>
            <small>asking price of unsold stock</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-green" aria-hidden="true">↗</span>
          <div className="stat-copy">
            <span>Expected profit</span>
            <strong>{formatPrice(summary.expectedProfit)}</strong>
            <small>{marginPercent}% estimated margin · realised {formatPrice(summary.realisedProfit)}</small>
          </div>
        </div>
      </div>

      {selected && (
        <div className="panel stock-panel">
          <div className="stock-panel-head">
            <div>
              <h3>Manage stock — {selected.title}</h3>
              <p className="muted">
                {selected.stockNumber || "No stock number"} · {selected.registrationNumber || "No registration"} · internal only
              </p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={closeStock}>Close</button>
          </div>

          <form onSubmit={saveStock} className="form">
            <div className="form-three">
              <div className="form-row">
                <label>Stock number</label>
                <input value={stock.stockNumber} onChange={setStockField("stockNumber")} placeholder="JG-1001" />
              </div>
              <div className="form-row">
                <label>Purchase price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={stock.purchasePrice}
                  onChange={setStockField("purchasePrice")}
                  placeholder="e.g. 550000"
                />
              </div>
              <div className="form-row">
                <label>Purchase date</label>
                <input type="date" value={stock.purchaseDate} onChange={setStockField("purchaseDate")} />
              </div>
            </div>

            <div className="form-three">
              <div className="form-row">
                <label>Vendor / seller</label>
                <input value={stock.vendor} onChange={setStockField("vendor")} placeholder="Direct purchase" />
              </div>
              <div className="form-row">
                <label>Stock status</label>
                <select value={stock.status} onChange={setStockField("status")}>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status[0].toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Sold date</label>
                <input type="date" value={stock.soldDate} onChange={setStockField("soldDate")} />
              </div>
            </div>

            <div className="form-three">
              <div className="form-row">
                <label>Sold price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={stock.soldPrice}
                  onChange={setStockField("soldPrice")}
                  placeholder={stock.status === "sold" ? "Defaults to asking price" : "Only for sold vehicles"}
                  disabled={stock.status !== "sold"}
                />
              </div>
              <div className="stock-summary">
                <span>Asking price</span>
                <strong>{formatMoney(selected.price)}</strong>
              </div>
              <div className="stock-summary">
                <span>{selected.status === "sold" ? "Realised margin" : "Expected margin"}</span>
                <strong>{formatMoney((Number(stock.soldPrice) || selected.price) - (Number(stock.purchasePrice) || 0))}</strong>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save stock details"}
              </button>
              <Link to={`/admin/cars/${selected._id}/edit`} className="btn btn-outline">Edit listing</Link>
              <button type="button" className="btn btn-ghost" onClick={closeStock}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="panel">
        <form className="toolbar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search vehicle, stock no. or registration…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={filters.status} onChange={(e) => handleFilterChange("status", e.target.value)} aria-label="Filter by stock status">
            <option value="">All stock</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>
            ))}
          </select>
          <select value={filters.category} onChange={(e) => handleFilterChange("category", e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {(filterMeta.categories || []).map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select value={filters.brand} onChange={(e) => handleFilterChange("brand", e.target.value)} aria-label="Filter by company">
            <option value="">All companies</option>
            {(filterMeta.brands || []).map((brand) => (
              <option key={brand} value={brand}>{brand}</option>
            ))}
          </select>
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>Clear</button>
          )}
        </form>

        {loading ? (
          <Loader label="Loading inventory…" />
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>No vehicles found</h3>
            <p>Add a car or try a different filter.</p>
            <Link to="/admin/cars/new" className="btn btn-primary">Add vehicle</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Purchase</th>
                  <th>Retail</th>
                  <th>Margin</th>
                  <th>Stock</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((car) => {
                  const purchase = Number(car.purchasePrice) || 0;
                  const retail = Number(car.price) || 0;
                  const realised = Number(car.soldPrice) || retail;
                  const margin = car.status === "sold" ? realised - purchase : retail - purchase;

                  return (
                    <tr key={car._id}>
                      <td>
                        <div className="table-car">
                          <img src={car.images?.[0] || FALLBACK_CAR_IMAGE} alt="" />
                          <div>
                            <strong>{car.title}</strong>
                            <small>{car.stockNumber || "No stock no."} · {car.year} · {car.brand}</small>
                            <small>{car.registrationNumber || "No registration"} · added {formatDate(car.createdAt)}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        {purchase ? <strong>{formatMoney(purchase)}</strong> : <span className="muted">Not set</span>}
                        <small>{car.vendor || "No vendor"}</small>
                      </td>
                      <td>
                        <strong>{formatMoney(car.status === "sold" ? realised : retail)}</strong>
                        <small>{car.status === "sold" ? "Sold price" : "Asking price"}</small>
                      </td>
                      <td>
                        {purchase ? (
                          <span className={margin >= 0 ? "money-profit" : "money-loss"}>
                            {margin >= 0 ? "+" : "−"}{formatMoney(Math.abs(margin))}
                          </span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                        <small>{purchase ? `${Math.round((margin / purchase) * 100)}%` : "add purchase cost"}</small>
                      </td>
                      <td>
                        <StatusBadge status={car.status} />
                        <select
                          className="stock-status-select"
                          value={car.status}
                          aria-label={`Change stock status for ${car.title}`}
                          disabled={saving}
                          onChange={(e) => changeStatus(car, e.target.value)}
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => openStock(car)}>Manage</button>
                          <Link to={`/admin/cars/${car._id}/edit`} className="btn btn-ghost btn-sm">Edit</Link>
                          <Link to={`/cars/${car._id}`} className="btn btn-ghost btn-sm">View</Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {summary.missingCost > 0 && (
        <p className="inventory-note">
          {summary.missingCost} vehicle{summary.missingCost === 1 ? "" : "s"} missing a purchase price — open <strong>Manage</strong> to add cost and see accurate profit.
        </p>
      )}
    </>
  );
}
