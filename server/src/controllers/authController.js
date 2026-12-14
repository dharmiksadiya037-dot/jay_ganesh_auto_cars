import crypto from "crypto";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import generateToken from "../utils/generateToken.js";
import { sendPasswordResetEmail } from "../utils/mailer.js";

/** @route POST /api/auth/register @access Public */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error("An account with this email already exists");
  }

  const user = await User.create({ name, email, password, phone });
  res.status(201).json({ token: generateToken(user), user });
});

/** @route POST /api/auth/login @access Public */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  res.json({ token: generateToken(user), user });
});

/** @route GET /api/auth/me @access Private */
export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

/** @route PUT /api/auth/profile @access Private */
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.phone !== undefined) user.phone = req.body.phone;
  if (req.body.password) user.password = req.body.password;

  const updated = await user.save();
  res.json({ user: updated, token: generateToken(updated) });
});

/** @route POST /api/auth/forgot-password @access Public */
export const forgotPassword = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email });

  let devResetUrl;
  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
      .split(",")[0]
      .trim();
    const resetUrl = `${clientUrl.replace(/\/$/, "")}/reset-password/${rawToken}`;
    await sendPasswordResetEmail({ user, resetUrl });

    // Without SMTP the link cannot be delivered; expose it in dev so the flow
    // stays testable with zero setup. Never included in production.
    if (process.env.NODE_ENV !== "production" && !process.env.SMTP_HOST) {
      devResetUrl = resetUrl;
    }
  }

  res.json({
    message: "If an account exists for that email, a password reset link has been sent.",
    ...(devResetUrl ? { devResetUrl } : {}),
  });
});

/** @route POST /api/auth/reset-password/:token @access Public */
export const resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  });
  if (!user) {
    res.status(400);
    throw new Error("This reset link is invalid or has expired. Please request a new one.");
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ message: "Password updated. You can now sign in with your new password." });
});
