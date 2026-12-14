import { Router } from "express";
import { body } from "express-validator";
import { getUsers, updateUserRole, deleteUser } from "../controllers/userController.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.use(protect, adminOnly);

router.get("/", getUsers);
router.patch(
  "/:id/role",
  [body("role").isIn(["customer", "admin"]).withMessage("Invalid role")],
  validate,
  updateUserRole
);
router.delete("/:id", deleteUser);

export default router;
