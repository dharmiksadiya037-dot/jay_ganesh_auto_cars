import mongoose from "mongoose";

export const PRODUCT_CATEGORIES = [
  "Accessory",
  "Service",
  "Insurance",
  "RTO / Registration",
  "Extended warranty",
  "Other",
];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [120, "Product name is too long"],
      index: true,
    },
    sku: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      default: "Accessory",
      index: true,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    taxRate: {
      type: Number,
      enum: [0, 5, 12, 18, 28],
      default: 18,
    },
    stock: { type: Number, default: 0, min: 0 },
    trackStock: { type: Boolean, default: true },
    unit: { type: String, default: "pc", trim: true, maxlength: 16 },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", sku: "text", description: "text" });

const Product = mongoose.model("Product", productSchema);
export default Product;
