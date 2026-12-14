import mongoose from "mongoose";
import { PAYMENT_METHODS } from "./Transaction.js";
import { computeInvoiceTotals, derivePayment, customerKeyOf } from "../utils/invoiceMath.js";

export const INVOICE_STATUSES = ["issued", "cancelled"];
export const PAYMENT_STATUSES = ["unpaid", "partial", "paid"];
export const ITEM_KINDS = ["car", "product", "service", "custom"];

const itemSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ITEM_KINDS, default: "custom" },
    ref: { type: mongoose.Schema.Types.ObjectId },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
    quantity: { type: Number, default: 1, min: 0.01 },
    unitPrice: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, enum: [0, 5, 12, 18, 28], default: 18 },
    discount: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0 },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    method: { type: String, enum: PAYMENT_METHODS, default: "Cash" },
    date: { type: Date, default: Date.now },
    reference: { type: String, default: "", trim: true, maxlength: 120 },
    note: { type: String, default: "", trim: true, maxlength: 300 },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction" },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { _id: true, timestamps: true }
);

const customerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: [true, "Customer name is required"], trim: true, maxlength: 120 },
    phone: { type: String, default: "", trim: true, maxlength: 30 },
    email: { type: String, default: "", trim: true, lowercase: true, maxlength: 160 },
    address: { type: String, default: "", trim: true, maxlength: 400 },
    gstin: { type: String, default: "", trim: true, uppercase: true, maxlength: 20 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true, trim: true },
    customer: { type: customerSchema, required: true },
    // Hidden helper key used to group invoices customer-wise.
    customerKey: { type: String, default: "", index: true, select: false },
    items: {
      type: [itemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "An invoice needs at least one item",
      },
    },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0, min: 0 },
    discountTotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    total: { type: Number, default: 0, min: 0 },
    payments: { type: [paymentSchema], default: [] },
    paidAmount: { type: Number, default: 0, min: 0 },
    balance: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "unpaid",
      index: true,
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: "issued",
      index: true,
    },
    salesperson: { type: String, default: "", trim: true, maxlength: 120 },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
    date: { type: Date, default: Date.now, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

invoiceSchema.index({ date: -1, status: 1 });
invoiceSchema.index({ "customer.phone": 1 });
invoiceSchema.index({ "customer.email": 1 });

invoiceSchema.pre("validate", function computeAndValidate(next) {
  if (this.isModified("items") || this.isModified("discount") || this.isNew) {
    const rawItems = (this.items || []).map((item) =>
      typeof item.toObject === "function" ? item.toObject() : item
    );
    const totals = computeInvoiceTotals(rawItems, this.discount);
    this.items = totals.items;
    this.subtotal = totals.subtotal;
    this.discountTotal = totals.discountTotal;
    this.taxTotal = totals.taxTotal;
    this.roundOff = totals.roundOff;
    this.total = totals.total;
  }

  if (this.isModified("payments") || this.isNew) {
    this.paidAmount = (this.payments || []).reduce((sum, payment) => {
      const amount = Number(payment.amount) || 0;
      return sum + Math.max(0, amount);
    }, 0);
  }

  const summary = derivePayment(this.total, this.paidAmount);
  this.paidAmount = summary.paidAmount;
  this.balance = summary.balance;
  this.paymentStatus = summary.paymentStatus;
  this.customerKey = this.customer ? customerKeyOf(this.customer) : "";

  next();
});

invoiceSchema.set("toJSON", { virtuals: true });

const Invoice = mongoose.model("Invoice", invoiceSchema);
export default Invoice;
