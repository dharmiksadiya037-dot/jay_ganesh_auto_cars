import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  clearProductMessage,
  createProduct,
  deleteProduct,
  fetchProducts,
  updateProduct,
} from "../../features/products/productsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import { formatMoney, formatPrice } from "../../utils/format.js";

const CATEGORIES = [
  "Accessory",
  "Service",
  "Insurance",
  "RTO / Registration",
  "Extended warranty",
  "Other",
];

const emptyForm = {
  name: "",
  sku: "",
  category: "Accessory",
  price: "",
  taxRate: 18,
  stock: 0,
  trackStock: true,
  unit: "pc",
  description: "",
  active: true,
};

export default function AdminProducts() {
  const dispatch = useDispatch();
  const { items, total, summary, loading, saving, error, success } = useSelector((state) => state.products);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [localError, setLocalError] = useState("");

  const buildParams = (term = search, nextCategory = category) => {
    const params = { limit: 300, sort: "name-asc" };
    if (term.trim()) params.search = term.trim();
    if (nextCategory) params.category = nextCategory;
    return params;
  };

  const refresh = (term = search, nextCategory = category) => {
    dispatch(fetchProducts(buildParams(term, nextCategory)));
  };

  useEffect(() => {
    dispatch(fetchProducts({ limit: 300, sort: "name-asc" }));
    dispatch(clearProductMessage());
  }, [dispatch]);

  const openCreate = () => {
    dispatch(clearProductMessage());
    setEditing(null);
    setForm(emptyForm);
    setLocalError("");
    setShowForm(true);
  };

  const openEdit = (product) => {
    dispatch(clearProductMessage());
    setEditing(product);
    setForm({
      name: product.name,
      sku: product.sku || "",
      category: product.category,
      price: product.price,
      taxRate: product.taxRate,
      stock: product.stock,
      trackStock: product.trackStock,
      unit: product.unit || "pc",
      description: product.description || "",
      active: product.active,
    });
    setLocalError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setLocalError("");
  };

  const setField = (key) => (e) =>
    setForm((prev) => ({
      ...prev,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const submit = (e) => {
    e.preventDefault();
    setLocalError("");
    if (!form.name.trim()) {
      setLocalError("Product name is required.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim() || undefined,
      category: form.category,
      price: Number(form.price) || 0,
      taxRate: Number(form.taxRate) || 0,
      stock: Number(form.stock) || 0,
      trackStock: form.trackStock,
      unit: form.unit.trim() || "pc",
      description: form.description.trim(),
      active: form.active,
    };

    const action = editing
      ? dispatch(updateProduct({ id: editing._id, ...payload }))
      : dispatch(createProduct(payload));

    action
      .unwrap()
      .then(() => {
        closeForm();
        refresh();
      })
      .catch(() => {});
  };

  const remove = (product) => {
    if (!window.confirm(`Delete “${product.name}”? Past invoices keep their saved item details.`)) return;
    dispatch(deleteProduct(product._id))
      .unwrap()
      .then(() => refresh())
      .catch(() => {});
  };

  const changeCategory = (value) => {
    setCategory(value);
    refresh(search, value);
  };

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Catalogue</span>
          <h1>Products &amp; services</h1>
          <p className="muted">{total} items for POS billing — accessories, insurance, RTO and service charges.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/pos" className="btn btn-outline">Open POS</Link>
          <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add product</button>
        </div>
      </div>

      <Message type="success" onClose={() => dispatch(clearProductMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearProductMessage())}>{error || localError}</Message>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-icon stat-icon-red" aria-hidden="true">🏷️</span>
          <div className="stat-copy">
            <span>Products</span>
            <strong>{summary.products}</strong>
            <small>{summary.lowStock} low stock</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-blue" aria-hidden="true">₹</span>
          <div className="stat-copy">
            <span>Stock value</span>
            <strong>{formatPrice(summary.stockValue)}</strong>
            <small>at selling price</small>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon stat-icon-green" aria-hidden="true">✓</span>
          <div className="stat-copy">
            <span>Tax rates</span>
            <strong>0–28%</strong>
            <small>GST per item</small>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="panel stock-panel">
          <div className="stock-panel-head">
            <div>
              <h3>{editing ? `Edit ${editing.name}` : "New product"}</h3>
              <p className="muted">Used in POS and invoices. Service items don’t need stock.</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={closeForm}>Close</button>
          </div>

          <form className="form" onSubmit={submit}>
            <div className="form-three">
              <div className="form-row">
                <label>Name *</label>
                <input value={form.name} onChange={setField("name")} placeholder="Premium seat cover" />
              </div>
              <div className="form-row">
                <label>SKU</label>
                <input value={form.sku} onChange={setField("sku")} placeholder="ACC-SEAT-01" />
              </div>
              <div className="form-row">
                <label>Category</label>
                <select value={form.category} onChange={setField("category")}>
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-three">
              <div className="form-row">
                <label>Price (₹) *</label>
                <input type="number" min="0" step="1" value={form.price} onChange={setField("price")} placeholder="2500" />
              </div>
              <div className="form-row">
                <label>GST rate</label>
                <select value={form.taxRate} onChange={setField("taxRate")}>
                  {[0, 5, 12, 18, 28].map((rate) => (
                    <option key={rate} value={rate}>{rate}%</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Unit</label>
                <input value={form.unit} onChange={setField("unit")} placeholder="pc" />
              </div>
            </div>

            <div className="form-three">
              <div className="form-row">
                <label>Stock quantity</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={setField("stock")}
                  disabled={!form.trackStock}
                />
              </div>
              <label className="checkbox-row">
                <input type="checkbox" checked={form.trackStock} onChange={setField("trackStock")} />
                Track stock for this item
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={form.active} onChange={setField("active")} />
                Active in POS
              </label>
            </div>

            <div className="form-row">
              <label>Description</label>
              <textarea rows="2" value={form.description} onChange={setField("description")} placeholder="Optional notes shown to staff" />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : editing ? "Save product" : "Add product"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={closeForm}>Cancel</button>
            </div>
          </form>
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
            placeholder="Search name, SKU or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={category} onChange={(e) => changeCategory(e.target.value)} aria-label="Filter category">
            <option value="">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
          {(search || category) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearch("");
                setCategory("");
                dispatch(fetchProducts({ limit: 300, sort: "name-asc" }));
              }}
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <Loader label="Loading products…" />
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>No products yet</h3>
            <p>Add accessories and service charges to use them in POS and invoices.</p>
            <button type="button" className="btn btn-primary" onClick={openCreate}>Add product</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>GST</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <strong>{product.name}</strong>
                      <small>{product.sku || "No SKU"}</small>
                    </td>
                    <td>{product.category}</td>
                    <td><strong>{formatMoney(product.price)}</strong></td>
                    <td>{product.taxRate}%</td>
                    <td>
                      {product.trackStock ? (
                        <>
                          <strong className={product.stock <= 5 ? "money-loss" : ""}>{product.stock}</strong>
                          <small>{product.unit}</small>
                        </>
                      ) : (
                        <span className="muted">Not tracked</span>
                      )}
                    </td>
                    <td>
                      <span className={`status status-${product.active ? "available" : "cancelled"}`}>
                        {product.active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(product)}>Edit</button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(product)}>Delete</button>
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
