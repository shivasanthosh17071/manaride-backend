const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getAllSubmissions,
  updateSubmissionStatus,
  getSubmissionById,
  getDashboardStats,
} = require("../controllers/adminController");

// ✅ Only Admin can access these routes
router.use(protect);

// 📊 Dashboard Stats
router.get("/stats", getDashboardStats);

// 📦 Get all vehicle submissions (pending, approved, rejected)
router.get("/vehicles", getAllSubmissions);

// 🔍 Get a specific vehicle submission
router.get("/vehicles/:id", getSubmissionById);

// ✅ Approve or Reject a vehicle submission
router.patch("/vehicles/:id/status", updateSubmissionStatus);

module.exports = router;
