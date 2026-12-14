import { Router } from "express";
import { body } from "express-validator";
import { getTransactions, createTransaction, updateTransaction, deleteTransaction } from "../controllers/accountingController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { TRANSACTION_TYPES, TRANSACTION_CATEGORIES, PAYMENT_METHODS } from "../models/Transaction.js";

const router = Router();

const transactionValidators = [
  body("type").isIn(TRANSACTION_TYPES).withMessage("Invalid transaction type"),
  body("category").isIn(TRANSACTION_CATEGORIES).withMessage("Invalid category"),
  body("amount").isFloat({ gt: 0 }).withMessage("Amount must be greater than zero"),
  body("date").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Invalid date"),
  body("method").optional().isIn(PAYMENT_METHODS).withMessage("Invalid payment method"),
  body("car").optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage("Invalid car id"),
];

router.get("/", protect, adminOnly, getTransactions);
router.post("/", protect, adminOnly, transactionValidators, validate, createTransaction);
router.put("/:id", protect, adminOnly, transactionValidators, validate, updateTransaction);
router.delete("/:id", protect, adminOnly, deleteTransaction);

export default router;
