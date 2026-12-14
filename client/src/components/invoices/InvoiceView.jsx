import { useState } from "react";
import { formatDate, formatMoney } from "../../utils/format.js";

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank transfer", "Cheque", "Other"];
const KIND_LABELS = { car: "Vehicle", product: "Product", service: "Service", custom: "Item" };

export default function InvoiceView({
  invoice,
  saving = false,
  downloading = false,
  onClose,
  onAddPayment,
  onRemovePayment,
  onCancel,
  onDelete,
  onEdit,
  onDownloadPdf,
}) {
  const [payment, setPayment] = useState({ amount: "", method: "Cash" });
  const [error, setError] = useState("");

  if (!invoice) return null;

  const cancelled = invoice.status === "cancelled";
  const fullyPaid = invoice.paymentStatus === "paid";

  const submitPayment = (e) => {
    e.preventDefault();
    setError("");
    const amount = Number(payment.amount) || 0;
    if (amount <= 0) {
      setError("Enter a payment amount.");
      return;
    }
    if (amount > invoice.balance + 0.01) {
      setError("Amount is more than the outstanding balance.");
      return;
    }
    onAddPayment({ amount, method: payment.method });
    setPayment((prev) => ({ ...prev, amount: "" }));
  };

  return (
    <div className="invoice-overlay" role="dialog" aria-modal="true" aria-label={`Invoice ${invoice.invoiceNumber}`}>
      <div className="invoice-modal">
        <div className="invoice-modal-bar no-print">
          <div>
            <strong>{invoice.invoiceNumber}</strong>
            <span className={`status status-${invoice.paymentStatus}`}>{invoice.paymentStatus}</span>
            {cancelled && <span className="status status-cancelled">cancelled</span>}
          </div>
          <div className="invoice-modal-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onDownloadPdf}
              disabled={downloading}
            >
              {downloading ? "Preparing…" : "Download PDF"}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>Print</button>
            {!cancelled && onEdit && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}>Edit</button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          </div>
        </div>

        <div className="invoice-print">
          <header className="invoice-sheet-head">
            <div>
              <h2>Jay Ganesh Auto Cars</h2>
              <p>Premium pre-owned &amp; new cars · Rajkot, Gujarat</p>
              <p>Sales Helpline: +91 78744 33410 · admin@jayganesh.com</p>
              <p>GSTIN: 24ABCDE1234F1Z5</p>
            </div>
            <div className="invoice-sheet-meta">
              <span>INVOICE</span>
              <strong>{invoice.invoiceNumber}</strong>
              <p>Date: {formatDate(invoice.date)}</p>
              <p>Salesperson: {invoice.salesperson || "—"}</p>
            </div>
          </header>

          <div className="invoice-sheet-parties">
            <div>
              <h4>Billed to</h4>
              <strong>{invoice.customer.name}</strong>
              {invoice.customer.phone && <p>{invoice.customer.phone}</p>}
              {invoice.customer.email && <p>{invoice.customer.email}</p>}
              {invoice.customer.address && <p>{invoice.customer.address}</p>}
              {invoice.customer.gstin && <p>GSTIN: {invoice.customer.gstin}</p>}
            </div>
            <div>
              <h4>Payment status</h4>
              <p className="invoice-sheet-status">{invoice.paymentStatus.toUpperCase()}</p>
              <p>Paid: {formatMoney(invoice.paidAmount)}</p>
              <p>Balance: {formatMoney(invoice.balance)}</p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table invoice-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Rate</th>
                  <th>Tax</th>
                  <th>Disc.</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item._id || index}>
                    <td>{index + 1}</td>
                    <td>
                      <strong>{item.name}</strong>
                      <small>{KIND_LABELS[item.kind] || item.kind}{item.description ? ` · ${item.description}` : ""}</small>
                    </td>
                    <td>{item.quantity}</td>
                    <td>{formatMoney(item.unitPrice)}</td>
                    <td>{item.taxRate}%</td>
                    <td>{formatMoney(item.discount)}</td>
                    <td><strong>{formatMoney(item.lineTotal)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="invoice-sheet-bottom">
            <div className="invoice-sheet-notes">
              {invoice.notes && (
                <>
                  <h4>Notes</h4>
                  <p>{invoice.notes}</p>
                </>
              )}
              <p className="invoice-terms">
                Goods once sold will not be taken back. Warranty as per manufacturer terms.
                This is a computer generated invoice.
              </p>
            </div>

            <div className="invoice-totals-card">
              <div><span>Subtotal</span><strong>{formatMoney(invoice.subtotal)}</strong></div>
              <div><span>Discount</span><strong>−{formatMoney(invoice.discountTotal)}</strong></div>
              <div><span>GST</span><strong>{formatMoney(invoice.taxTotal)}</strong></div>
              <div><span>Round off</span><strong>{formatMoney(invoice.roundOff)}</strong></div>
              <div className="invoice-total-row"><span>Total</span><strong>{formatMoney(invoice.total)}</strong></div>
              <div><span>Paid</span><strong>{formatMoney(invoice.paidAmount)}</strong></div>
              <div><span>Balance</span><strong>{formatMoney(invoice.balance)}</strong></div>
            </div>
          </div>

          {invoice.payments.length > 0 && (
            <div className="invoice-payment-history">
              <h4>Payments</h4>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Amount</th>
                      <th className="no-print actions-col" />
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.payments.map((entry) => (
                      <tr key={entry._id}>
                        <td>{formatDate(entry.date)}</td>
                        <td>{entry.method}</td>
                        <td>{entry.reference || "—"}</td>
                        <td><strong>{formatMoney(entry.amount)}</strong></td>
                        <td className="no-print">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onRemovePayment(entry._id)}
                            disabled={saving}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="invoice-sign">
            <span>Customer signature</span>
            <span>For Jay Ganesh Auto Cars</span>
          </div>
        </div>

        {!cancelled && (
          <div className="invoice-payment-box no-print">
            <div className="invoice-payment-head">
              <h4>Record a payment</h4>
              <span className="muted">Outstanding {formatMoney(invoice.balance)}</span>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {!fullyPaid ? (
              <form onSubmit={submitPayment} className="invoice-payment-form">
                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Amount ₹"
                  value={payment.amount}
                  onChange={(e) => setPayment((prev) => ({ ...prev, amount: e.target.value }))}
                  aria-label="Payment amount"
                />
                <select
                  value={payment.method}
                  onChange={(e) => setPayment((prev) => ({ ...prev, method: e.target.value }))}
                  aria-label="Payment method"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPayment((prev) => ({ ...prev, amount: String(invoice.balance) }))}
                >
                  Full balance
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? "Saving…" : "Add payment"}
                </button>
              </form>
            ) : (
              <p className="muted">This invoice is fully paid.</p>
            )}

            <div className="invoice-danger-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onCancel}
                disabled={saving || invoice.payments.length > 0}
                title={invoice.payments.length > 0 ? "Remove all payments before cancelling" : "Cancel this invoice"}
              >
                Cancel invoice
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onDelete} disabled={saving}>
                Delete invoice
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
