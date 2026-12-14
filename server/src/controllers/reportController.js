import Invoice from "../models/Invoice.js";
import asyncHandler from "../utils/asyncHandler.js";

const startOfDay = (date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const endOfDay = (date) => {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
};

const parseDate = (value, fallback) => {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date;
};

/** @route GET /api/reports/sales @access Admin */
export const getSalesReport = asyncHandler(async (req, res) => {
  const now = new Date();
  const from = startOfDay(parseDate(req.query.from, new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000)));
  const to = endOfDay(parseDate(req.query.to, now));

  if (from > to) {
    res.status(400);
    throw new Error("Start date cannot be after the end date");
  }

  const invoiceFilter = { status: "issued", date: { $gte: from, $lte: to } };

  const [totals, dailyRows, paymentRows, categoryRows, topCustomerRows, statusRows] =
    await Promise.all([
      Invoice.aggregate([
        { $match: invoiceFilter },
        {
          $group: {
            _id: null,
            invoiceCount: { $sum: 1 },
            revenue: { $sum: "$total" },
            outstanding: { $sum: "$balance" },
            tax: { $sum: "$taxTotal" },
            discount: { $sum: "$discountTotal" },
          },
        },
      ]),
      Invoice.aggregate([
        { $match: invoiceFilter },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$date", timezone: "Asia/Kolkata" },
            },
            revenue: { $sum: "$total" },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Invoice.aggregate([
        { $match: { status: "issued" } },
        { $unwind: "$payments" },
        { $match: { "payments.date": { $gte: from, $lte: to } } },
        {
          $group: {
            _id: "$payments.method",
            total: { $sum: "$payments.amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Invoice.aggregate([
        { $match: invoiceFilter },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.kind",
            total: { $sum: "$items.lineTotal" },
            quantity: { $sum: "$items.quantity" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Invoice.aggregate([
        { $match: invoiceFilter },
        {
          $group: {
            _id: "$customerKey",
            name: { $last: "$customer.name" },
            phone: { $last: "$customer.phone" },
            total: { $sum: "$total" },
            count: { $sum: 1 },
            balance: { $sum: "$balance" },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 8 },
      ]),
      Invoice.aggregate([
        { $match: { date: { $gte: from, $lte: to } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

  const row = totals[0] || {};
  const summary = {
    invoiceCount: row.invoiceCount || 0,
    revenue: row.revenue || 0,
    outstanding: row.outstanding || 0,
    tax: row.tax || 0,
    discount: row.discount || 0,
    collected: paymentRows.reduce((sum, payment) => sum + payment.total, 0),
    averageInvoice: row.invoiceCount ? Math.round(row.revenue / row.invoiceCount) : 0,
  };

  // Fill every day in the range so the chart has a continuous axis.
  const dailyMap = new Map(dailyRows.map((day) => [day._id, day]));
  const daily = [];
  const cursor = new Date(from);
  while (cursor <= to && daily.length < 400) {
    const key = cursor.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const match = dailyMap.get(key);
    daily.push({
      date: key,
      revenue: match?.revenue || 0,
      count: match?.count || 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  res.json({
    range: { from, to },
    summary,
    daily,
    paymentMethods: paymentRows.map((payment) => ({
      method: payment._id || "Other",
      total: payment.total,
      count: payment.count,
    })),
    categories: categoryRows.map((category) => ({
      kind: category._id || "custom",
      total: category.total,
      quantity: category.quantity,
      count: category.count,
    })),
    topCustomers: topCustomerRows.map((customer) => ({
      key: customer._id,
      name: customer.name || "Customer",
      phone: customer.phone || "",
      total: customer.total,
      count: customer.count,
      balance: customer.balance,
    })),
    statuses: statusRows.map((status) => ({ status: status._id, count: status.count })),
  });
});
