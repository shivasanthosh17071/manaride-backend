const mongoose = require("mongoose")

const vehicleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, enum: ["Car", "Bike"], default: "Car" },
    fuel: { type: String, enum: ["Petrol", "Diesel", "Electric"], default: "Petrol" },
    pricePerDay: { type: Number, required: true },
    location: { type: String, required: true },
    description: { type: String },
    image: { type: String, default: "/placeholder.svg" },

    // Owner-related
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ownerName: { type: String },
    phone: { type: String },

    // Vehicle booking status
    status: { type: String, enum: ["Available", "Booked"], default: "Available" },

    // 📄 Vehicle Documents (Added)
    rcBook: { type: String },        // RC image
    insurance: { type: String },     // Insurance document
    pollution: { type: String },     // PUC
    vehiclePermit: { type: String }, // Optional permit

    // Admin review status
    reviewStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reason: { type: String },
  },
  { timestamps: true }
)

module.exports = mongoose.model("Vehicle", vehicleSchema)
