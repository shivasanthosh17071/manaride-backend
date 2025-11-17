const express = require("express")
const { registerRequest, verifyOtp, loginUser ,googleLogin} = require("../controllers/userController")

const router = express.Router()

router.post("/register", registerRequest)  // Step 1: Request OTP
router.post("/verify-otp", verifyOtp)      // Step 2: Verify OTP
router.post("/login", loginUser)
router.post("/google-login", googleLogin);
module.exports = router
