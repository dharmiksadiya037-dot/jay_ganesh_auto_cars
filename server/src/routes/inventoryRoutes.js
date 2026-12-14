import { Router } from "express";
import { body } from "express-validator";
import { getInventory, getInventoryCar, updateInventory } from "../controllers/inventoryController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

const inventoryValidators = [
  body("status").optional().isIn(["available", "reserved", "sold"]).withMessage("Invalid stock status"),
  body("purchasePrice").optional({ nullable: true, checkFalsy: true }).isFloat({ min: 0 }),
  body("soldPrice").optional({ nullable: true, checkFalsy: true }).isFloat({ min: 0 }),
  body("purchaseDate").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Invalid purchase date"),
  body("soldDate").optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage("Invalid sold date"),
  body("stockNumber").optional({ nullable: true }).trim().isLength({ max: 40 }),
  body("vendor").optional({ nullable: true }).trim().isLength({ max: 120 }),
];

router.get("/", protect, adminOnly, getInventory);
router.get("/:id", protect, adminOnly, getInventoryCar);
router.patch("/:id", protect, adminOnly, inventoryValidators, validate, updateInventory);

export default router;
