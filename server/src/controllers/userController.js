import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

/** @route GET /api/users @access Admin */
export const getUsers = asyncHandler(async (req, res) => {
  const search = req.query.search;
  const filter = search
    ? { $or: [{ name: new RegExp(search, "i") }, { email: new RegExp(search, "i") }] }
    : {};
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json(users);
});

/** @route PATCH /api/users/:id/role @access Admin */
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!["customer", "admin"].includes(role)) {
    res.status(400);
    throw new Error("Role must be customer or admin");
  }
  if (req.params.id === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot change your own role");
  }

  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.json(user);
});

/** @route DELETE /api/users/:id @access Admin */
export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot delete your own account");
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  await user.deleteOne();
  res.json({ message: "User removed", id: req.params.id });
});
