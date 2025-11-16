const express = require("express")
const router = express.Router()
const { protect } = require("../middleware/authMiddleware")
const upload = require("../middleware/upload")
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


router.post(
  "/",
  protect,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "rcBook", maxCount: 1 },
    { name: "insurance", maxCount: 1 },
    { name: "pollution", maxCount: 1 },
    { name: "vehiclePermit", maxCount: 1 },
  ]),
  createVehicle
)

router.put(
  "/:id",
  protect,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "rcBook", maxCount: 1 },
    { name: "insurance", maxCount: 1 },
    { name: "pollution", maxCount: 1 },
    { name: "vehiclePermit", maxCount: 1 },
  ]),
  updateVehicle
)

router.patch("/:id/status", protect, toggleVehicleStatus)
router.delete("/:id", protect, deleteVehicle)

router.get("/", allVehicles)
router.get("/:id", getVehicleById)
router.get("/locations/all", getUniqueLocations)
module.exports = router
