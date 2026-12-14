import { Router } from "express";
import { getCustomers, getCustomerDetail } from "../controllers/customerController.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = Router();

router.get("/", protect, adminOnly, getCustomers);
router.get("/:key", protect, adminOnly, getCustomerDetail);

export default router;
