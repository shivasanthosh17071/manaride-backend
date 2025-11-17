require("dotenv").config();
const asyncHandler = require("express-async-handler")
const User = require("../models/userModel")
const generateToken = require("../utils/generateToken")

// NEW → Reusable mail sender + email template
const sendMail = require("../utils/sendMail")
const { generateEmailHtml, generatePlainText } = require("../utils/emailTemplates")

const { OAuth2Client } = require("google-auth-library");
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleLogin = asyncHandler(async (req, res) => {
  const { credential, role } = req.body;

  const ticket = await client.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  const email = payload.email;
  const name = payload.name;
  const picture = payload.picture;

  let user = await User.findOne({ email });

  if (!user) {
    // register automatically
    user = await User.create({
      name,
      email,
      mobile: "",
      password: Math.random().toString(36).slice(-8), // dummy
      role,
    });
  }

  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    token: generateToken(user._id, user.role),
  });
});



// temporary in-memory store (use Redis for production)
const otpStore = {}

// STEP 1: Register Request - Send OTP
const registerRequest = asyncHandler(async (req, res) => {
  const { name, email, mobile, password, role } = req.body
  console.log(req.body)

  if (!name || !email || !mobile || !password) {
    res.status(400)
    throw new Error("Please enter all fields")
  }

  const userExists = await User.findOne({ email })
  if (userExists) {
    res.status(400)
    throw new Error("User already exists")
  }

  // Generate OTP
  const otp = Math.floor(100000 + Math.random() * 900000)

  otpStore[email] = {
    otp,
    name,
    email,
    mobile,
    password,
    role,
    createdAt: Date.now(),
  }

  // -------------------------------
  // SEND HTML OTP EMAIL (updated)
  // -------------------------------
  const bodyHtml = `
    <p>Your verification code is:</p>
    <div style="font-size:24px;font-weight:700;padding:8px 0;">${otp}</div>
    <p>This OTP expires in <strong>5 minutes</strong>.</p>
  `

  const html = generateEmailHtml({
    title: "Your Mana Ride Verification Code",
    greeting: `Hi ${name},`,
    bodyHtml,
    ctaText: "Open ManaRide",
    ctaUrl: process.env.APP_URL || "https://manaride.in",
    footerNote: "If this was not you, please ignore this email.",
  })

  const text = generatePlainText({
    title: "Your Mana Ride Verification Code",
    greeting: `Hi ${name},`,
    plainBody: `Your OTP is ${otp}. It expires in 5 minutes.`,
  })

  await sendMail({
    to: email,
    subject: "Your Mana Ride Verification Code",
    html,
    text,
  })

  // -------------------------------

  res.status(200).json({ message: "OTP sent successfully to your email" })
})


// STEP 2: Verify OTP & Create User
const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body

  const entry = otpStore[email]
  if (!entry) {
    res.status(400)
    throw new Error("No OTP request found for this email")
  }

  if (Date.now() - entry.createdAt > 5 * 60 * 1000) {
    delete otpStore[email]
    res.status(400)
    throw new Error("OTP expired. Please request again.")
  }

  if (parseInt(otp) !== entry.otp) {
    res.status(400)
    throw new Error("Invalid OTP")
  }

  // Create User
  const user = await User.create({
    name: entry.name,
    email,
    mobile: entry.mobile,
    password: entry.password,
    role: entry.role,
  })

  // ------------------------------------------------------------
  // ✅ SEND SUCCESSFUL REGISTRATION EMAIL (NEW)
  // ------------------------------------------------------------

  const bodyHtml = `
    <p>Welcome to <strong>ManaRide</strong>!</p>
    <p>Your registration has been successfully completed.</p>
    <p>You can now log in and start using all services.</p>
  `

  const html = generateEmailHtml({
    title: "Registration Successful",
    greeting: `Welcome ${entry.name}!`,
    bodyHtml,
    ctaText: "Login to ManaRide",
    ctaUrl: process.env.APP_URL || "https://manaride.in/login",
    footerNote: "If you have any questions, reply to this email.",
  })

  const text = generatePlainText({
    title: "Registration Successful",
    greeting: `Welcome ${entry.name}!`,
    plainBody: "Your registration is successful. You can now login.",
  })

  await sendMail({
    to: email,
    subject: "Welcome to ManaRide! Registration Successful",
    html,
    text,
  })

  // ------------------------------------------------------------

  delete otpStore[email]

  res.status(201).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    token: generateToken(user._id, user.role),
  })
})


// LOGIN
const loginUser = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body

  const user = await User.findOne({ email })
  if (!user) {
    res.status(401)
    throw new Error("Invalid email or password")
  }

  if (user && (await user.matchPassword(password))) {
    if (role && user.role !== role) {
      res.status(403)
      throw new Error("Role mismatch. Please select correct role.")
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      token: generateToken(user._id, user.role),
    })
  } else {
    res.status(401)
    throw new Error("Invalid email or password")
  }
})

module.exports = { registerRequest, verifyOtp, loginUser,googleLogin }
