const express = require("express")
const { registerRequest, verifyOtp, loginUser } = require("../controllers/userController")

const router = express.Router()

router.post("/register", registerRequest)  // Step 1: Request OTP
router.post("/verify-otp", verifyOtp)      // Step 2: Verify OTP
router.post("/login", loginUser)

module.exports = router
