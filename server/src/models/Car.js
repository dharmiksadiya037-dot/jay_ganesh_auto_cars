import mongoose from "mongoose";
import { CAR_CATEGORIES, DEFAULT_CAR_CATEGORY } from "../config/carOptions.js";

const carSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Car title is required"], trim: true, maxlength: 120 },
    brand: { type: String, required: [true, "Brand is required"], trim: true, index: true },
    category: {
      type: String,
      enum: CAR_CATEGORIES,
      default: DEFAULT_CAR_CATEGORY,
      index: true,
    },
    model: { type: String, required: [true, "Model is required"], trim: true },
    year: {
      type: Number,
      required: true,
      min: [1980, "Year is too old"],
      max: [new Date().getFullYear() + 1, "Year cannot be in the future"],
    },
    price: { type: Number, required: [true, "Price is required"], min: 0, index: true },
    condition: { type: String, enum: ["New", "Used"], default: "Used" },
    fuelType: {
      type: String,
      enum: ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"],
      default: "Petrol",
    },
    transmission: { type: String, enum: ["Manual", "Automatic"], default: "Manual" },
    kmDriven: { type: Number, default: 0, min: 0 },
    color: { type: String, default: "" },
    seats: { type: Number, default: 5, min: 2, max: 9 },
    owners: { type: Number, default: 1, min: 1 },
    registrationNumber: { type: String, default: "", uppercase: true, trim: true },
    // Internal stock + purchase data. Hidden from public queries via select: false.
    stockNumber: { type: String, default: "", uppercase: true, trim: true, select: false, index: true },
    purchasePrice: { type: Number, default: 0, min: 0, select: false },
    purchaseDate: { type: Date, default: null, select: false },
    vendor: { type: String, default: "", trim: true, select: false },
    soldPrice: { type: Number, default: 0, min: 0, select: false },
    soldDate: { type: Date, default: null, select: false },
    description: { type: String, default: "", maxlength: 3000 },
    features: [{ type: String, trim: true }],
    images: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ["available", "reserved", "sold"],
      default: "available",
      index: true,
    },
    featured: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

carSchema.index({ title: "text", brand: "text", model: "text", description: "text" });

carSchema.virtual("formattedPrice").get(function () {
  return `₹${this.price.toLocaleString("en-IN")}`;
});

carSchema.set("toJSON", { virtuals: true });

const Car = mongoose.model("Car", carSchema);
export default Car;
