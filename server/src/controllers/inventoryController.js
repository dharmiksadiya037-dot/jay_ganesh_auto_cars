import Car from "../models/Car.js";
import asyncHandler from "../utils/asyncHandler.js";
import { buildInventorySummary } from "../utils/inventorySummary.js";

// These paths are select:false on the schema, so admin inventory queries must opt in.
const INVENTORY_SELECT = "+stockNumber +purchasePrice +purchaseDate +vendor +soldPrice +soldDate";

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  "stock-asc": { stockNumber: 1 },
};

/** @route GET /api/inventory @access Admin */
export const getInventory = asyncHandler(async (req, res) => {
  const { search, category, brand, status, sort = "newest", page = 1, limit = 100 } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (brand) filter.brand = brand;
  if (category) filter.category = category;

  if (search) {
    const rx = new RegExp(String(search).trim(), "i");
    filter.$or = [
      { title: rx },
      { brand: rx },
      { model: rx },
      { stockNumber: rx },
      { registrationNumber: rx },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const perPage = Math.min(200, Math.max(1, Number(limit) || 100));

  const [cars, total, allCars] = await Promise.all([
    Car.find(filter)
      .select(INVENTORY_SELECT)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((pageNum - 1) * perPage)
      .limit(perPage),
    Car.countDocuments(filter),
    Car.find({}).select(INVENTORY_SELECT).lean(),
  ]);

  res.json({
    cars,
    total,
    page: pageNum,
    pages: Math.ceil(total / perPage) || 1,
    summary: buildInventorySummary(allCars),
  });
});

/** @route GET /api/inventory/:id @access Admin */
export const getInventoryCar = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id).select(INVENTORY_SELECT);
  if (!car) {
    res.status(404);
    throw new Error("Car not found");
  }
  res.json(car);
});

/** @route PATCH /api/inventory/:id @access Admin */
export const updateInventory = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id).select(INVENTORY_SELECT);
  if (!car) {
    res.status(404);
    throw new Error("Car not found");
  }

  const allowed = [
    "stockNumber",
    "purchasePrice",
    "purchaseDate",
    "vendor",
    "soldPrice",
    "soldDate",
    "status",
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      car[key] = req.body[key] === "" ? null : req.body[key];
    }
  }

  if (car.status === "sold") {
    if (!Number(car.soldPrice)) car.soldPrice = car.price;
    if (!car.soldDate) car.soldDate = new Date();
  } else {
    car.soldPrice = 0;
    car.soldDate = null;
  }

  const updated = await car.save();
  res.json(updated);
});
