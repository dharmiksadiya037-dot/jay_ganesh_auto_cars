import { Router } from "express";
import { body } from "express-validator";
import {
  getInvoices,
  getInvoice,
  createInvoice,
  updateInvoice,
  addInvoicePayment,
  deleteInvoicePayment,
  cancelInvoice,
  deleteInvoice,
  downloadInvoicePdf,
} from "../controllers/invoiceController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { PAYMENT_METHODS } from "../models/Transaction.js";
import { ITEM_KINDS } from "../models/Invoice.js";

const router = Router();

const itemValidators = [
  body("items").isArray({ min: 1 }).withMessage("An invoice needs at least one item"),
  body("items.*.name").trim().notEmpty().withMessage("Every invoice item needs a name"),
  body("items.*.kind").optional().isIn(ITEM_KINDS).withMessage("Invalid invoice item type"),
  body("items.*.quantity").optional().isFloat({ gt: 0 }).withMessage("Quantity must be greater than zero"),
  body("items.*.unitPrice").isFloat({ min: 0 }).withMessage("Item price must be zero or more"),
  body("items.*.taxRate").optional().isIn([0, 5, 12, 18, 28]).withMessage("Invalid tax rate"),
  body("items.*.discount").optional().isFloat({ min: 0 }).withMessage("Item discount cannot be negative"),
  body("items.*.ref").optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage("Invalid item reference"),
];

const invoiceValidators = [
  body("customer.name").trim().notEmpty().withMessage("Customer name is required"),
  body("customer.user").optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage("Invalid customer id"),
  body("discount").optional().isFloat({ min: 0 }).withMessage("Discount cannot be negative"),
  body("date").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Invalid invoice date"),
  ...itemValidators,
  body("payments").optional().isArray().withMessage("Payments must be a list"),
  body("payments.*.amount").optional().isFloat({ gt: 0 }).withMessage("Payment must be greater than zero"),
  body("payments.*.method").optional().isIn(PAYMENT_METHODS).withMessage("Invalid payment method"),
];

const updateValidators = [
  body("customer.name").optional().trim().notEmpty().withMessage("Customer name cannot be empty"),
  body("items").optional().isArray({ min: 1 }).withMessage("An invoice needs at least one item"),
  body("items.*.name").optional().trim().notEmpty().withMessage("Every invoice item needs a name"),
  body("items.*.unitPrice").optional().isFloat({ min: 0 }).withMessage("Item price must be zero or more"),
  body("discount").optional().isFloat({ min: 0 }).withMessage("Discount cannot be negative"),
  body("date").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Invalid invoice date"),
];

router.get("/", protect, adminOnly, getInvoices);
router.post("/", protect, adminOnly, invoiceValidators, validate, createInvoice);
router.get("/:id/pdf", protect, adminOnly, downloadInvoicePdf);
router.get("/:id", protect, adminOnly, getInvoice);
router.put("/:id", protect, adminOnly, updateValidators, validate, updateInvoice);
router.post(
  "/:id/payments",
  protect,
  adminOnly,
  [
    body("amount").isFloat({ gt: 0 }).withMessage("Payment must be greater than zero"),
    body("method").optional().isIn(PAYMENT_METHODS).withMessage("Invalid payment method"),
    body("date").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Invalid payment date"),
  ],
  validate,
  addInvoicePayment
);
router.delete("/:id/payments/:paymentId", protect, adminOnly, deleteInvoicePayment);
router.patch("/:id/cancel", protect, adminOnly, cancelInvoice);
router.delete("/:id", protect, adminOnly, deleteInvoice);

export default router;
