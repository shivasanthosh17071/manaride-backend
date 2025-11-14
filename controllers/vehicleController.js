const Vehicle = require("../models/Vehicle")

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
    const { name, type, fuel, pricePerDay, location, description, image } = req.body

    if (!name || !pricePerDay || !location) {
      return res.status(400).json({ message: "Name, pricePerDay, and location are required" })
    }

    const vehicle = await Vehicle.create({
      name,
      type,
      fuel,
      pricePerDay,
      location,
      description,
      image: image || "/placeholder.svg", // ✅ store only URL
      ownerId: req.user._id,
      ownerName: req.user.name,
      phone: req.user.phone || "",
    })

    res.status(201).json(vehicle)
  } catch (err) {
    console.error("❌ createVehicle error:", err.message)
    res.status(400).json({ message: "Invalid vehicle data", error: err.message })
  }
}

// ✅ Update existing vehicle
const updateVehicle = async (req, res) => {
  try {
    const { id } = req.params
    const vehicle = await Vehicle.findById(id)

    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" })
    if (vehicle.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized to edit this vehicle" })
    }

    const { name, type, fuel, pricePerDay, location, description, image } = req.body

    vehicle.name = name || vehicle.name
    vehicle.type = type || vehicle.type
    vehicle.fuel = fuel || vehicle.fuel
    vehicle.pricePerDay = pricePerDay || vehicle.pricePerDay
    vehicle.location = location || vehicle.location
    vehicle.description = description || vehicle.description
    vehicle.image = image || vehicle.image

    const updated = await vehicle.save()
    res.json(updated)
  } catch (err) {
    console.error("❌ updateVehicle error:", err.message)
    res.status(400).json({ message: "Update failed", error: err.message })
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
    res.json({ message: "Vehicle deleted successfully" })
  } catch (err) {
    console.error("❌ deleteVehicle error:", err.message)
    res.status(500).json({ message: "Delete failed", error: err.message })
  }
}
const allVehicles = async (req, res) => {
  try {
    const filters = {}

    // ✅ Always show only approved vehicles to users
    filters.reviewStatus = "approved"

    // Optional filters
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
module.exports = {
  getVehiclesByOwner,
  createVehicle,
  updateVehicle,
  toggleVehicleStatus,
  deleteVehicle,
  allVehicles,
  getVehicleById
}
