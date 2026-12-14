import Invoice from "../models/Invoice.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Contact from "../models/Contact.js";
import asyncHandler from "../utils/asyncHandler.js";

const emptySummary = () => ({
  totalCustomers: 0,
  activeCustomers: 0,
  repeatCustomers: 0,
  totalBilled: 0,
  totalPaid: 0,
  outstanding: 0,
  averageInvoice: 0,
});

const summarize = (customers) => {
  const summary = emptySummary();
  summary.totalCustomers = customers.length;

  let invoiceCount = 0;
  for (const customer of customers) {
    if (customer.invoiceCount > 0) summary.activeCustomers += 1;
    if (customer.invoiceCount > 1) summary.repeatCustomers += 1;
    summary.totalBilled += customer.totalBilled;
    summary.totalPaid += customer.totalPaid;
    summary.outstanding += customer.balance;
    invoiceCount += customer.invoiceCount;
  }

  summary.averageInvoice = invoiceCount
    ? Math.round(summary.totalBilled / invoiceCount)
    : 0;

  return summary;
};

/** @route GET /api/customers @access Admin */
export const getCustomers = asyncHandler(async (req, res) => {
  const { search = "", sort = "value" } = req.query;

  const [rows, users] = await Promise.all([
    Invoice.aggregate([
      { $match: { status: "issued" } },
      { $sort: { date: 1 } },
      {
        $group: {
          _id: "$customerKey",
          name: { $last: "$customer.name" },
          phone: { $last: "$customer.phone" },
          email: { $last: "$customer.email" },
          userId: { $last: "$customer.user" },
          invoiceCount: { $sum: 1 },
          totalBilled: { $sum: "$total" },
          totalPaid: { $sum: "$paidAmount" },
          balance: { $sum: "$balance" },
          firstInvoiceAt: { $min: "$date" },
          lastInvoiceAt: { $max: "$date" },
        },
      },
    ]),
    User.find({ role: "customer" }).select("name email phone createdAt").lean(),
  ]);

  const map = new Map();
  for (const row of rows) {
    map.set(row._id, {
      key: row._id,
      name: row.name || "Unnamed customer",
      phone: row.phone || "",
      email: row.email || "",
      userId: row.userId || null,
      invoiceCount: row.invoiceCount,
      totalBilled: row.totalBilled,
      totalPaid: row.totalPaid,
      balance: row.balance,
      firstInvoiceAt: row.firstInvoiceAt,
      lastInvoiceAt: row.lastInvoiceAt,
    });
  }

  for (const user of users) {
    const key = `user:${user._id}`;
    if (map.has(key)) {
      const entry = map.get(key);
      entry.userId = user._id;
      entry.name = entry.name || user.name;
      entry.phone = entry.phone || user.phone || "";
      entry.email = entry.email || user.email || "";
      continue;
    }
    map.set(key, {
      key,
      name: user.name,
      phone: user.phone || "",
      email: user.email || "",
      userId: user._id,
      invoiceCount: 0,
      totalBilled: 0,
      totalPaid: 0,
      balance: 0,
      firstInvoiceAt: null,
      lastInvoiceAt: null,
      joinedAt: user.createdAt,
    });
  }

  let customers = Array.from(map.values());

  const term = String(search).trim().toLowerCase();
  if (term) {
    customers = customers.filter((customer) =>
      [customer.name, customer.phone, customer.email, customer.key]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }

  if (sort === "name") {
    customers.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === "balance") {
    customers.sort((a, b) => b.balance - a.balance);
  } else if (sort === "recent") {
    customers.sort(
      (a, b) => new Date(b.lastInvoiceAt || 0).getTime() - new Date(a.lastInvoiceAt || 0).getTime()
    );
  } else {
    customers.sort((a, b) => b.totalBilled - a.totalBilled);
  }

  res.json({
    customers,
    total: customers.length,
    summary: summarize(customers),
  });
});

/** @route GET /api/customers/:key @access Admin */
export const getCustomerDetail = asyncHandler(async (req, res) => {
  const key = String(req.params.key || "");

  const invoiceFilter = { customerKey: key };
  if (!key.startsWith("user:")) invoiceFilter.status = "issued";

  const invoices = await Invoice.find(invoiceFilter).sort({ date: -1 });

  let user = null;
  if (key.startsWith("user:")) {
    user = await User.findById(key.slice(5)).select("name email phone role createdAt");
  }

  const latest = invoices[0];
  const customer = {
    key,
    name: user?.name || latest?.customer?.name || "Customer",
    phone: user?.phone || latest?.customer?.phone || "",
    email: user?.email || latest?.customer?.email || "",
    address: latest?.customer?.address || "",
    gstin: latest?.customer?.gstin || "",
    userId: user?._id || latest?.customer?.user || null,
  };

  const summary = {
    invoiceCount: invoices.filter((invoice) => invoice.status === "issued").length,
    cancelled: invoices.filter((invoice) => invoice.status === "cancelled").length,
    totalBilled: 0,
    totalPaid: 0,
    outstanding: 0,
    tax: 0,
  };

  for (const invoice of invoices) {
    if (invoice.status !== "issued") continue;
    summary.totalBilled += invoice.total;
    summary.totalPaid += invoice.paidAmount;
    summary.outstanding += invoice.balance;
    summary.tax += invoice.taxTotal;
  }

  const or = [];
  if (customer.userId) or.push({ user: customer.userId });
  if (customer.phone) or.push({ phone: customer.phone });
  if (customer.email) or.push({ email: customer.email });

  const [bookings, enquiries] = await Promise.all([
    or.length
      ? Booking.find({ $or: or }).sort({ createdAt: -1 }).limit(20).populate("car", "title brand price images")
      : [],
    or.length ? Contact.find({ $or: or }).sort({ createdAt: -1 }).limit(20) : [],
  ]);

  res.json({
    customer,
    summary,
    invoices,
    bookings,
    enquiries,
  });
});
