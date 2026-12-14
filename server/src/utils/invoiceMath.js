export const TAX_RATES = [0, 5, 12, 18, 28];

export const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * Compute line totals, tax and invoice totals.
 * Tax is calculated per line on (quantity * unitPrice - discount).
 */
export function computeInvoiceTotals(items = [], invoiceDiscount = 0) {
  const lines = items.map((item) => {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    const gross = round2(quantity * unitPrice);
    const discount = Math.min(Math.max(0, Number(item.discount) || 0), gross);
    const taxable = round2(gross - discount);
    const taxRate = TAX_RATES.includes(Number(item.taxRate)) ? Number(item.taxRate) : 0;
    const tax = round2((taxable * taxRate) / 100);

    return {
      ...item,
      quantity,
      unitPrice,
      discount: round2(discount),
      taxRate,
      tax,
      lineTotal: round2(taxable + tax),
    };
  });

  const subtotal = round2(lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0));
  const itemDiscount = round2(lines.reduce((sum, line) => sum + line.discount, 0));
  const taxTotal = round2(lines.reduce((sum, line) => sum + line.tax, 0));
  const discount = Math.min(Math.max(0, Number(invoiceDiscount) || 0), round2(subtotal - itemDiscount));
  const rawTotal = round2(subtotal - itemDiscount - discount + taxTotal);
  const total = Math.round(rawTotal);

  return {
    items: lines,
    subtotal,
    discountTotal: round2(itemDiscount + discount),
    taxTotal,
    roundOff: round2(total - rawTotal),
    total,
  };
}

/** Derive paid / balance / payment status from the invoice total. */
export function derivePayment(total, paidAmount) {
  const safeTotal = Math.max(0, round2(total));
  const paid = Math.min(Math.max(0, round2(paidAmount)), safeTotal);
  const balance = round2(Math.max(0, safeTotal - paid));

  let paymentStatus = "unpaid";
  if (safeTotal === 0 || balance === 0) paymentStatus = "paid";
  else if (paid > 0) paymentStatus = "partial";

  return { paidAmount: paid, balance, paymentStatus };
}

export const digitsOf = (value) => String(value || "").replace(/\D/g, "").slice(-10);

/** Stable key used to group invoices customer-wise. */
export function customerKeyOf(customer = {}) {
  const userId = customer.user?._id || customer.user;
  if (userId) return `user:${userId}`;

  const phone = digitsOf(customer.phone);
  if (phone) return `phone:${phone}`;

  const email = String(customer.email || "").toLowerCase().trim();
  if (email) return `email:${email}`;

  return `name:${String(customer.name || "").toLowerCase().trim()}`;
}
