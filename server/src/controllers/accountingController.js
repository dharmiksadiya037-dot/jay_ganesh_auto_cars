import Transaction from "../models/Transaction.js";
import asyncHandler from "../utils/asyncHandler.js";

const monthStart = (offset) => {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  date.setMonth(date.getMonth() + offset);
  return date;
};

const buildFilter = (query) => {
  const filter = {};

  if (query.type) filter.type = query.type;
  if (query.category) filter.category = query.category;

  if (query.search) {
    const rx = new RegExp(String(query.search).trim(), "i");
    filter.$or = [
      { description: rx },
      { reference: rx },
      { category: rx },
      { method: rx },
    ];
  }

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) {
      const from = new Date(query.from);
      if (!Number.isNaN(from.getTime())) filter.date.$gte = from;
    }
    if (query.to) {
      const end = new Date(query.to);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }
    if (!filter.date.$gte && !filter.date.$lte) delete filter.date;
  }

  return filter;
};

const SORTS = {
  newest: { date: -1, createdAt: -1 },
  oldest: { date: 1, createdAt: 1 },
  "amount-desc": { amount: -1 },
  "amount-asc": { amount: 1 },
};

/** @route GET /api/transactions @access Admin */
export const getTransactions = asyncHandler(async (req, res) => {
  const { sort = "newest", page = 1, limit = 100 } = req.query;
  const filter = buildFilter(req.query);
  const pageNum = Math.max(1, Number(page) || 1);
  const perPage = Math.min(200, Math.max(1, Number(limit) || 100));
  const sixMonthsAgo = monthStart(-5);

  const [transactions, total, summaryRows, monthlyRows, categoryRows] = await Promise.all([
    Transaction.find(filter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((pageNum - 1) * perPage)
      .limit(perPage),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { date: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$date" }, month: { $month: "$date" }, type: "$type" },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { category: "$category", type: "$type" },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      { $limit: 8 },
    ]),
  ]);

  const summary = { income: 0, expense: 0, net: 0, count: 0 };
  for (const row of summaryRows) {
    summary[row._id] = row.total;
    summary.count += row.count;
  }
  summary.net = summary.income - summary.expense;

  const monthlyMap = new Map();
  for (const row of monthlyRows) {
    const key = `${row._id.year}-${row._id.month}`;
    const entry = monthlyMap.get(key) || { income: 0, expense: 0 };
    entry[row._id.type] = row.total;
    monthlyMap.set(key, entry);
  }

  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = monthStart(index - 5);
    const entry = monthlyMap.get(`${date.getFullYear()}-${date.getMonth() + 1}`) || {};
    return {
      month: date.toLocaleString("en-US", { month: "short" }),
      year: date.getFullYear(),
      income: entry.income || 0,
      expense: entry.expense || 0,
    };
  });

  const categoryTotals = categoryRows.map((row) => ({
    category: row._id.category,
    type: row._id.type,
    total: row.total,
    count: row.count,
  }));

  res.json({
    transactions,
    page: pageNum,
    pages: Math.ceil(total / perPage) || 1,
    total,
    summary,
    monthly,
    categoryTotals,
  });
});

/** @route POST /api/transactions @access Admin */
export const createTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.create({
    ...req.body,
    date: req.body.date || undefined,
    createdBy: req.user._id,
  });
  res.status(201).json(transaction);
});

/** @route PUT /api/transactions/:id @access Admin */
export const updateTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id);
  if (!transaction) {
    res.status(404);
    throw new Error("Transaction not found");
  }

  const allowed = ["type", "category", "amount", "date", "method", "reference", "description", "car"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) transaction[key] = req.body[key] === "" ? null : req.body[key];
  }

  await transaction.save();
  res.json(transaction);
});

/** @route DELETE /api/transactions/:id @access Admin */
export const deleteTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id);
  if (!transaction) {
    res.status(404);
    throw new Error("Transaction not found");
  }

  await transaction.deleteOne();
  res.json({ message: "Transaction removed", id: req.params.id });
});
