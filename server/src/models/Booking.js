import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    car: { type: mongoose.Schema.Types.ObjectId, ref: "Car", required: true },
    fullName: { type: String, required: [true, "Full name is required"], trim: true },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [/^[+0-9\s-]{7,15}$/, "Please provide a valid phone number"],
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    type: { type: String, enum: ["test-drive", "inquiry"], default: "test-drive" },
    preferredDate: { type: Date },
    message: { type: String, maxlength: 1000, default: "" },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
