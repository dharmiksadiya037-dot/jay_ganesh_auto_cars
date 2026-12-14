export const lineMath = (item) => {
  const gross = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
  const discount = Math.min(Math.max(0, Number(item.discount) || 0), gross);
  const taxable = gross - discount;
  const tax = (taxable * (Number(item.taxRate) || 0)) / 100;
  return { gross, taxable, tax, total: taxable + tax };
};

export const computeInvoiceTotals = (items = [], invoiceDiscount = 0) => {
  const subtotal = items.reduce((sum, item) => sum + lineMath(item).gross, 0);
  const itemDiscount = items.reduce(
    (sum, item) => sum + Math.min(Math.max(0, Number(item.discount) || 0), lineMath(item).gross),
    0
  );
  const tax = items.reduce((sum, item) => sum + lineMath(item).tax, 0);
  const extraDiscount = Math.min(Math.max(0, Number(invoiceDiscount) || 0), subtotal - itemDiscount);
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
