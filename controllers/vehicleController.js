const Vehicle = require("../models/Vehicle")
const sendMail = require("../utils/sendMail")
const { generateEmailHtml, generatePlainText } = require("../utils/emailTemplates")

// ✅ Get all vehicles of the logged-in owner
const getVehiclesByOwner = async (req, res) => {
  try {
    const ownerId = req.user._id
    const vehicles = await Vehicle.find({ ownerId }).sort({ createdAt: -1 })
    res.json(vehicles)
  } catch (err) {
    console.error("❌ getVehiclesByOwner error:", err.message)
    res.status(500).json({ message: "Server error", error: err.message })
  }
}

// ✅ Create new vehicle for logged-in owner
const createVehicle = async (req, res) => {
  try {
    const { name, type, fuel, pricePerDay, location, description, phone } = req.body

    if (!name || !pricePerDay || !location) {
      return res.status(400).json({ message: "Missing required fields" })
    }

    const fileUrls = {
      image: req.files?.image?.[0]?.path || "",
      rcBook: req.files?.rcBook?.[0]?.path || "",
      insurance: req.files?.insurance?.[0]?.path || "",
      pollution: req.files?.pollution?.[0]?.path || "",
      vehiclePermit: req.files?.vehiclePermit?.[0]?.path || "",
    }

    const vehicle = await Vehicle.create({
      name,
      type,
      fuel,
      pricePerDay,
      location,
      description,
      phone,
      ownerId: req.user._id,
      ownerName: req.user.name,
      ...fileUrls,
    })

    res.status(201).json(vehicle)
  } catch (err) {
    console.error("createVehicle error:", err)
    res.status(500).json({ message: "Server error", error: err.message })
  }
}


// ✅ Update existing vehicle
const updateVehicle = async (req, res) => {
  try {
    const { id } = req.params
    const vehicle = await Vehicle.findById(id)
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" })

    if (vehicle.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized" })
    }

    // update fields
    vehicle.name = req.body.name || vehicle.name
    vehicle.type = req.body.type || vehicle.type
    vehicle.fuel = req.body.fuel || vehicle.fuel
    vehicle.pricePerDay = req.body.pricePerDay || vehicle.pricePerDay
    vehicle.location = req.body.location || vehicle.location
    vehicle.description = req.body.description || vehicle.description
    vehicle.phone = req.body.phone || vehicle.phone

    // update uploaded files
    if (req.files?.image) vehicle.image = req.files.image[0].path
    if (req.files?.rcBook) vehicle.rcBook = req.files.rcBook[0].path
    if (req.files?.insurance) vehicle.insurance = req.files.insurance[0].path
    if (req.files?.pollution) vehicle.pollution = req.files.pollution[0].path
    if (req.files?.vehiclePermit) vehicle.vehiclePermit = req.files.vehiclePermit[0].path

    const updated = await vehicle.save()
    res.json(updated)
  } catch (err) {
    console.error("updateVehicle error:", err)
    res.status(500).json({ message: "Server error", error: err.message })
  }
}


// ✅ Toggle vehicle availability
const toggleVehicleStatus = async (req, res) => {
  try {
    const { id } = req.params
    const vehicle = await Vehicle.findById(id)

    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" })
    if (vehicle.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized to update this vehicle" })
    }

    vehicle.status = vehicle.status === "Available" ? "Booked" : "Available"
    await vehicle.save()

    // 📩 Email: Status Changed
    try {
      const bodyHtml = `
        <p>Status for vehicle <strong>${vehicle.name}</strong> has changed.</p>
        <p>New Status: <strong>${vehicle.status}</strong></p>
      `

      const html = generateEmailHtml({
        title: "Vehicle Status Updated",
        greeting: `Hi ${req.user.name},`,
        bodyHtml,
      })

      const text = generatePlainText({
        title: "Vehicle Status Updated",
        greeting: `Hi ${req.user.name},`,
        plainBody: `Vehicle ${vehicle.name} status is now ${vehicle.status}.`,
      })

      await sendMail({
        to: req.user.email,
        subject: "Vehicle Status Changed",
        html,
        text,
      })
    } catch (e) {
      console.log("Email error (toggleVehicleStatus):", e.message)
    }

    res.json({ message: "Vehicle status updated", status: vehicle.status })
  } catch (err) {
    console.error("❌ toggleVehicleStatus error:", err.message)
    res.status(500).json({ message: "Server error", error: err.message })
  }
}

// ✅ Delete vehicle
const deleteVehicle = async (req, res) => {
  try {
    const { id } = req.params
    const vehicle = await Vehicle.findById(id)

    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" })
    if (vehicle.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized to delete this vehicle" })
    }

    await vehicle.deleteOne()

    // 📩 Email: Vehicle Deleted
    try {
      const bodyHtml = `
        <p>Your vehicle <strong>${vehicle.name}</strong> has been deleted from the platform.</p>
      `

      const html = generateEmailHtml({
        title: "Vehicle Deleted",
        greeting: `Hi ${req.user.name},`,
        bodyHtml,
      })

      const text = generatePlainText({
        title: "Vehicle Deleted",
        greeting: `Hi ${req.user.name},`,
        plainBody: `Your vehicle ${vehicle.name} has been deleted.`,
      })

      await sendMail({
        to: req.user.email,
        subject: "Your Vehicle Was Deleted",
        html,
        text,
      })
    } catch (e) {
      console.log("Email error (deleteVehicle):", e.message)
    }

    res.json({ message: "Vehicle deleted successfully" })
  } catch (err) {
    console.error("❌ deleteVehicle error:", err.message)
    res.status(500).json({ message: "Delete failed", error: err.message })
  }
}

const allVehicles = async (req, res) => {
  try {
    const filters = {}
    filters.reviewStatus = "approved"

    if (req.query.type && req.query.type !== "All") filters.type = req.query.type
    if (req.query.fuel && req.query.fuel !== "All") filters.fuel = req.query.fuel
    if (req.query.status && req.query.status !== "All") filters.status = req.query.status
    if (req.query.location)
      filters.location = { $regex: req.query.location, $options: "i" }

    const priceMax = Number(req.query.priceRange) || 5000
    filters.pricePerDay = { $lte: priceMax }

    const vehicles = await Vehicle.find(filters)
    res.json(vehicles)
  } catch (err) {
    console.error("❌ allVehicles error:", err.message)
    res.status(500).json({ message: "Server error", error: err.message })
  }
}

const getVehicleById = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id)
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" })
    }
    res.json(vehicle)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: "Failed to fetch vehicle details" })
  }
}
// ✅ Fetch all unique locations of approved vehicles
const getUniqueLocations = async (req, res) => {
  try {
    const locations = await Vehicle.distinct("location", { reviewStatus: "approved" })
    res.json(locations)
  } catch (err) {
    console.error("❌ getUniqueLocations error:", err.message)
    res.status(500).json({ message: "Server error", error: err.message })
  }
}

module.exports = {
  getVehiclesByOwner,
  createVehicle,
  updateVehicle,
  toggleVehicleStatus,
  deleteVehicle,
  allVehicles,
  getVehicleById,
  getUniqueLocations
}
