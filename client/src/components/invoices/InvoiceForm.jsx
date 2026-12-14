import { useMemo, useState } from "react";
import { formatMoney } from "../../utils/format.js";

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank transfer", "Cheque", "Other"];

const todayInput = () => new Date().toISOString().slice(0, 10);
const toDateInput = (value) => (value ? String(value).slice(0, 10) : todayInput());

const emptyItem = (kind = "service") => ({
  kind,
  ref: "",
  name: "",
  description: "",
  quantity: 1,
  unitPrice: 0,
  taxRate: kind === "car" ? 0 : 18,
  discount: 0,
});

const lineMath = (item) => {
  const gross = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
  const discount = Math.min(Math.max(0, Number(item.discount) || 0), gross);
  const taxable = gross - discount;
  const tax = (taxable * (Number(item.taxRate) || 0)) / 100;
  return { gross, taxable, tax, total: taxable + tax };
};

const computeTotals = (items, discount) => {
  const subtotal = items.reduce((sum, item) => sum + lineMath(item).gross, 0);
  const itemDiscount = items.reduce((sum, item) => sum + Math.min(Number(item.discount) || 0, lineMath(item).gross), 0);
  const tax = items.reduce((sum, item) => sum + lineMath(item).tax, 0);
  const extraDiscount = Math.min(Math.max(0, Number(discount) || 0), subtotal - itemDiscount);
  const raw = subtotal - itemDiscount - extraDiscount + tax;
  const total = Math.round(raw);
  return {
    subtotal,
    discountTotal: itemDiscount + extraDiscount,
    tax,
    roundOff: total - raw,
    total,
  };
};

const initialFromInvoice = (invoice) => {
  if (!invoice) {
    return {
      customer: { name: "", phone: "", email: "", address: "", gstin: "" },
      items: [emptyItem("service")],
      discount: 0,
      date: todayInput(),
      salesperson: "",
      notes: "",
    };
  }

  return {
    customer: {
      name: invoice.customer?.name || "",
      phone: invoice.customer?.phone || "",
      email: invoice.customer?.email || "",
      address: invoice.customer?.address || "",
      gstin: invoice.customer?.gstin || "",
    },
    items: invoice.items.map((item) => ({
      kind: item.kind || "custom",
      ref: item.ref || "",
      name: item.name || "",
      description: item.description || "",
      quantity: item.quantity || 1,
      unitPrice: item.unitPrice || 0,
      taxRate: item.taxRate ?? 18,
      discount: item.discount || 0,
    })),
    discount: invoice.discount || 0,
    date: toDateInput(invoice.date),
    salesperson: invoice.salesperson || "",
    notes: invoice.notes || "",
  };
};

