import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import app from "./app.js";
import User from "./models/User.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret_at_least_32_characters_long_123";

const TEST_URI = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/jayganesh_autocars_test";

let server;
let base;
let adminToken;
let customerToken;
let customerId;
let carId;
let bookingId;

const request = async (path, { method = "GET", token, body } = {}) => {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { res, data };
};

before(async () => {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();

  await User.create({
    name: "Test Admin",
    email: "admin@test.com",
    password: "Admin@123",
    role: "admin",
  });

  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test("health endpoint reports database state", async () => {
  const { res, data } = await request("/health");
  assert.equal(res.status, 200);
  assert.equal(data.status, "ok");
  assert.equal(data.database, "connected");
});

test("registers a customer and rejects a duplicate email", async () => {
  const payload = {
    name: "Test Customer",
    email: "customer@test.com",
    password: "Customer@123",
    phone: "+91 98765 43210",
  };

  const first = await request("/auth/register", { method: "POST", body: payload });
  assert.equal(first.res.status, 201);
  assert.ok(first.data.token);
  assert.equal(first.data.user.role, "customer");

  const duplicate = await request("/auth/register", { method: "POST", body: payload });
  assert.equal(duplicate.res.status, 400);
});

test("logs in, rejects bad passwords and returns the current user", async () => {
  const bad = await request("/auth/login", {
    method: "POST",
    body: { email: "customer@test.com", password: "wrong-password" },
  });
  assert.equal(bad.res.status, 401);

  const login = await request("/auth/login", {
    method: "POST",
    body: { email: "customer@test.com", password: "Customer@123" },
  });
  assert.equal(login.res.status, 200);
  customerToken = login.data.token;
  customerId = login.data.user._id;

  const me = await request("/auth/me", { token: customerToken });
  assert.equal(me.res.status, 200);
  assert.equal(me.data.user.email, "customer@test.com");
});

test("password reset issues a one-time token and updates the password", async () => {
  const forgot = await request("/auth/forgot-password", {
    method: "POST",
    body: { email: "customer@test.com" },
  });
  assert.equal(forgot.res.status, 200);
  assert.ok(forgot.data.devResetUrl, "dev reset link should be present without SMTP");

  const token = forgot.data.devResetUrl.split("/reset-password/")[1];
  assert.ok(token);

  const weak = await request(`/auth/reset-password/${token}`, {
    method: "POST",
    body: { password: "123" },
  });
  assert.equal(weak.res.status, 400);

  const reset = await request(`/auth/reset-password/${token}`, {
    method: "POST",
    body: { password: "NewPass@123" },
  });
  assert.equal(reset.res.status, 200);

  const login = await request("/auth/login", {
    method: "POST",
    body: { email: "customer@test.com", password: "NewPass@123" },
  });
  assert.equal(login.res.status, 200);
  customerToken = login.data.token;
  customerId = login.data.user._id;

  const reused = await request(`/auth/reset-password/${token}`, {
    method: "POST",
    body: { password: "Another@123" },
  });
  assert.equal(reused.res.status, 400);

  const unknown = await request("/auth/forgot-password", {
    method: "POST",
    body: { email: "nobody@test.com" },
  });
  assert.equal(unknown.res.status, 200);
  assert.equal(unknown.data.devResetUrl, undefined);
});

test("rejects admin-only car creation without a token", async () => {
  const { res } = await request("/cars", {
    method: "POST",
    body: { title: "No auth", brand: "X", model: "Y", year: 2022, price: 100000 },
  });
  assert.equal(res.status, 401);
});

test("admin can create, read, update and filter cars", async () => {
  const admin = await request("/auth/login", {
    method: "POST",
    body: { email: "admin@test.com", password: "Admin@123" },
  });
  assert.equal(admin.res.status, 200);
  adminToken = admin.data.token;

  const created = await request("/cars", {
    method: "POST",
    token: adminToken,
    body: {
      title: "Test Swift VXi",
      brand: "Maruti Suzuki",
      category: "Hatchback",
      model: "Swift",
      year: 2022,
      price: 650000,
      condition: "Used",
      fuelType: "Petrol",
      transmission: "Manual",
      kmDriven: 21000,
      images: ["https://example.com/swift.jpg"],
      features: ["AC", "Airbags"],
    },
  });
  assert.equal(created.res.status, 201);
  carId = created.data._id;
  assert.equal(created.data.category, "Hatchback");

  const list = await request("/cars?search=Swift&minPrice=500000&maxPrice=700000");
  assert.equal(list.res.status, 200);
  assert.ok(list.data.total >= 1);
  assert.equal(list.data.cars[0].title, "Test Swift VXi");

  const categoryList = await request("/cars?category=Hatchback&brand=Maruti%20Suzuki");
  assert.equal(categoryList.res.status, 200);
  assert.ok(categoryList.data.total >= 1);
  assert.ok(categoryList.data.cars.every((car) => car.category === "Hatchback"));

  const one = await request(`/cars/${carId}`);
  assert.equal(one.res.status, 200);
  assert.equal(one.data.brand, "Maruti Suzuki");

  const updated = await request(`/cars/${carId}`, {
    method: "PUT",
    token: adminToken,
    body: {
      title: "Test Swift VXi",
      brand: "Maruti Suzuki",
      category: "Hatchback",
      model: "Swift",
      year: 2022,
      price: 625000,
      condition: "Used",
      fuelType: "Petrol",
      transmission: "Manual",
    },
  });
  assert.equal(updated.res.status, 200);
  assert.equal(updated.data.price, 625000);

  const meta = await request("/cars/filters/meta");
  assert.equal(meta.res.status, 200);
  assert.ok(meta.data.brands.includes("Maruti Suzuki"));
  assert.ok(meta.data.categories.includes("Hatchback"));
  assert.ok(meta.data.categoryStats.some((item) => item.name === "Hatchback" && item.count >= 1));
  assert.ok(meta.data.companyStats.some((item) => item.name === "Maruti Suzuki" && item.count >= 1));
});

test("customer can book a test drive and admin can manage it", async () => {
  const created = await request("/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      car: carId,
      fullName: "Test Customer",
      phone: "+91 98765 43210",
      email: "customer@test.com",
      type: "test-drive",
      message: "Weekend slot please",
    },
  });
  assert.equal(created.res.status, 201);
  assert.equal(created.data.status, "pending");
  bookingId = created.data._id;

  const mine = await request("/bookings/my", { token: customerToken });
  assert.equal(mine.res.status, 200);
  assert.equal(mine.data.length, 1);

  const all = await request("/bookings", { token: adminToken });
  assert.equal(all.res.status, 200);
  assert.ok(all.data.length >= 1);

  const changed = await request(`/bookings/${bookingId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "confirmed" },
  });
  assert.equal(changed.res.status, 200);
  assert.equal(changed.data.status, "confirmed");

  const forbidden = await request("/bookings", { token: customerToken });
  assert.equal(forbidden.res.status, 403);
});

test("contact enquiries can be submitted and resolved", async () => {
  const created = await request("/contact", {
    method: "POST",
    body: {
      name: "Test Visitor",
      email: "visitor@test.com",
      phone: "9876543210",
      subject: "Finance query",
      message: "What is the EMI for the Swift?",
    },
  });
  assert.equal(created.res.status, 201);

  const sellCar = await request("/contact", {
    method: "POST",
    body: {
      name: "Test Seller",
      email: "seller@test.com",
      phone: "9812345678",
      category: "Sell my car",
      company: "Maruti Suzuki Swift",
      budget: 450000,
      source: "sell-car",
      subject: "Sell my car: Maruti Suzuki Swift (2020)",
      message: "Year: 2020\nKilometres driven: 45000\nCondition: Good",
    },
  });
  assert.equal(sellCar.res.status, 201);
  assert.equal(sellCar.data.contact.source, "sell-car");
  assert.equal(sellCar.data.contact.category, "Sell my car");

  const manualBlocked = await request("/contact/admin", {
    method: "POST",
    body: {
      name: "Walk-in Customer",
      email: "walkin@test.com",
      subject: "Manual enquiry",
      message: "Walk-in enquiry",
      source: "manual",
    },
  });
  assert.equal(manualBlocked.res.status, 401);

  const manual = await request("/contact/admin", {
    method: "POST",
    token: adminToken,
    body: {
      name: "Walk-in Customer",
      email: "walkin@test.com",
      phone: "9000000000",
      subject: "Manual enquiry",
      message: "Walk-in enquiry for an SUV",
      category: "SUV",
      company: "Tata",
      budget: 1200000,
      source: "manual",
      status: "read",
    },
  });
  assert.equal(manual.res.status, 201);
  assert.equal(manual.data.contact.source, "manual");
  assert.equal(manual.data.contact.status, "read");
  assert.equal(manual.data.contact.budget, 1200000);

  const list = await request("/contact", { token: adminToken });
  assert.equal(list.res.status, 200);
  assert.equal(list.data.length, 3);
  const contactId = list.data.find((item) => item.name === "Test Visitor")._id;
  const manualId = list.data.find((item) => item.name === "Walk-in Customer")._id;
  const sellerId = list.data.find((item) => item.name === "Test Seller")._id;

  const resolved = await request(`/contact/${contactId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "resolved" },
  });
  assert.equal(resolved.res.status, 200);
  assert.equal(resolved.data.status, "resolved");

  const removed = await request(`/contact/${contactId}`, { method: "DELETE", token: adminToken });
  assert.equal(removed.res.status, 200);

  const removedManual = await request(`/contact/${manualId}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(removedManual.res.status, 200);

  const removedSeller = await request(`/contact/${sellerId}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(removedSeller.res.status, 200);
});

