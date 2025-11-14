const express = require("express")
const router = express.Router()
const { protect } = require("../middleware/authMiddleware")
const {
  createBooking,
  getUserBookings,
  getOwnerBookings,
  updateBookingStatus,
  getBookingById,
} = require("../controllers/bookingController")

// Public create requires authentication (protect)
router.post("/", protect, createBooking)

// User's bookings
router.get("/me", protect, getUserBookings)

// Owner's bookings (owner must be authenticated)
router.get("/owner", protect, getOwnerBookings)

// Single booking
router.get("/:id", protect, getBookingById)

// Update status (owner or admin)
router.patch("/:id/status", protect, updateBookingStatus)

module.exports = router
