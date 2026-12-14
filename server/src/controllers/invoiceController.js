import Invoice, { ITEM_KINDS } from "../models/Invoice.js";
import Car from "../models/Car.js";
import Product from "../models/Product.js";
import Transaction, { PAYMENT_METHODS } from "../models/Transaction.js";
import { nextInvoiceNumber } from "../models/Counter.js";
import asyncHandler from "../utils/asyncHandler.js";
import { buildInvoicePdf } from "../utils/invoicePdf.js";
import { TAX_RATES, computeInvoiceTotals } from "../utils/invoiceMath.js";

const SORTS = {
  newest: { date: -1, createdAt: -1 },
  oldest: { date: 1, createdAt: 1 },
  "total-desc": { total: -1 },
  "total-asc": { total: 1 },
  "balance-desc": { balance: -1 },
};

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const invoiceIncomeCategory = (items = []) => {
  if (items.some((item) => item.kind === "car")) return "Car sale";
  if (items.some((item) => item.kind === "service")) return "Service income";
  if (items.some((item) => item.kind === "product")) return "Other income";
  return "Other income";
};

const buildCustomer = (input = {}) => ({
  user: input.user || undefined,
  name: String(input.name || "").trim(),
  phone: String(input.phone || "").trim(),
  email: String(input.email || "").trim().toLowerCase(),
  address: String(input.address || "").trim(),
  gstin: String(input.gstin || "").trim().toUpperCase(),
});

const buildItems = (input = []) =>
  (Array.isArray(input) ? input : []).map((item) => ({
    kind: ITEM_KINDS.includes(item.kind) ? item.kind : "custom",
    ref: item.ref || undefined,
    name: String(item.name || "").trim(),
    description: String(item.description || "").trim(),
    quantity: Math.max(0.01, Number(item.quantity) || 1),
    unitPrice: Math.max(0, Number(item.unitPrice) || 0),
    taxRate: TAX_RATES.includes(Number(item.taxRate)) ? Number(item.taxRate) : 0,
    discount: Math.max(0, Number(item.discount) || 0),
  }));

const buildPayments = (input, user) => {
  const list = Array.isArray(input) ? input : input ? [input] : [];
  return list
    .filter((payment) => Number(payment.amount) > 0)
    .map((payment) => ({
      amount: Math.max(0, Number(payment.amount) || 0),
      method: PAYMENT_METHODS.includes(payment.method) ? payment.method : "Cash",
      date: parseDate(payment.date) || new Date(),
      reference: String(payment.reference || "").trim(),
      note: String(payment.note || "").trim(),
      recordedBy: user?._id,
    }));
};

const createPaymentTransaction = async (invoice, payment, user) => {
  const carItem = invoice.items.find((item) => item.kind === "car" && item.ref);
  return Transaction.create({
    type: "income",
    category: invoiceIncomeCategory(invoice.items),
    amount: payment.amount,
    date: payment.date || invoice.date || new Date(),
    method: payment.method,
    reference: invoice.invoiceNumber,
    description: `Invoice ${invoice.invoiceNumber} — ${invoice.customer.name}`,
    car: carItem?.ref,
    invoice: invoice._id,
    createdBy: user?._id,
  });
};

const applySaleEffects = async (invoice) => {
  for (const item of invoice.items) {
    if (!item.ref) continue;

    if (item.kind === "car") {
      await Car.findByIdAndUpdate(item.ref, {
        status: "sold",
        soldPrice: item.unitPrice,
        soldDate: invoice.date || new Date(),
      });
    }

    if (item.kind === "product") {
      const product = await Product.findById(item.ref);
      if (product && product.trackStock) {
        product.stock = Math.max(0, product.stock - item.quantity);
        await product.save();
      }
    }
  }
};

const revertSaleEffects = async (invoice) => {
  for (const item of invoice.items) {
    if (!item.ref) continue;

    if (item.kind === "car") {
      const stillSold = await Invoice.exists({
        _id: { $ne: invoice._id },
        status: "issued",
        items: { $elemMatch: { kind: "car", ref: item.ref } },
      });
      if (!stillSold) {
        await Car.findByIdAndUpdate(item.ref, {
          status: "available",
          soldPrice: 0,
          soldDate: null,
        });
      }
    }

    if (item.kind === "product") {
      const product = await Product.findById(item.ref);
      if (product && product.trackStock) {
        product.stock += item.quantity;
        await product.save();
      }
    }
  }
};