test("admin stats reflect cars, bookings and customers", async () => {
  const { res, data } = await request("/stats", { token: adminToken });
  assert.equal(res.status, 200);
  assert.ok(data.totalCars >= 1);
  assert.ok(data.totalBookings >= 1);
  assert.ok(data.totalUsers >= 1);
  assert.equal(data.bookingsByMonth.length, 6);
  assert.ok(Array.isArray(data.statusBreakdown));
  assert.ok(data.statusBreakdown.some((item) => item.status === "confirmed" && item.count >= 1));
  assert.equal(typeof data.inventory.investment, "number");
  assert.ok(data.inventory.total >= 1);
  assert.equal(typeof data.finance.income, "number");
  assert.equal(data.finance.net, data.finance.income - data.finance.expense);
});

test("admin can promote and demote a user", async () => {
  const promoted = await request(`/users/${customerId}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "admin" },
  });
  assert.equal(promoted.res.status, 200);
  assert.equal(promoted.data.role, "admin");

  const statsAsPromoted = await request("/stats", { token: customerToken });
  assert.equal(statsAsPromoted.res.status, 200);

  const demoted = await request(`/users/${customerId}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "customer" },
  });
  assert.equal(demoted.res.status, 200);

  const statsAsCustomer = await request("/stats", { token: customerToken });
  assert.equal(statsAsCustomer.res.status, 403);
});

