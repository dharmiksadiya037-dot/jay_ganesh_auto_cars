import mongoose from "mongoose";

export const TRANSACTION_TYPES = ["income", "expense"];

export const TRANSACTION_CATEGORIES = [
  "Car sale",
  "Booking advance",
  "Service income",
  "Commission",
  "Car purchase",
  "Spare parts",
  "Salary",
  "Rent",
  "Marketing",
  "Utilities",
  "Loan / EMI",
  "Other income",
  "Other expense",
];

export const PAYMENT_METHODS = ["Cash", "Bank transfer", "UPI", "Cheque", "Card", "Other"];

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: [true, "Transaction type is required"],
      index: true,
    },
    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: [true, "Category is required"],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than zero"],
    },
    date: { type: Date, default: Date.now, index: true },
    method: { type: String, enum: PAYMENT_METHODS, default: "Cash" },
    reference: { type: String, default: "", trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    car: { type: mongoose.Schema.Types.ObjectId, ref: "Car" },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: "Invoice", index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

transactionSchema.index({ type: 1, date: -1 });

const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;
