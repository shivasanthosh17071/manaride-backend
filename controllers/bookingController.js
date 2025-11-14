const asyncHandler = require("express-async-handler")
const Booking = require("../models/Booking")
const Vehicle = require("../models/Vehicle")
const User = require("../models/userModel")

// Create a booking (user)
const createBooking = asyncHandler(async (req, res) => {
  const {
    vehicleId,
    userId,
    ownerId,
    name,
    email,
    phone,
    date,
    timeSlot,
    days,
    notes,
  } = req.body

  // Basic validation
  if (!vehicleId || !userId || !date || !timeSlot) {
    res.status(400)
    throw new Error("vehicleId, userId, date and timeSlot are required")
  }

  // Ensure vehicle exists and is approved
  const vehicle = await Vehicle.findById(vehicleId)
  if (!vehicle) {
    res.status(404)
    throw new Error("Vehicle not found")
  }
  // optional: only allow bookings for approved vehicles
  if (vehicle.reviewStatus && vehicle.reviewStatus !== "approved") {
    res.status(400)
    throw new Error("Vehicle is not approved for bookings")
  }

  // Simple conflict check: same vehicle, same date and timeSlot
  const conflict = await Booking.findOne({ vehicleId, date, timeSlot, status: { $in: ["pending","confirmed"] } })
  if (conflict) {
    res.status(409)
    throw new Error("Selected slot is already booked. Pick another time or date.")
  }

  // Create booking
  const booking = await Booking.create({
    vehicleId,
    userId,
    ownerId: ownerId || vehicle.ownerId,
    name,
    email,
    phone,
    date,
    timeSlot,
    days: days || 1,
    notes,
    status: "pending",
  })

  res.status(201).json(booking)
})

// Get bookings for logged-in user
const getUserBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ userId: req.user._id }).populate("vehicleId").sort({ createdAt: -1 })
  res.json(bookings)
})

// Get bookings for owner (to see reservations for their vehicles)
const getOwnerBookings = asyncHandler(async (req, res) => {
  console.log("k")
  // requires owner role or vehicle ownership check
  const bookings = await Booking.find({ ownerId: req.user._id }).populate("vehicleId").populate("userId").sort({ createdAt: -1 })
  res.json(bookings)
})

// Update booking status (owner or admin)
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { status } = req.body // expected: confirmed/rejected/cancelled

  const booking = await Booking.findById(id)
  if (!booking) {
    res.status(404)
    throw new Error("Booking not found")
  }

  // Only owner of vehicle or customer can change booking status
  if (booking.ownerId?.toString() !== req.user._id.toString() && req.user.role !== "customer") {
    res.status(403)
    throw new Error("Not authorized to update this booking")
  }

  booking.status = status
  await booking.save()
  res.json(booking)
})

// Get single booking (owner or user)
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("vehicleId").populate("userId")
  if (!booking) {
    res.status(404)
    throw new Error("Booking not found")
  }

  // allow owner, user or admin
  if (
    booking.userId._id.toString() !== req.user._id.toString() &&
    booking.ownerId?.toString() !== req.user._id.toString() &&
    req.user.role !== "admin"
  ) {
    res.status(403)
    throw new Error("Not authorized to view this booking")
  }

  res.json(booking)
})

module.exports = {
  createBooking,
  getUserBookings,
  getOwnerBookings,
  updateBookingStatus,
  getBookingById,
}
