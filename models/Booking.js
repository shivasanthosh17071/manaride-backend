const mongoose = require("mongoose")

const bookingSchema = new mongoose.Schema(
  {
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // optional: owner of vehicle
    name: { type: String },
    email: { type: String },
    phone: { type: String },
    date: { type: String, required: true }, // ISO date or yyyy-mm-dd
    timeSlot: { type: String, required: true }, // e.g., "10:00 AM"
    days: { type: Number, default: 1 },
    notes: { type: String },
    status: { type: String, enum: ["pending", "confirmed", "rejected", "cancelled"], default: "pending" },
  },
  { timestamps: true }
)

module.exports = mongoose.model("Booking", bookingSchema)