test("inventory module hides stock costs publicly and lets admins manage stock", async () => {
  const publicCar = await request(`/cars/${carId}`);
  assert.equal(publicCar.res.status, 200);
  assert.equal(publicCar.data.purchasePrice, undefined);
  assert.equal(publicCar.data.stockNumber, undefined);

  const blocked = await request("/inventory", { token: customerToken });
  assert.equal(blocked.res.status, 403);

  const list = await request("/inventory", { token: adminToken });
  assert.equal(list.res.status, 200);
  assert.equal(list.data.summary.total, 1);
  assert.ok(list.data.cars.some((car) => car._id === carId));

  const today = new Date().toISOString().slice(0, 10);
  const updated = await request(`/inventory/${carId}`, {
    method: "PATCH",
    token: adminToken,
    body: {
      stockNumber: "JG-TEST-01",
      purchasePrice: 550000,
      purchaseDate: today,
      vendor: "Test vendor",
      status: "sold",
      soldPrice: 640000,
      soldDate: today,
    },
  });
  assert.equal(updated.res.status, 200);
  assert.equal(updated.data.stockNumber, "JG-TEST-01");
  assert.equal(updated.data.purchasePrice, 550000);
  assert.equal(updated.data.status, "sold");
  assert.equal(updated.data.soldPrice, 640000);

  const summary = await request("/inventory", { token: adminToken });
  assert.equal(summary.data.summary.sold, 1);
  assert.equal(summary.data.summary.realisedProfit, 90000);

  const restored = await request(`/inventory/${carId}`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "available" },
  });
  assert.equal(restored.res.status, 200);
  assert.equal(restored.data.status, "available");
  assert.equal(restored.data.soldPrice, 0);
});

