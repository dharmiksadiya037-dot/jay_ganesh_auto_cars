import { Router } from "express";
import { body } from "express-validator";
import {
  createContact,
  getContacts,
  updateContactStatus,
  deleteContact,
} from "../controllers/contactController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.post(
  "/",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").trim().isEmail().withMessage("Valid email is required"),
    body("category").optional().trim().isLength({ max: 40 }),
    body("company").optional().trim().isLength({ max: 100 }),
    body("budget").optional().isFloat({ min: 0 }),
    body("source").optional().isIn(["contact", "home-lead", "sell-car"]),
    body("subject").trim().notEmpty().withMessage("Subject is required"),
    body("message").trim().notEmpty().withMessage("Message is required"),
  ],
  validate,
  createContact
);

// Admin-only manual enquiry entry
router.post(
  "/admin",
  protect,
  adminOnly,
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").trim().isEmail().withMessage("Valid email is required"),
    body("category").optional().trim().isLength({ max: 40 }),
    body("company").optional().trim().isLength({ max: 100 }),
    body("budget").optional().isFloat({ min: 0 }),
    body("source").optional().isIn(["manual"]),
    body("status").optional().isIn(["new", "read", "resolved"]),
    body("subject").trim().notEmpty().withMessage("Subject is required"),
    body("message").trim().notEmpty().withMessage("Message is required"),
  ],
  validate,
  createContact
);

router.get("/", protect, adminOnly, getContacts);
router.patch(
  "/:id/status",
  protect,
  adminOnly,
  [body("status").isIn(["new", "read", "resolved"])],
  validate,
  updateContactStatus
);
router.delete("/:id", protect, adminOnly, deleteContact);

export default router;
