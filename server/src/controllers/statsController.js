import Car from "../models/Car.js";
import Booking from "../models/Booking.js";
import Contact from "../models/Contact.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import asyncHandler from "../utils/asyncHandler.js";
import { buildInventorySummary } from "../utils/inventorySummary.js";

const monthKey = (date) => `${date.getFullYear()}-${date.getMonth()}`;
const monthStart = (offset) => {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  date.setMonth(date.getMonth() + offset);
  return date;
};

/** @route GET /api/stats @access Admin */
export const getStats = asyncHandler(async (req, res) => {
  const sixMonthsAgo = monthStart(-5);

  const [
    totalCars,
    availableCars,
    soldCars,
    totalUsers,
    totalBookings,
    pendingBookings,
    newContacts,
    recentBookings,
    trendBookings,
    statusCounts,
    inventoryCars,
    transactionTotals,
  ] = await Promise.all([
    Car.countDocuments(),
    Car.countDocuments({ status: "available" }),
    Car.countDocuments({ status: "sold" }),
    User.countDocuments({ role: "customer" }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: "pending" }),
    Contact.countDocuments({ status: "new" }),
    Booking.find()
      .populate("car", "title price images")
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(5),
    Booking.find({ createdAt: { $gte: sixMonthsAgo } }).select("createdAt").lean(),
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Car.find({}).select("status price +purchasePrice +soldPrice").lean(),
    Transaction.aggregate([
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);

  const trendCounts = new Map();
  trendBookings.forEach((booking) => {
    const key = monthKey(new Date(booking.createdAt));
    trendCounts.set(key, (trendCounts.get(key) || 0) + 1);
  });

  const bookingsByMonth = Array.from({ length: 6 }, (_, index) => {
    const date = monthStart(index - 5);
    return {
      month: date.toLocaleString("en-US", { month: "short" }),
      year: date.getFullYear(),
      count: trendCounts.get(monthKey(date)) || 0,
    };
  });

  const statusBreakdown = ["pending", "confirmed", "completed", "cancelled"].map((status) => ({
    status,
    count: statusCounts.find((item) => item._id === status)?.count || 0,
  }));

  const inventory = buildInventorySummary(inventoryCars);

  const finance = { income: 0, expense: 0, net: 0, count: 0 };
  for (const row of transactionTotals) {
    finance[row._id] = row.total;
    finance.count += row.count;
  }
  finance.net = finance.income - finance.expense;

  res.json({
    totalCars,
    availableCars,
    soldCars,
    totalUsers,
    totalBookings,
    pendingBookings,
    newContacts,
    recentBookings,
    bookingsByMonth,
    statusBreakdown,
    inventory,
    finance,
  });
});
