import { Router } from "express";
import { body } from "express-validator";
import {
  createBooking,
  getMyBookings,
  getBookings,
  updateBookingStatus,
  deleteBooking,
} from "../controllers/bookingController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.use(protect);

router.post(
  "/",
  [
    body("car").isMongoId().withMessage("A valid car is required"),
    body("fullName").trim().notEmpty().withMessage("Full name is required"),
    body("phone").trim().matches(/^[+0-9\s-]{7,15}$/).withMessage("Valid phone number is required"),
    body("email").trim().isEmail().withMessage("Valid email is required"),
    body("type").optional().isIn(["test-drive", "inquiry"]),
    body("preferredDate").optional({ checkFalsy: true }).isISO8601().withMessage("Invalid date"),
  ],
  validate,
  createBooking
);

router.get("/my", getMyBookings);

router.get("/", adminOnly, getBookings);
router.patch(
  "/:id/status",
  adminOnly,
  [body("status").isIn(["pending", "confirmed", "completed", "cancelled"])],
  validate,
  updateBookingStatus
);
router.delete("/:id", deleteBooking);

export default router;
