const Vehicle = require("../models/Vehicle");
const User = require("../models/userModel");

// ✅ Middleware check (ensure user is admin)
const isAdmin = (user) => user.role === "admin";

// 📦 Get all vehicle submissions
const getAllSubmissions = async (req, res) => {
  try {
    if (!isAdmin(req.user))
      return res.status(403).json({ message: "Access denied. Admin only." });

    const vehicles = await Vehicle.find().sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (err) {
    console.error("❌ getAllSubmissions error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// 🔍 Get a single vehicle submission
const getSubmissionById = async (req, res) => {
  console.log("veh")
  try {
    if (!isAdmin(req.user))
      return res.status(403).json({ message: "Access denied. Admin only." });

    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });
    res.json(vehicle);
  } catch (err) {
    console.error("❌ getSubmissionById error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ✅ Update vehicle submission status (approve / reject)
const updateSubmissionStatus = async (req, res) => {
  try {
    if (!isAdmin(req.user))
      return res.status(403).json({ message: "Access denied. Admin only." });

    const { id } = req.params;
    const { status, reason } = req.body; // status: 'approved' | 'rejected'

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });

    // ✅ Use reviewStatus instead of availability status
    vehicle.reviewStatus = status; // 'approved' or 'rejected'
    vehicle.reason = status === "rejected" ? reason || "No reason provided" : null;

    await vehicle.save();

    res.json({
      message: `Vehicle ${status} successfully`,
      vehicle,
    });
  } catch (err) {
    console.error("❌ updateSubmissionStatus error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// 📊 Dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    if (!isAdmin(req.user))
      return res.status(403).json({ message: "Access denied. Admin only." });

    // ✅ Count based on reviewStatus
    const total = await Vehicle.countDocuments();
    const pending = await Vehicle.countDocuments({ reviewStatus: "pending" });
    const approved = await Vehicle.countDocuments({ reviewStatus: "approved" });
    const rejected = await Vehicle.countDocuments({ reviewStatus: "rejected" });

    res.json({
      total,
      pending,
      approved,
      rejected,
    });
  } catch (err) {
    console.error("❌ getDashboardStats error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

module.exports = {
  getAllSubmissions,
  updateSubmissionStatus,
  getSubmissionById,
  getDashboardStats,
};
