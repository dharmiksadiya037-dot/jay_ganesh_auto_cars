import { Router } from "express";
import upload from "../middleware/upload.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { uploadImages } from "../controllers/uploadController.js";

const router = Router();

router.use(protect, adminOnly);
router.post("/", upload.array("images", 8), uploadImages);

export default router;