test("accounting module tracks income, expenses and summaries", async () => {
  const blocked = await request("/transactions", { token: customerToken });
  assert.equal(blocked.res.status, 403);

  const today = new Date().toISOString().slice(0, 10);
  const expense = await request("/transactions", {
    method: "POST",
    token: adminToken,
    body: {
      type: "expense",
      category: "Rent",
      amount: 25000,
      date: today,
      method: "UPI",
      description: "Test showroom rent",
    },
  });
  assert.equal(expense.res.status, 201);

  const income = await request("/transactions", {
    method: "POST",
    token: adminToken,
    body: {
      type: "income",
      category: "Car sale",
      amount: 650000,
      date: today,
      method: "Bank transfer",
      description: "Test car sale",
    },
  });
  assert.equal(income.res.status, 201);

  const list = await request("/transactions", { token: adminToken });
  assert.equal(list.res.status, 200);
  assert.equal(list.data.summary.income, 650000);
  assert.equal(list.data.summary.expense, 25000);
  assert.equal(list.data.summary.net, 625000);
  assert.equal(list.data.summary.count, 2);
  assert.equal(list.data.monthly.length, 6);
  assert.ok(list.data.categoryTotals.length >= 2);

  const filtered = await request("/transactions?type=expense", { token: adminToken });
  assert.equal(filtered.data.summary.expense, 25000);
  assert.equal(filtered.data.summary.income, 0);

  const updated = await request(`/transactions/${expense.data._id}`, {
    method: "PUT",
    token: adminToken,
    body: {
      type: "expense",
      category: "Utilities",
      amount: 30000,
      date: today,
      method: "Cash",
      description: "Updated showroom utility bill",
    },
  });
  assert.equal(updated.res.status, 200);
  assert.equal(updated.data.amount, 30000);
  assert.equal(updated.data.category, "Utilities");

  const afterUpdate = await request("/transactions", { token: adminToken });
  assert.equal(afterUpdate.data.summary.expense, 30000);
  assert.equal(afterUpdate.data.summary.net, 620000);

  const removedExpense = await request(`/transactions/${expense.data._id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(removedExpense.res.status, 200);

  const removedIncome = await request(`/transactions/${income.data._id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(removedIncome.res.status, 200);
});

test("billing module creates customer-wise invoices, payments and reports", async () => {
  const blocked = await request("/invoices", { token: customerToken });
  assert.equal(blocked.res.status, 403);

  const product = await request("/products", {
    method: "POST",
    token: adminToken,
    body: {
      name: "Premium seat cover",
      sku: "ACC-SEAT-01",
      category: "Accessory",
      price: 2500,
      taxRate: 18,
      stock: 10,
      trackStock: true,
    },
  });
  assert.equal(product.res.status, 201);
  const productId = product.data._id;

  const invoice = await request("/invoices", {
    method: "POST",
    token: adminToken,
    body: {
      customer: {
        user: customerId,
        name: "Test Customer",
        phone: "+91 98765 43210",
        email: "customer@test.com",
      },
      items: [
        {
          kind: "product",
          ref: productId,
          name: "Premium seat cover",
          quantity: 2,
          unitPrice: 2500,
          taxRate: 18,
        },
      ],
      payments: [{ amount: 3000, method: "Cash" }],
      salesperson: "Test Admin",
    },
  });
  assert.equal(invoice.res.status, 201);
  assert.match(invoice.data.invoiceNumber, /^INV-\d{4}-\d{4}$/);
  assert.equal(invoice.data.subtotal, 5000);
  assert.equal(invoice.data.taxTotal, 900);
  assert.equal(invoice.data.total, 5900);
  assert.equal(invoice.data.paidAmount, 3000);
  assert.equal(invoice.data.balance, 2900);
  assert.equal(invoice.data.paymentStatus, "partial");
  const invoiceId = invoice.data._id;

  const pdfResponse = await fetch(`${base}/invoices/${invoiceId}/pdf`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(pdfResponse.status, 200);
  assert.match(pdfResponse.headers.get("content-type") || "", /application\/pdf/);
  assert.match(pdfResponse.headers.get("content-disposition") || "", /\.pdf"/);
  const pdfBuffer = Buffer.from(await pdfResponse.arrayBuffer());
  assert.equal(pdfBuffer.subarray(0, 5).toString(), "%PDF-");
  assert.ok(pdfBuffer.length > 1500, "PDF should contain a rendered invoice");

  const productsAfter = await request(`/products?search=seat%20cover`, { token: adminToken });
  assert.equal(productsAfter.data.products[0].stock, 8);

  const balancePaid = await request(`/invoices/${invoiceId}/payments`, {
    method: "POST",
    token: adminToken,
    body: { amount: 2900, method: "UPI" },
  });
  assert.equal(balancePaid.res.status, 201);
  assert.equal(balancePaid.data.paymentStatus, "paid");
  assert.equal(balancePaid.data.balance, 0);

  const ledger = await request("/transactions", { token: adminToken });
  assert.equal(ledger.data.summary.income, 5900);

  const list = await request("/invoices?search=Test%20Customer", { token: adminToken });
  assert.equal(list.res.status, 200);
  assert.equal(list.data.total, 1);
  assert.equal(list.data.summary.totalBilled, 5900);
  assert.equal(list.data.summary.collected, 5900);
  assert.equal(list.data.summary.outstanding, 0);

  const customers = await request("/customers?search=Test%20Customer", { token: adminToken });
  assert.equal(customers.res.status, 200);
  assert.ok(customers.data.customers.length >= 1);
  const entry = customers.data.customers.find((row) => row.totalBilled === 5900);
  assert.ok(entry);
  assert.equal(entry.invoiceCount, 1);
  assert.equal(entry.key, `user:${customerId}`);

  const detail = await request(`/customers/${encodeURIComponent(entry.key)}`, { token: adminToken });
  assert.equal(detail.res.status, 200);
  assert.equal(detail.data.invoices.length, 1);
  assert.equal(detail.data.summary.totalBilled, 5900);
  assert.ok(detail.data.bookings.length >= 1);

  const report = await request("/reports/sales", { token: adminToken });
  assert.equal(report.res.status, 200);
  assert.equal(report.data.summary.invoiceCount, 1);
  assert.equal(report.data.summary.revenue, 5900);
  assert.equal(report.data.summary.collected, 5900);
  assert.ok(report.data.daily.length >= 1);
  const cashOrUpi = report.data.paymentMethods.reduce((sum, row) => sum + row.total, 0);
  assert.equal(cashOrUpi, 5900);

  const carInvoice = await request("/invoices", {
    method: "POST",
    token: adminToken,
    body: {
      customer: { name: "Walk-in Buyer", phone: "9000011111" },
      items: [
        {
          kind: "car",
          ref: carId,
          name: "Test Swift VXi",
          quantity: 1,
          unitPrice: 625000,
          taxRate: 0,
        },
      ],
      payments: [{ amount: 625000, method: "Bank transfer" }],
    },
  });
  assert.equal(carInvoice.res.status, 201);
  assert.equal(carInvoice.data.total, 625000);
  assert.equal(carInvoice.data.paymentStatus, "paid");

  const soldCar = await request(`/inventory/${carId}`, { token: adminToken });
  assert.equal(soldCar.data.status, "sold");
  assert.equal(soldCar.data.soldPrice, 625000);

  const cancelled = await request("/invoices", {
    method: "POST",
    token: adminToken,
    body: {
      customer: { name: "Quote Customer", phone: "9000022222" },
      items: [{ kind: "service", name: "Detailing quote", quantity: 1, unitPrice: 1500, taxRate: 18 }],
    },
  });
  assert.equal(cancelled.res.status, 201);
  const cancelResult = await request(`/invoices/${cancelled.data._id}/cancel`, {
    method: "PATCH",
    token: adminToken,
  });
  assert.equal(cancelResult.res.status, 200);
  assert.equal(cancelResult.data.status, "cancelled");

  const removedCarInvoice = await request(`/invoices/${carInvoice.data._id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(removedCarInvoice.res.status, 200);

  const restoredCar = await request(`/inventory/${carId}`, { token: adminToken });
  assert.equal(restoredCar.data.status, "available");

  const removedInvoice = await request(`/invoices/${invoiceId}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(removedInvoice.res.status, 200);

  const stockRestored = await request(`/products?search=seat%20cover`, { token: adminToken });
  assert.equal(stockRestored.data.products[0].stock, 10);

  const emptyLedger = await request("/transactions", { token: adminToken });
  assert.equal(emptyLedger.data.summary.income, 0);

  const removedProduct = await request(`/products/${productId}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(removedProduct.res.status, 200);
});

test("customer can cancel a booking and admin can delete the car", async () => {
  const removedBooking = await request(`/bookings/${bookingId}`, {
    method: "DELETE",
    token: customerToken,
  });
  assert.equal(removedBooking.res.status, 200);

  const removedCar = await request(`/cars/${carId}`, { method: "DELETE", token: adminToken });
  assert.equal(removedCar.res.status, 200);

  const missing = await request(`/cars/${carId}`);
  assert.equal(missing.res.status, 404);
});