const buildInvoiceFilter = (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.customer) filter["customer.user"] = query.customer;
  if (query.salesperson) filter.salesperson = new RegExp(String(query.salesperson).trim(), "i");

  if (query.from || query.to) {
    filter.date = {};
    const from = parseDate(query.from);
    const to = parseDate(query.to);
    if (from) filter.date.$gte = from;
    if (to) {
      to.setHours(23, 59, 59, 999);
      filter.date.$lte = to;
    }
    if (!filter.date.$gte && !filter.date.$lte) delete filter.date;
  }

  if (query.search) {
    const rx = new RegExp(String(query.search).trim(), "i");
    filter.$or = [
      { invoiceNumber: rx },
      { "customer.name": rx },
      { "customer.phone": rx },
      { "customer.email": rx },
      { salesperson: rx },
    ];
  }

  return filter;
};

/** @route GET /api/invoices @access Admin */
export const getInvoices = asyncHandler(async (req, res) => {
  const { sort = "newest", page = 1, limit = 50 } = req.query;
  const filter = buildInvoiceFilter(req.query);
  const pageNum = Math.max(1, Number(page) || 1);
  const perPage = Math.min(200, Math.max(1, Number(limit) || 50));

  const [invoices, total, summaryRows] = await Promise.all([
    Invoice.find(filter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((pageNum - 1) * perPage)
      .limit(perPage),
    Invoice.countDocuments(filter),
    Invoice.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalBilled: { $sum: "$total" },
          collected: { $sum: "$paidAmount" },
          outstanding: { $sum: "$balance" },
          tax: { $sum: "$taxTotal" },
          discount: { $sum: "$discountTotal" },
        },
      },
    ]),
  ]);

  const row = summaryRows[0] || {};
  res.json({
    invoices,
    total,
    page: pageNum,
    pages: Math.ceil(total / perPage) || 1,
    summary: {
      count: row.count || 0,
      totalBilled: row.totalBilled || 0,
      collected: row.collected || 0,
      outstanding: row.outstanding || 0,
      tax: row.tax || 0,
      discount: row.discount || 0,
    },
  });
});

/** @route GET /api/invoices/:id @access Admin */
export const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id).populate("customer.user", "name email phone");
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }
  res.json(invoice);
});

/** @route POST /api/invoices @access Admin */
export const createInvoice = asyncHandler(async (req, res) => {
  const customer = buildCustomer(req.body.customer || {});
  if (!customer.name) {
    res.status(400);
    throw new Error("Customer name is required");
  }

  const items = buildItems(req.body.items);
  if (items.length === 0 || items.some((item) => !item.name)) {
    res.status(400);
    throw new Error("Add at least one invoice item with a name");
  }

  const totals = computeInvoiceTotals(items, req.body.discount);
  if (totals.total <= 0) {
    res.status(400);
    throw new Error("Invoice total must be greater than zero");
  }

  const payments = buildPayments(req.body.payments ?? req.body.payment, req.user);
  const paid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  if (paid > totals.total + 0.01) {
    res.status(400);
    throw new Error("Payment amount cannot exceed the invoice total");
  }

  const date = parseDate(req.body.date) || new Date();
  const invoice = new Invoice({
    invoiceNumber: await nextInvoiceNumber(date),
    customer,
    items: totals.items,
    discount: Number(req.body.discount) || 0,
    subtotal: totals.subtotal,
    discountTotal: totals.discountTotal,
    taxTotal: totals.taxTotal,
    roundOff: totals.roundOff,
    total: totals.total,
    payments,
    date,
    salesperson: String(req.body.salesperson || "").trim(),
    notes: String(req.body.notes || "").trim(),
    createdBy: req.user._id,
  });

  await invoice.save();

  for (const payment of invoice.payments) {
    const transaction = await createPaymentTransaction(invoice, payment, req.user);
    payment.transaction = transaction._id;
  }
  if (invoice.payments.length > 0) await invoice.save();

  await applySaleEffects(invoice);

  res.status(201).json(invoice);
});

