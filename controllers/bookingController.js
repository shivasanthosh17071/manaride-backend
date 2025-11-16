const asyncHandler = require("express-async-handler")
const Booking = require("../models/Booking")
const Vehicle = require("../models/Vehicle")
const User = require("../models/userModel")

const sendMail = require("../utils/sendMail")
const { generateEmailHtml, generatePlainText } = require("../utils/emailTemplates")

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

  if (!vehicleId || !userId || !date || !timeSlot) {
    res.status(400)
    throw new Error("vehicleId, userId, date and timeSlot are required")
  }

  const vehicle = await Vehicle.findById(vehicleId)
  if (!vehicle) {
    res.status(404)
    throw new Error("Vehicle not found")
  }

  if (vehicle.reviewStatus && vehicle.reviewStatus !== "approved") {
    res.status(400)
    throw new Error("Vehicle is not approved for bookings")
  }

  const conflict = await Booking.findOne({
    vehicleId,
    date,
    timeSlot,
    status: { $in: ["pending", "confirmed"] },
  })

  if (conflict) {
    res.status(409)
    throw new Error("Selected slot is already booked. Pick another time or date.")
  }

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

  // ---------------------------------------
  // 📩 SEND EMAIL: NEW BOOKING CREATED
  // ---------------------------------------

  try {
    const owner = await User.findById(booking.ownerId)
    const customer = await User.findById(userId)

    // Email for Owner
    const ownerHtml = generateEmailHtml({
      title: "New Booking Received",
      greeting: `Hi ${owner.name},`,
      bodyHtml: `
        <p>You have a new booking request for <strong>${vehicle.name}</strong>.</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time Slot:</strong> ${timeSlot}</p>
        <p><strong>Customer:</strong> ${name}</p>
        <p>Check your dashboard to confirm or reject the booking.</p>
      `,
      ctaText: "View Booking",
      ctaUrl: process.env.APP_URL + "/owner/bookings",
    })

    const ownerText = generatePlainText({
      title: "New Booking",
      greeting: `Hi ${owner.name},`,
      plainBody: `You received a new booking for ${vehicle.name}.`,
    })

    await sendMail({
      to: owner.email,
      subject: "You Received a New Booking",
      html: ownerHtml,
      text: ownerText,
    })

    // Email for Customer
    const custHtml = generateEmailHtml({
      title: "Booking Request Submitted",
      greeting: `Hi ${customer.name},`,
      bodyHtml: `
        <p>Your booking request for <strong>${vehicle.name}</strong> is submitted.</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time Slot:</strong> ${timeSlot}</p>
        <p>Status: Pending approval by the owner.</p>
      `,
      ctaText: "View My Bookings",
      ctaUrl: process.env.APP_URL + "/my-bookings",
    })

    const custText = generatePlainText({
      title: "Booking Submitted",
      greeting: `Hi ${customer.name},`,
      plainBody: `Your booking for ${vehicle.name} is pending approval.`,
    })

    await sendMail({
      to: customer.email,
      subject: "Your Booking Request is Submitted",
      html: custHtml,
      text: custText,
    })
  } catch (e) {
    console.log("Email error (createBooking):", e.message)
  }

  res.status(201).json(booking)
})

// Get bookings for logged-in user
const getUserBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ userId: req.user._id })
    .populate("vehicleId")
    .sort({ createdAt: -1 })

  res.json(bookings)
})

// Get bookings for owner
const getOwnerBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ ownerId: req.user._id })
    .populate("vehicleId")
    .populate("userId")
    .sort({ createdAt: -1 })

  res.json(bookings)
})

// Update booking status
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { status } = req.body

  const booking = await Booking.findById(id)
  if (!booking) {
    res.status(404)
    throw new Error("Booking not found")
  }

  if (
    booking.ownerId?.toString() !== req.user._id.toString() &&
    req.user.role !== "customer"
  ) {
    res.status(403)
    throw new Error("Not authorized to update this booking")
  }

  booking.status = status
  await booking.save()

  // -----------------------------------------------------
  // 📩 SEND EMAIL: BOOKING STATUS UPDATED
  // -----------------------------------------------------

  try {
    const customer = await User.findById(booking.userId)
    const owner = await User.findById(booking.ownerId)
    const vehicle = await Vehicle.findById(booking.vehicleId)

    const statusText =
      status === "confirmed"
        ? "Your booking has been CONFIRMED 🎉"
        : status === "rejected"
        ? "Your booking was REJECTED ❌"
        : "Your booking was CANCELLED ❗"

    // Customer email
    const custHtml = generateEmailHtml({
      title: `Booking ${status}`,
      greeting: `Hi ${customer.name},`,
      bodyHtml: `
        <p>${statusText}</p>
        <p><strong>Vehicle:</strong> ${vehicle.name}</p>
        <p><strong>Date:</strong> ${booking.date}</p>
        <p><strong>Time Slot:</strong> ${booking.timeSlot}</p>
        <p><strong>Call Owner</strong> ${booking.phone} <strong>for vehicle pickup location</strong></p>
       
      `,
      ctaText: "View Booking",
      ctaUrl: process.env.APP_URL + "/my-bookings",
    })

    const custText = generatePlainText({
      title: `Booking ${status}`,
      greeting: `Hi ${customer.name},`,
      plainBody: `${statusText} for vehicle ${vehicle.name}.`,
    })

    await sendMail({
      to: customer.email,
      subject: `Your Booking is ${status}`,
      html: custHtml,
      text: custText,
    })

    // Owner email
    const ownerHtml = generateEmailHtml({
      title: `Booking ${status}`,
      greeting: `Hi ${owner.name},`,
      bodyHtml: `
        <p>You updated the booking status for <strong>${vehicle.name}</strong>.</p>
        <p><strong>Status:</strong> ${status}</p>
        <p>Customer: ${customer.name}</p>
         <p>Customer Number: ${customer?.phone}</p>
      `,
      ctaText: "View Owner Bookings",
      ctaUrl: process.env.APP_URL + "/owner/bookings",
    })

    const ownerText = generatePlainText({
      title: `Booking ${status}`,
      greeting: `Hi ${owner.name},`,
      plainBody: `You changed booking status for ${vehicle.name} to ${status}.`,
    })

    await sendMail({
      to: owner.email,
      subject: `Booking Status Updated: ${status}`,
      html: ownerHtml,
      text: ownerText,
    })
  } catch (e) {
    console.log("Email error (updateBookingStatus):", e.message)
  }

  res.json(booking)
})

// Get single booking
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("vehicleId")
    .populate("userId")

  if (!booking) {
    res.status(404)
    throw new Error("Booking not found")
  }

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
