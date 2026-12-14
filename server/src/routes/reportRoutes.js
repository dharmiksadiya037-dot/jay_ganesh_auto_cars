import { Router } from "express";
import { getSalesReport } from "../controllers/reportController.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = Router();

router.get("/sales", protect, adminOnly, getSalesReport);

export default router;