/** @route PUT /api/invoices/:id @access Admin */
export const updateInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }
  if (invoice.status === "cancelled") {
    res.status(400);
    throw new Error("Cancelled invoices cannot be edited");
  }

  const oldItems = invoice.items.map((item) => item.toObject());

  if (req.body.customer) {
    const customer = buildCustomer({ ...invoice.customer.toObject(), ...req.body.customer });
    if (!customer.name) {
      res.status(400);
      throw new Error("Customer name is required");
    }
    invoice.customer = customer;
  }

  let itemsChanged = false;
  if (req.body.items) {
    const items = buildItems(req.body.items);
    if (items.length === 0 || items.some((item) => !item.name)) {
      res.status(400);
      throw new Error("Add at least one invoice item with a name");
    }

    const nextDiscount = req.body.discount !== undefined ? req.body.discount : invoice.discount;
    const totals = computeInvoiceTotals(items, nextDiscount);
    if (invoice.paidAmount > totals.total + 0.01) {
      res.status(400);
      throw new Error("Invoice total cannot be lower than the amount already paid");
    }

    invoice.items = totals.items;
    invoice.discount = Number(nextDiscount) || 0;
    itemsChanged = true;
  } else if (req.body.discount !== undefined) {
    const totals = computeInvoiceTotals(
      invoice.items.map((item) => item.toObject()),
      req.body.discount
    );
    if (invoice.paidAmount > totals.total + 0.01) {
      res.status(400);
      throw new Error("Invoice total cannot be lower than the amount already paid");
    }
    invoice.items = totals.items;
    invoice.discount = Number(req.body.discount) || 0;
  }

  if (req.body.date !== undefined) invoice.date = parseDate(req.body.date) || invoice.date;
  if (req.body.salesperson !== undefined) invoice.salesperson = String(req.body.salesperson).trim();
  if (req.body.notes !== undefined) invoice.notes = String(req.body.notes).trim();

  await invoice.save();

  if (itemsChanged) {
    await revertSaleEffects({ ...invoice.toObject(), _id: invoice._id, items: oldItems });
    await applySaleEffects(invoice);
  }

  res.json(invoice);
});

/** @route POST /api/invoices/:id/payments @access Admin */
export const addInvoicePayment = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }
  if (invoice.status === "cancelled") {
    res.status(400);
    throw new Error("Cannot add a payment to a cancelled invoice");
  }

  const amount = Number(req.body.amount) || 0;
  if (amount <= 0) {
    res.status(400);
    throw new Error("Payment amount must be greater than zero");
  }
  if (amount > invoice.balance + 0.01) {
    res.status(400);
    throw new Error(`Payment exceeds the outstanding balance of ₹${invoice.balance}`);
  }

  const payment = {
    amount,
    method: PAYMENT_METHODS.includes(req.body.method) ? req.body.method : "Cash",
    date: parseDate(req.body.date) || new Date(),
    reference: String(req.body.reference || "").trim(),
    note: String(req.body.note || "").trim(),
    recordedBy: req.user._id,
  };

  invoice.payments.push(payment);
  await invoice.save();

  const savedPayment = invoice.payments[invoice.payments.length - 1];
  const transaction = await createPaymentTransaction(invoice, savedPayment, req.user);
  savedPayment.transaction = transaction._id;
  await invoice.save();

  res.status(201).json(invoice);
});

/** @route DELETE /api/invoices/:id/payments/:paymentId @access Admin */
export const deleteInvoicePayment = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }

  const payment = invoice.payments.id(req.params.paymentId);
  if (!payment) {
    res.status(404);
    throw new Error("Payment not found");
  }

  if (payment.transaction) {
    await Transaction.findByIdAndDelete(payment.transaction);
  }

  invoice.payments.pull(payment._id);
  await invoice.save();

  res.json({ message: "Payment removed", invoice });
});

/** @route PATCH /api/invoices/:id/cancel @access Admin */
export const cancelInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }
  if (invoice.status === "cancelled") {
    return res.json(invoice);
  }
  if (invoice.payments.length > 0) {
    res.status(400);
    throw new Error("Remove or refund all payments before cancelling this invoice");
  }

  invoice.status = "cancelled";
  await invoice.save();
  await revertSaleEffects(invoice);

  res.json(invoice);
});

/** @route DELETE /api/invoices/:id @access Admin */
export const deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }

  await Transaction.deleteMany({ invoice: invoice._id });
  if (invoice.status === "issued") await revertSaleEffects(invoice);
  await invoice.deleteOne();

  res.json({ message: "Invoice removed", id: req.params.id });
});

/** @route GET /api/invoices/:id/pdf @access Admin */
export const downloadInvoicePdf = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) {
    res.status(404);
    throw new Error("Invoice not found");
  }

  const pdf = await buildInvoicePdf(invoice.toObject());
  const filename = `${invoice.invoiceNumber || "invoice"}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", pdf.length);
  res.setHeader("Cache-Control", "no-store");
  res.send(pdf);
});
