import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

/** Require a valid Bearer JWT and attach the user to req.user. */
export const protect = asyncHandler(async (req, res, next) => {
  let token;
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) token = header.split(" ")[1];

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, no token provided");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(401);
    throw new Error("Not authorized, token is invalid or expired");
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error("Not authorized, user no longer exists");
  }

  req.user = user;
  next();
});

/** Require the authenticated user to be an admin. Use after protect. */
export const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    res.status(403);
    return next(new Error("Access denied: admin only"));
  }
  next();
};
