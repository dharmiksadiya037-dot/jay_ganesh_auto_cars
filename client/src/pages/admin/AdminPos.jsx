import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { createInvoice, clearInvoiceMessage, downloadInvoicePdf } from "../../features/invoices/invoicesSlice.js";
import { fetchProducts } from "../../features/products/productsSlice.js";
import { fetchCars } from "../../features/cars/carsSlice.js";
import Message from "../../components/Message.jsx";
import { formatDate, formatMoney } from "../../utils/format.js";
import { computeInvoiceTotals, lineMath } from "../../utils/billing.js";
import { saveBlob } from "../../utils/saveBlob.js";

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank transfer", "Cheque", "Other"];

const categoriesOf = (products) => {
  const set = new Set(products.map((product) => product.category));
  return Array.from(set);
};

export default function AdminPos() {
  const dispatch = useDispatch();
  const { items: products, loading: productsLoading } = useSelector((state) => state.products);
  const cars = useSelector((state) => state.cars.items);
  const { saving, error } = useSelector((state) => state.invoices);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" });
  const [discount, setDiscount] = useState(0);
  const [payment, setPayment] = useState({ method: "Cash", received: "" });
  const [charge, setCharge] = useState({ name: "", price: "", taxRate: 18 });
  const [localError, setLocalError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    dispatch(fetchProducts({ limit: 300, active: "true" }));
    dispatch(fetchCars({ status: "available", limit: 48, sort: "price-desc" }));
    dispatch(clearInvoiceMessage());
  }, [dispatch]);

  const totals = useMemo(() => computeInvoiceTotals(cart, discount), [cart, discount]);

  const received = payment.received === "" ? totals.total : Number(payment.received) || 0;
  const changeDue = Math.max(0, received - totals.total);
  const shortfall = Math.max(0, totals.total - received);

  const categories = useMemo(() => categoriesOf(products), [products]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesSearch =
        !term ||
        [product.name, product.sku, product.category]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  const addProduct = (product) => {
    if (product.trackStock && product.stock <= 0) return;
    const kind = product.category === "Service" ? "service" : "product";
    setCart((prev) => {
      const existing = prev.find((item) => item.kind === kind && item.ref === product._id);
      if (existing) {
        return prev.map((item) =>
          item === existing ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          kind,
          ref: product._id,
          name: product.name,
          quantity: 1,
          unitPrice: product.price,
          taxRate: product.taxRate,
          discount: 0,
        },
      ];
    });
  };

  const addCar = (car) => {
    setCart((prev) => {
      if (prev.some((item) => item.kind === "car" && item.ref === car._id)) return prev;
      return [
        ...prev,
        {
          kind: "car",
          ref: car._id,
          name: `${car.title}${car.registrationNumber ? ` (${car.registrationNumber})` : ""}`,
          quantity: 1,
          unitPrice: car.price,
          taxRate: 0,
          discount: 0,
        },
      ];
    });
  };

  const addCharge = (e) => {
    e.preventDefault();
    if (!charge.name.trim() || !Number(charge.price)) {
      setLocalError("Enter a charge name and price.");
      return;
    }
    setLocalError("");
    setCart((prev) => [
      ...prev,
      {
        kind: "service",
        name: charge.name.trim(),
        quantity: 1,
        unitPrice: Number(charge.price),
        taxRate: Number(charge.taxRate) || 0,
        discount: 0,
      },
    ]);
    setCharge({ name: "", price: "", taxRate: 18 });
  };

  const updateLine = (index, key, value) =>
    setCart((prev) => prev.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  const changeQty = (index, delta) =>
    setCart((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, quantity: Math.max(0.01, (Number(item.quantity) || 1) + delta) } : item
      )
    );

  const removeLine = (index) => setCart((prev) => prev.filter((_, i) => i !== index));

  const resetSale = () => {
    setCart([]);
    setCustomer({ name: "", phone: "", email: "" });
    setDiscount(0);
    setPayment({ method: "Cash", received: "" });
    setLocalError("");
  };

  const downloadReceiptPdf = () => {
    if (!receipt) return;
    setDownloadingPdf(true);
    dispatch(downloadInvoicePdf({ id: receipt._id, invoiceNumber: receipt.invoiceNumber }))
      .unwrap()
      .then(({ blob, filename }) => saveBlob(blob, filename))
      .catch(() => {})
      .finally(() => setDownloadingPdf(false));
  };

  const completeSale = () => {    setLocalError("");
    if (!customer.name.trim()) {
      setLocalError("Enter the customer name to complete the sale.");
      return;
    }
    if (cart.length === 0) {
      setLocalError("Add at least one item to the cart.");
      return;
    }
    if (totals.total <= 0) {
      setLocalError("Cart total must be greater than zero.");
      return;
    }
    if (received < totals.total) {
      setLocalError(`Received amount is short by ${formatMoney(shortfall)}.`);
      return;
    }

    const paid = Math.min(received, totals.total);
    const payload = {
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        email: customer.email.trim(),
      },
      items: cart.map((item) => ({
        kind: item.kind,
        ref: item.ref || undefined,
        name: item.name,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        taxRate: Number(item.taxRate) || 0,
        discount: Number(item.discount) || 0,
      })),
      discount: Number(discount) || 0,
      payments: [{ amount: paid, method: payment.method }],
    };

    dispatch(createInvoice(payload))
      .unwrap()
      .then((invoice) => {
        setReceipt({ ...invoice, changeDue: Math.max(0, received - invoice.total) });
        resetSale();
        dispatch(fetchProducts({ limit: 300, active: "true" }));
        dispatch(fetchCars({ status: "available", limit: 48, sort: "price-desc" }));
      })
      .catch(() => {});
  };

  return (
    <>
      <div className="admin-head no-print">
        <div>
          <span className="eyebrow">Point of sale</span>
          <h1>POS counter</h1>
          <p className="muted">Ring up accessories, services and car sales, take payment and print a receipt.</p>
        </div>
        <div className="admin-head-actions">
          <Link to="/admin/invoices" className="btn btn-outline">All invoices</Link>
          <button type="button" className="btn btn-ghost" onClick={resetSale}>Reset</button>
        </div>
      </div>

      <Message type="error" onClose={() => setLocalError("")}>{localError || error}</Message>

      <div className="pos-layout no-print">
        <section className="panel pos-left">
          <div className="pos-search">
            <input
              type="search"
              placeholder="Search accessories, services or SKU…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter products">
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="pos-category-chips">
            <button
              type="button"
              className={category === "" ? "chip active" : "chip"}
              onClick={() => setCategory("")}
            >
              All
            </button>
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                className={category === item ? "chip active" : "chip"}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {productsLoading ? (
            <p className="muted">Loading catalogue…</p>
          ) : visibleProducts.length === 0 ? (
            <div className="empty-state">
              <h3>No products found</h3>
              <p>Add accessories and services in the Products page.</p>
              <Link to="/admin/products" className="btn btn-primary">Manage products</Link>
            </div>
          ) : (
            <div className="pos-products">
              {visibleProducts.map((product) => {
                const outOfStock = product.trackStock && product.stock <= 0;
                return (
                  <button
                    type="button"
                    key={product._id}
                    className={`pos-product${outOfStock ? " is-disabled" : ""}`}
                    onClick={() => addProduct(product)}
                    disabled={outOfStock}
                  >
                    <span className="pos-product-cat">{product.category}</span>
                    <strong>{product.name}</strong>
                    <span className="pos-product-price">{formatMoney(product.price)}</span>
                    <small>
                      {product.trackStock ? `${product.stock} ${product.unit} in stock` : "Service"} · GST {product.taxRate}%
                    </small>
                  </button>
                );
              })}
            </div>
          )}

          <div className="pos-section">
            <h4>Add a custom charge</h4>
            <form className="pos-charge-form" onSubmit={addCharge}>
              <input
                value={charge.name}
                onChange={(e) => setCharge((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Insurance, RTO, detailing…"
                aria-label="Charge name"
              />
              <input
                type="number"
                min="0"
                value={charge.price}
                onChange={(e) => setCharge((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="Amount ₹"
                aria-label="Charge amount"
              />
              <select
                value={charge.taxRate}
                onChange={(e) => setCharge((prev) => ({ ...prev, taxRate: e.target.value }))}
                aria-label="Charge tax rate"
              >
                {[0, 5, 12, 18, 28].map((rate) => (
                  <option key={rate} value={rate}>GST {rate}%</option>
                ))}
              </select>
              <button type="submit" className="btn btn-outline btn-sm">Add</button>
            </form>
          </div>

          <div className="pos-section">
            <h4>Available cars</h4>
            {cars.length === 0 ? (
              <p className="muted">No available cars in stock.</p>
            ) : (
              <div className="pos-cars">
                {cars.slice(0, 12).map((car) => (
                  <button type="button" key={car._id} className="pos-car" onClick={() => addCar(car)}>
                    <span>
                      <strong>{car.title}</strong>
                      <small>{car.year} · {car.brand} · {car.registrationNumber || "No registration"}</small>
                    </span>
                    <span className="pos-car-price">{formatMoney(car.price)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="panel pos-cart">
          <h3>Current sale</h3>

          <div className="pos-customer">
            <input
              value={customer.name}
              onChange={(e) => setCustomer((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Customer name *"
              aria-label="Customer name"
            />
            <input
              value={customer.phone}
              onChange={(e) => setCustomer((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="Phone"
              aria-label="Customer phone"
            />
            <input
              value={customer.email}
              onChange={(e) => setCustomer((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="Email (optional)"
              aria-label="Customer email"
            />
          </div>

          <div className="pos-lines">
            {cart.length === 0 ? (
              <p className="muted pos-empty">Cart is empty — tap a product, car or add a charge.</p>
            ) : (
              cart.map((item, index) => {
                const math = lineMath(item);
                return (
                  <div className="pos-line" key={`${item.kind}-${item.ref || index}-${index}`}>
                    <div className="pos-line-main">
                      <strong>{item.name}</strong>
                      <small>
                        {formatMoney(item.unitPrice)} · GST {item.taxRate}%
                      </small>
                    </div>
                    <div className="pos-qty">
                      <button type="button" onClick={() => changeQty(index, -1)} aria-label="Decrease quantity">−</button>
                      <input
                        type="number"
                        min="0.01"
                        value={item.quantity}
                        onChange={(e) => updateLine(index, "quantity", e.target.value)}
                        aria-label="Quantity"
                      />
                      <button type="button" onClick={() => changeQty(index, 1)} aria-label="Increase quantity">+</button>
                    </div>
                    <div className="pos-line-total">
                      <strong>{formatMoney(math.total)}</strong>
                      <button type="button" className="pos-remove" onClick={() => removeLine(index)} aria-label="Remove line">×</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pos-discount">
            <label htmlFor="pos-discount">Invoice discount</label>
            <input
              id="pos-discount"
              type="number"
              min="0"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </div>

          <div className="invoice-totals-card pos-totals">
            <div><span>Subtotal</span><strong>{formatMoney(totals.subtotal)}</strong></div>
            <div><span>Discount</span><strong>−{formatMoney(totals.discountTotal)}</strong></div>
            <div><span>GST</span><strong>{formatMoney(totals.tax)}</strong></div>
            <div><span>Round off</span><strong>{formatMoney(totals.roundOff)}</strong></div>
            <div className="invoice-total-row"><span>Total</span><strong>{formatMoney(totals.total)}</strong></div>
          </div>

          <div className="pos-payment">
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
            </div>
            <div className="form-row">
              <label>Amount received</label>
              <input
                type="number"
                min="0"
                value={payment.received}
                onChange={(e) => setPayment((prev) => ({ ...prev, received: e.target.value }))}
                placeholder="Full amount"
              />
              <div className="invoice-quick-pay">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPayment((prev) => ({ ...prev, received: String(totals.total) }))}
                >
                  Exact cash
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPayment((prev) => ({ ...prev, received: "" }))}
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="pos-change">
              {shortfall > 0 ? (
                <span className="money-loss">Short by {formatMoney(shortfall)}</span>
              ) : (
                <span className="money-profit">Change to return {formatMoney(changeDue)}</span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary pos-complete"
            onClick={completeSale}
            disabled={saving}
          >
            {saving ? "Saving…" : `Complete sale · ${formatMoney(totals.total)}`}
          </button>
        </aside>
      </div>

      {receipt && (
        <div className="invoice-overlay" role="dialog" aria-modal="true" aria-label="Sale receipt">
          <div className="invoice-modal pos-receipt">
            <div className="invoice-modal-bar no-print">
              <strong>Sale complete</strong>
              <div className="invoice-modal-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={downloadReceiptPdf}
                  disabled={downloadingPdf}
                >
                  {downloadingPdf ? "Preparing…" : "Download PDF"}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>Print</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setReceipt(null)}>New sale</button>
              </div>
            </div>

            <div className="invoice-print">
              <header className="invoice-sheet-head">
                <div>
                  <h2>Jay Ganesh Auto Cars</h2>
                  <p>Rajkot, Gujarat · +91 78744 33410</p>
                </div>
                <div className="invoice-sheet-meta">
                  <span>RECEIPT</span>
                  <strong>{receipt.invoiceNumber}</strong>
                  <p>{formatDate(receipt.date)}</p>
                </div>
              </header>

              <div className="invoice-sheet-parties">
                <div>
                  <h4>Customer</h4>
                  <strong>{receipt.customer.name}</strong>
                  {receipt.customer.phone && <p>{receipt.customer.phone}</p>}
                  {receipt.customer.email && <p>{receipt.customer.email}</p>}
                </div>
                <div>
                  <h4>Payment</h4>
                  <p>{receipt.payments[0]?.method || "Cash"}</p>
                  <p>Paid: {formatMoney(receipt.paidAmount)}</p>
                  {receipt.changeDue > 0 && <p>Change: {formatMoney(receipt.changeDue)}</p>}
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipt.items.map((item, index) => (
                      <tr key={item._id || index}>
                        <td>{item.name}</td>
                        <td>{item.quantity}</td>
                        <td>{formatMoney(item.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="invoice-totals-card pos-receipt-totals">
                <div><span>Subtotal</span><strong>{formatMoney(receipt.subtotal)}</strong></div>
                <div><span>Discount</span><strong>−{formatMoney(receipt.discountTotal)}</strong></div>
                <div><span>GST</span><strong>{formatMoney(receipt.taxTotal)}</strong></div>
                <div className="invoice-total-row"><span>Total</span><strong>{formatMoney(receipt.total)}</strong></div>
              </div>

              <p className="invoice-terms">Thank you for choosing Jay Ganesh Auto Cars.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
