import { Router } from "express";
import { body } from "express-validator";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { PRODUCT_CATEGORIES } from "../models/Product.js";

const router = Router();

const productValidators = [
  body("name").trim().notEmpty().withMessage("Product name is required"),
  body("price").isFloat({ min: 0 }).withMessage("Price must be zero or more"),
  body("category").optional().isIn(PRODUCT_CATEGORIES).withMessage("Invalid product category"),
  body("taxRate").optional().isIn([0, 5, 12, 18, 28]).withMessage("Invalid tax rate"),
  body("stock").optional().isInt({ min: 0 }).withMessage("Stock cannot be negative"),
  body("trackStock").optional().isBoolean().withMessage("trackStock must be true or false"),
  body("active").optional().isBoolean().withMessage("active must be true or false"),
];

router.get("/", protect, adminOnly, getProducts);
router.post("/", protect, adminOnly, productValidators, validate, createProduct);
router.put("/:id", protect, adminOnly, productValidators, validate, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;