export default function InvoiceForm({
  initial = null,
  products = [],
  cars = [],
  saving = false,
  onSubmit,
  onCancel,
}) {
  const [state, setState] = useState(() => initialFromInvoice(initial));
  const [payment, setPayment] = useState({ amount: "", method: "Cash" });
  const [localError, setLocalError] = useState("");

  const totals = useMemo(() => computeTotals(state.items, state.discount), [state.items, state.discount]);
  const isEdit = Boolean(initial);

  const setCustomer = (key) => (e) =>
    setState((prev) => ({ ...prev, customer: { ...prev.customer, [key]: e.target.value } }));

  const setField = (key) => (e) => setState((prev) => ({ ...prev, [key]: e.target.value }));

  const updateItem = (index, key, value) => {
    setState((prev) => {
      const items = prev.items.map((item, i) => (i === index ? { ...item, [key]: value } : item));
      return { ...prev, items };
    });
  };

  const pickCar = (index, carId) => {
    const car = cars.find((row) => row._id === carId);
    setState((prev) => {
      const items = prev.items.map((item, i) =>
        i === index
          ? {
              ...item,
              kind: "car",
              ref: carId,
              name: car ? `${car.title}${car.registrationNumber ? ` (${car.registrationNumber})` : ""}` : item.name,
              unitPrice: car ? car.price : item.unitPrice,
              taxRate: 0,
            }
          : item
      );
      return { ...prev, items };
    });
  };

  const pickProduct = (index, productId) => {
    const product = products.find((row) => row._id === productId);
    setState((prev) => {
      const items = prev.items.map((item, i) =>
        i === index
          ? {
              ...item,
              kind: product?.category === "Service" ? "service" : "product",
              ref: productId,
              name: product ? product.name : item.name,
              unitPrice: product ? product.price : item.unitPrice,
              taxRate: product ? product.taxRate : item.taxRate,
            }
          : item
      );
      return { ...prev, items };
    });
  };

  const addItem = (kind) => setState((prev) => ({ ...prev, items: [...prev.items, emptyItem(kind)] }));

  const removeItem = (index) =>
    setState((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

  const submit = (e) => {
    e.preventDefault();
    setLocalError("");

    if (!state.customer.name.trim()) {
      setLocalError("Customer name is required.");
      return;
    }
    if (state.items.length === 0) {
      setLocalError("Add at least one item.");
      return;
    }
    if (state.items.some((item) => !String(item.name || "").trim())) {
      setLocalError("Every item needs a name. Pick a car/product or type the name.");
      return;
    }
    if (totals.total <= 0) {
      setLocalError("Invoice total must be greater than zero.");
      return;
    }

    const paidNow = Number(payment.amount) || 0;
    if (!isEdit && paidNow > totals.total + 0.01) {
      setLocalError("Amount received cannot exceed the invoice total.");
      return;
    }

    const payload = {
      customer: {
        ...state.customer,
        name: state.customer.name.trim(),
        phone: state.customer.phone.trim(),
        email: state.customer.email.trim(),
      },
      items: state.items.map((item) => ({
        kind: item.kind,
        ref: item.ref || undefined,
        name: String(item.name).trim(),
        description: item.description,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        taxRate: Number(item.taxRate) || 0,
        discount: Number(item.discount) || 0,
      })),
      discount: Number(state.discount) || 0,
      date: state.date,
      salesperson: state.salesperson,
      notes: state.notes,
    };

    if (!isEdit) {
      payload.payments = paidNow > 0 ? [{ amount: paidNow, method: payment.method }] : [];
    }

    onSubmit(payload);
  };

  const itemOptions = (item) => {
    if (item.kind === "car") {
      const hasCar = cars.some((car) => car._id === item.ref);
      return (
        <>
          <option value="">Select car…</option>
          {cars.map((car) => (
            <option key={car._id} value={car._id}>
              {car.title} — {formatMoney(car.price)}
            </option>
          ))}
          {item.ref && !hasCar && <option value={item.ref}>{item.name}</option>}
        </>
      );
    }
    if (item.kind === "product") {
      const hasProduct = products.some((product) => product._id === item.ref);
      return (
        <>
          <option value="">Select accessory / product…</option>
          {products.map((product) => (
            <option key={product._id} value={product._id}>
              {product.name} — {formatMoney(product.price)}
            </option>
          ))}
          {item.ref && !hasProduct && <option value={item.ref}>{item.name}</option>}
        </>
      );
    }
    return null;
  };

  const balanceAfter = Math.max(0, totals.total - (Number(payment.amount) || 0));

  return (
    <div className="panel invoice-form-panel">
      <div className="stock-panel-head">
        <div>
          <h3>{isEdit ? `Edit invoice ${initial.invoiceNumber}` : "New invoice"}</h3>
          <p className="muted">Bill cars, accessories and services to a customer in one document.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Close</button>
      </div>

      {localError && <div className="alert alert-error">{localError}</div>}

      <form onSubmit={submit} className="form">
        <div className="form-three">
          <div className="form-row">
            <label>Customer name *</label>
            <input value={state.customer.name} onChange={setCustomer("name")} placeholder="Full name" />
          </div>
          <div className="form-row">
            <label>Phone</label>
            <input value={state.customer.phone} onChange={setCustomer("phone")} placeholder="+91 …" />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input type="email" value={state.customer.email} onChange={setCustomer("email")} placeholder="name@email.com" />
          </div>
        </div>

        <div className="form-three">
          <div className="form-row">
            <label>Address</label>
            <input value={state.customer.address} onChange={setCustomer("address")} placeholder="Billing address" />
          </div>
          <div className="form-row">
            <label>GSTIN (optional)</label>
            <input value={state.customer.gstin} onChange={setCustomer("gstin")} placeholder="24ABCDE1234F1Z5" />
          </div>
          <div className="form-row">
            <label>Invoice date</label>
            <input type="date" value={state.date} onChange={setField("date")} />
          </div>
        </div>

        <div className="invoice-items-head">
          <h4>Items</h4>
          <div className="invoice-add-buttons">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => addItem("car")}>+ Car</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => addItem("product")}>+ Accessory</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => addItem("service")}>+ Service / charge</button>
          </div>
        </div>

        <div className="invoice-items">
          <div className="invoice-item-row invoice-item-header">
            <span>Type</span>
            <span>Item</span>
            <span>Qty</span>
            <span>Price ₹</span>
            <span>Tax %</span>
            <span>Disc ₹</span>
            <span>Total</span>
            <span />
          </div>

          {state.items.map((item, index) => {
            const math = lineMath(item);
            return (
              <div className="invoice-item-row" key={index}>
                <select value={item.kind} onChange={(e) => updateItem(index, "kind", e.target.value)} aria-label="Item type">
                  <option value="car">Car</option>
                  <option value="product">Accessory</option>
                  <option value="service">Service</option>
                  <option value="custom">Custom</option>
                </select>

                {item.kind === "car" || item.kind === "product" ? (
                  <select
                    value={item.ref}
                    onChange={(e) =>
                      item.kind === "car" ? pickCar(index, e.target.value) : pickProduct(index, e.target.value)
                    }
                    aria-label="Choose item"
                  >
                    {itemOptions(item)}
                  </select>
                ) : (
                  <input
                    value={item.name}
                    onChange={(e) => updateItem(index, "name", e.target.value)}
                    placeholder={item.kind === "service" ? "Insurance, RTO, detailing…" : "Item description"}
                    aria-label="Item name"
                  />
                )}

                <input
                  type="number"
                  min="0.01"
                  step="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, "quantity", e.target.value)}
                  aria-label="Quantity"
                />
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
                  aria-label="Unit price"
                />
                <select
                  value={item.taxRate}
                  onChange={(e) => updateItem(index, "taxRate", e.target.value)}
                  aria-label="Tax rate"
                >
                  {[0, 5, 12, 18, 28].map((rate) => (
                    <option key={rate} value={rate}>{rate}%</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={item.discount}
                  onChange={(e) => updateItem(index, "discount", e.target.value)}
                  aria-label="Discount"
                />
                <strong className="invoice-line-total">{formatMoney(math.total)}</strong>
                <button
                  type="button"
                  className="invoice-remove-btn"
                  onClick={() => removeItem(index)}
                  aria-label="Remove item"
                  title="Remove item"
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>

        <div className="invoice-form-bottom">
          <div className="invoice-form-notes">
            <div className="form-row">
              <label>Salesperson</label>
              <input value={state.salesperson} onChange={setField("salesperson")} placeholder="Who handled this sale?" />
            </div>
            <div className="form-row">
              <label>Notes</label>
              <textarea rows="2" value={state.notes} onChange={setField("notes")} placeholder="Delivery notes, warranty, payment terms…" />
            </div>

            {!isEdit && (
              <div className="form-two">
                <div className="form-row">
                  <label>Amount received now (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={payment.amount}
                    onChange={(e) => setPayment((prev) => ({ ...prev, amount: e.target.value }))}
                    placeholder="0"
                  />
                  <div className="invoice-quick-pay">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setPayment((prev) => ({ ...prev, amount: String(totals.total) }))}
                    >
                      Full amount
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setPayment((prev) => ({ ...prev, amount: "" }))}
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="form-row">
                  <label>Payment method</label>
                  <select
                    value={payment.method}
                    onChange={(e) => setPayment((prev) => ({ ...prev, method: e.target.value }))}
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                  <small className="muted">
                    Balance after payment: <strong>{formatMoney(balanceAfter)}</strong>
                  </small>
                </div>
              </div>
            )}
          </div>

          <div className="invoice-totals-card">
            <div><span>Subtotal</span><strong>{formatMoney(totals.subtotal)}</strong></div>
            <div><span>Discount</span><strong>−{formatMoney(totals.discountTotal)}</strong></div>
            <div>
              <span>Invoice discount</span>
              <input
                type="number"
                min="0"
                step="1"
                value={state.discount}
                onChange={(e) => setState((prev) => ({ ...prev, discount: e.target.value }))}
                aria-label="Invoice discount"
              />
            </div>
            <div><span>GST</span><strong>{formatMoney(totals.tax)}</strong></div>
            <div><span>Round off</span><strong>{formatMoney(totals.roundOff)}</strong></div>
            <div className="invoice-total-row"><span>Total</span><strong>{formatMoney(totals.total)}</strong></div>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save invoice" : "Create invoice"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
