const Vehicle = require("../models/Vehicle");
const User = require("../models/userModel");

const sendMail = require("../utils/sendMail");
const { generateEmailHtml, generatePlainText } = require("../utils/emailTemplates");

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

    // Fetch owner
    const owner = await User.findById(vehicle.ownerId);
    if (!owner) return res.status(404).json({ message: "Owner not found" });

    // Update review status
    vehicle.reviewStatus = status;
    vehicle.reason = status === "rejected" ? reason || "No reason provided" : null;

    await vehicle.save();

    // ------------------------------------------------------------
    // 📩 EMAIL NOTIFICATIONS
    // ------------------------------------------------------------
    try {
      if (status === "approved") {
        // APPROVED EMAIL
        const bodyHtml = `
          <p>Your vehicle <strong>${vehicle.name}</strong> has been approved by ManaRide.</p>
          <p>You can now receive bookings.</p>
        `;

        const html = generateEmailHtml({
          title: "Vehicle Approved",
          greeting: `Hi ${owner.name},`,
          bodyHtml,
          ctaText: "View Your Vehicle",
          ctaUrl: process.env.APP_URL + "/owner/dashboard",
        });

        const text = generatePlainText({
          title: "Vehicle Approved",
          greeting: `Hi ${owner.name},`,
          plainBody: `Your vehicle ${vehicle.name} has been approved.`,
        });

        await sendMail({
          to: owner.email,
          subject: "Your Vehicle Has Been Approved",
          html,
          text,
        });
      }

      if (status === "rejected") {
        // REJECTED EMAIL
        const bodyHtml = `
          <p>Your vehicle <strong>${vehicle.name}</strong> has been rejected.</p>
          <p><strong>Reason:</strong> ${vehicle.reason}</p>
        `;

        const html = generateEmailHtml({
          title: "Vehicle Rejected",
          greeting: `Hi ${owner.name},`,
          bodyHtml,
          ctaText: "Update & Resubmit",
          ctaUrl: process.env.APP_URL + "/owner/dashboard",
        });

        const text = generatePlainText({
          title: "Vehicle Rejected",
          greeting: `Hi ${owner.name},`,
          plainBody: `Your vehicle ${vehicle.name} was rejected. Reason: ${vehicle.reason}`,
        });

        await sendMail({
          to: owner.email,
          subject: "Your Vehicle Submission Was Rejected",
          html,
          text,
        });
      }
    } catch (emailErr) {
      console.log("❌ Email error (updateSubmissionStatus):", emailErr.message);
    }

    // ------------------------------------------------------------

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
