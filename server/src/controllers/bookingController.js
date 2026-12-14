import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendBookingEmail } from "../utils/mailer.js";

/** @route POST /api/bookings @access Private */
export const createBooking = asyncHandler(async (req, res) => {
  const { car: carId, fullName, phone, email, type, preferredDate, message } = req.body;

  const car = await Car.findById(carId);
  if (!car) {
    res.status(404);
    throw new Error("Car not found");
  }
  if (car.status === "sold") {
    res.status(400);
    throw new Error("This car is already sold");
  }

  const booking = await Booking.create({
    user: req.user._id,
    car: carId,
    fullName,
    phone,
    email,
    type,
    preferredDate: preferredDate || undefined,
    message,
  });

  // Fire-and-forget email (console fallback when SMTP is not configured)
  sendBookingEmail({ booking, car, user: req.user });

  const populated = await booking.populate("car", "title price images status");
  res.status(201).json(populated);
});

/** @route GET /api/bookings/my @access Private */
export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate("car", "title price images status brand model year")
    .sort({ createdAt: -1 });
  res.json(bookings);
});

/** @route GET /api/bookings @access Admin */
export const getBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const bookings = await Booking.find(filter)
    .populate("car", "title price images status")
    .populate("user", "name email phone")
    .sort({ createdAt: -1 });

  res.json(bookings);
});

/** @route PATCH /api/bookings/:id/status @access Admin */
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ["pending", "confirmed", "completed", "cancelled"];
  if (!allowed.includes(status)) {
    res.status(400);
    throw new Error(`Status must be one of: ${allowed.join(", ")}`);
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  booking.status = status;
  await booking.save();
  await booking.populate("car", "title price images status");
  res.json(booking);
});

/** @route DELETE /api/bookings/:id @access Owner or Admin */
export const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  const isOwner = booking.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You can only delete your own booking");
  }

  await booking.deleteOne();
  res.json({ message: "Booking removed", id: req.params.id });
});
