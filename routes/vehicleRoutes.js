const express = require("express")
const router = express.Router()
const { protect } = require("../middleware/authMiddleware")
const {
  getVehiclesByOwner,
  createVehicle,
  updateVehicle,
  toggleVehicleStatus,
  deleteVehicle,
  allVehicles,
  getVehicleById,
  getUniqueLocations
} = require("../controllers/vehicleController")

// 🔒 All routes require authentication
router.get("/owner", protect, getVehiclesByOwner)
router.post("/", protect, createVehicle)
router.put("/:id", protect, updateVehicle)
router.patch("/:id/status", protect, toggleVehicleStatus)
router.delete("/:id", protect, deleteVehicle)

router.get("/", allVehicles)
router.get("/:id", getVehicleById)
router.get("/locations/all", getUniqueLocations)
module.exports = router
