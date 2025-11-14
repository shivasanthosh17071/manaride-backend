const express = require("express")
const dotenv = require("dotenv")
const cors = require("cors")
const morgan = require("morgan")
const connectDB = require("./config/db")
const userRoutes = require("./routes/userRoutes")
const vehicleRoutes = require("./routes/vehicleRoutes")
const adminRoutes = require("./routes/adminRoutes");
const bookingRoutes = require("./routes/bookingRoutes")
const { notFound, errorHandler } = require("./middleware/errorMiddleware")

dotenv.config()
connectDB()

const app = express()
app.use(express.json())
app.use(cors())
app.use(morgan("dev"))

app.get("/", (req, res) => {
  res.send("🚗 Mana Ride API is running...")
})

// Routes
app.use("/api/users", userRoutes)
app.use("/api/vehicles",vehicleRoutes)
app.use("/api/admin", adminRoutes); 
app.use("/api/bookings", bookingRoutes)
// Middleware
app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`))
