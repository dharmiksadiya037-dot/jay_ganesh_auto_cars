import { Router } from "express";
import { body } from "express-validator";
import {
  getCars,
  getFilterMeta,
  getCarById,
  createCar,
  updateCar,
  deleteCar,
} from "../controllers/carController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { CAR_CATEGORIES } from "../config/carOptions.js";

const router = Router();

const carValidators = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  body("brand").trim().notEmpty().withMessage("Brand is required"),
  body("category").optional().isIn(CAR_CATEGORIES).withMessage("Invalid car category"),
  body("model").trim().notEmpty().withMessage("Model is required"),
  body("year").isInt({ min: 1980, max: new Date().getFullYear() + 1 }).withMessage("Valid year is required"),
  body("price").isFloat({ min: 0 }).withMessage("Valid price is required"),
  body("condition").optional().isIn(["New", "Used"]),
  body("fuelType").optional().isIn(["Petrol", "Diesel", "CNG", "Electric", "Hybrid"]),
  body("transmission").optional().isIn(["Manual", "Automatic"]),
  body("status").optional().isIn(["available", "reserved", "sold"]),
  body("images").optional().isArray(),
  body("features").optional().isArray(),
  // Internal inventory fields (admin-only, hidden from public car queries).
  body("stockNumber").optional({ nullable: true }).trim().isLength({ max: 40 }),
  body("vendor").optional({ nullable: true }).trim().isLength({ max: 120 }),
  body("purchasePrice").optional({ nullable: true, checkFalsy: true }).isFloat({ min: 0 }),
  body("soldPrice").optional({ nullable: true, checkFalsy: true }).isFloat({ min: 0 }),
  body("purchaseDate").optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body("soldDate").optional({ nullable: true, checkFalsy: true }).isISO8601(),
];

// Public
router.get("/", getCars);
router.get("/filters/meta", getFilterMeta);
router.get("/:id", getCarById);

// Admin
router.post("/", protect, adminOnly, carValidators, validate, createCar);
router.put("/:id", protect, adminOnly, carValidators, validate, updateCar);
router.delete("/:id", protect, adminOnly, deleteCar);

export default router;
