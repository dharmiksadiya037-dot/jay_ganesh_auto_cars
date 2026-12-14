import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  "name-asc": { name: 1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
};

/** @route GET /api/products @access Admin */
export const getProducts = asyncHandler(async (req, res) => {
  const { search, category, active, sort = "name-asc", page = 1, limit = 200 } = req.query;
  const filter = {};

  if (category) filter.category = category;
  if (active === "true") filter.active = true;
  if (active === "false") filter.active = false;

  if (search) {
    const rx = new RegExp(String(search).trim(), "i");
    filter.$or = [{ name: rx }, { sku: rx }, { category: rx }, { description: rx }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const perPage = Math.min(300, Math.max(1, Number(limit) || 200));

  const [products, total, summaryRows] = await Promise.all([
    Product.find(filter)
      .sort(SORTS[sort] || SORTS["name-asc"])
      .skip((pageNum - 1) * perPage)
      .limit(perPage),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          products: { $sum: 1 },
          stockValue: { $sum: { $multiply: ["$price", "$stock"] } },
          lowStock: {
            $sum: {
              $cond: [{ $and: ["$trackStock", { $lte: ["$stock", 5] }] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const row = summaryRows[0] || {};
  res.json({
    products,
    total,
    page: pageNum,
    pages: Math.ceil(total / perPage) || 1,
    summary: {
      products: row.products || 0,
      stockValue: row.stockValue || 0,
      lowStock: row.lowStock || 0,
    },
  });
});

/** @route POST /api/products @access Admin */
export const createProduct = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (!payload.sku) delete payload.sku;
  const product = await Product.create(payload);
  res.status(201).json(product);
});

/** @route PUT /api/products/:id @access Admin */
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const allowed = [
    "name",
    "sku",
    "category",
    "price",
    "taxRate",
    "stock",
    "trackStock",
    "unit",
    "description",
    "active",
  ];

  for (const key of allowed) {
    if (req.body[key] === undefined) continue;
    if (key === "sku" && !req.body.sku) {
      product.sku = undefined;
      continue;
    }
    product[key] = req.body[key];
  }

  const updated = await product.save();
  res.json(updated);
});

/** @route DELETE /api/products/:id @access Admin */
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  await product.deleteOne();
  res.json({ message: "Product removed", id: req.params.id });
});
