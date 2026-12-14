import Car from "../models/Car.js";
import { DEFAULT_CAR_CATEGORY } from "../config/carOptions.js";
import asyncHandler from "../utils/asyncHandler.js";

const SORTS = {
  newest: { createdAt: -1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  "year-desc": { year: -1 },
  "km-asc": { kmDriven: 1 },
};

/** @route GET /api/cars @access Public */
export const getCars = asyncHandler(async (req, res) => {
  const {
    search,
    brand,
    category,
    fuelType,
    condition,
    transmission,
    status,
    minPrice,
    maxPrice,
    featured,
    sort = "newest",
    page = 1,
    limit = 9,
  } = req.query;

  const filter = {};

  if (search) {
    const rx = new RegExp(search.trim(), "i");
    filter.$or = [{ title: rx }, { brand: rx }, { category: rx }, { model: rx }, { description: rx }];
  }
  if (brand) filter.brand = { $in: String(brand).split(",").map((b) => b.trim()).filter(Boolean) };
  if (category) {
    const requestedCategories = String(category)
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const categoryMatches = [{ category: { $in: requestedCategories } }];

    // Older inventory rows may not have a category stored yet. The model's
    // default is SUV, so treat those rows as SUV until they are backfilled.
    if (requestedCategories.includes(DEFAULT_CAR_CATEGORY)) {
      categoryMatches.push(
        { category: { $exists: false } },
        { category: null },
        { category: "" }
      );
    }

    filter.$and = [{ $or: categoryMatches }];
  }
  if (fuelType) filter.fuelType = fuelType;
  if (condition) filter.condition = condition;
  if (transmission) filter.transmission = transmission;
  if (status) filter.status = status;
  if (featured === "true") filter.featured = true;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const perPage = Math.min(48, Math.max(1, Number(limit) || 9));

  const [cars, total] = await Promise.all([
    Car.find(filter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((pageNum - 1) * perPage)
      .limit(perPage),
    Car.countDocuments(filter),
  ]);

  res.json({
    cars,
    page: pageNum,
    pages: Math.ceil(total / perPage) || 1,
    total,
  });
});

/** @route GET /api/cars/filters/meta @access Public */
export const getFilterMeta = asyncHandler(async (req, res) => {
  const [brands, categories, fuelTypes, transmissions, conditions, priceRange, grouped] =
    await Promise.all([
      Car.distinct("brand"),
      Car.distinct("category"),
      Car.distinct("fuelType"),
      Car.distinct("transmission"),
      Car.distinct("condition"),
      Car.aggregate([
        { $match: { status: { $ne: "sold" } } },
        { $group: { _id: null, minPrice: { $min: "$price" }, maxPrice: { $max: "$price" } } },
      ]),
      // Category + company counts power the category-wise / company-wise browsing UI.
      Car.aggregate([
        { $match: { status: { $ne: "sold" } } },
        {
          $group: {
            _id: {
              category: { $ifNull: ["$category", DEFAULT_CAR_CATEGORY] },
              brand: { $ifNull: ["$brand", "Other"] },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  const categoryMap = new Map();
  const companyMap = new Map();

  for (const row of grouped) {
    const category = row._id.category;
    const brand = row._id.brand;
    const count = row.count;

    if (!categoryMap.has(category)) {
      categoryMap.set(category, { name: category, count: 0, companies: [] });
    }
    const categoryEntry = categoryMap.get(category);
    categoryEntry.count += count;
    categoryEntry.companies.push({ name: brand, count });

    companyMap.set(brand, (companyMap.get(brand) || 0) + count);
  }

  const categoryStats = [...categoryMap.values()]
    .map((entry) => ({
      ...entry,
      companies: entry.companies.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const companyStats = [...companyMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  res.json({
    brands: [...new Set([...brands.filter(Boolean), ...companyStats.map((c) => c.name)])].sort(),
    categories: [...new Set([...categories.filter(Boolean), ...categoryStats.map((c) => c.name)])].sort(),
    categoryStats,
    companyStats,
    fuelTypes,
    transmissions,
    conditions,
    minPrice: priceRange[0]?.minPrice || 0,
    maxPrice: priceRange[0]?.maxPrice || 0,
  });
});

/** @route GET /api/cars/:id @access Public */
export const getCarById = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) {
    res.status(404);
    throw new Error("Car not found");
  }
  res.json(car);
});

/** @route POST /api/cars @access Admin */
export const createCar = asyncHandler(async (req, res) => {
  const payload = { ...req.body, createdBy: req.user._id };

  // Keep the stock lifecycle consistent: sold cars need a sold price + date.
  if (payload.status === "sold") {
    if (!Number(payload.soldPrice)) payload.soldPrice = payload.price;
    if (!payload.soldDate) payload.soldDate = new Date();
  } else {
    payload.soldPrice = 0;
    payload.soldDate = null;
  }

  const car = await Car.create(payload);
  res.status(201).json(car);
});

/** @route PUT /api/cars/:id @access Admin */
export const updateCar = asyncHandler(async (req, res) => {
  // Stock/purchase fields are select:false, so opt in for admin edits.
  const car = await Car.findById(req.params.id).select(
    "+stockNumber +purchasePrice +purchaseDate +vendor +soldPrice +soldDate"
  );
  if (!car) {
    res.status(404);
    throw new Error("Car not found");
  }

  Object.assign(car, req.body);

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

/** @route DELETE /api/cars/:id @access Admin */
export const deleteCar = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) {
    res.status(404);
    throw new Error("Car not found");
  }
  await car.deleteOne();
  res.json({ message: "Car removed", id: req.params.id });
});
