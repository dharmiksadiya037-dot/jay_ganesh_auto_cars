import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    phone: { type: String, trim: true, default: "" },
    category: { type: String, trim: true, default: "", maxlength: 40 },
    company: { type: String, trim: true, default: "", maxlength: 100 },
    budget: { type: Number, min: 0, default: 0 },
    source: {
      type: String,
      enum: ["contact", "home-lead", "sell-car", "manual"],
      default: "contact",
    },
    subject: { type: String, required: [true, "Subject is required"], trim: true, maxlength: 150 },
    message: { type: String, required: [true, "Message is required"], maxlength: 2000 },
    status: { type: String, enum: ["new", "read", "resolved"], default: "new" },
  },
  { timestamps: true }
);

const Contact = mongoose.model("Contact", contactSchema);
export default Contact;
