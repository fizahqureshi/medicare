const express = require("express");
const cors = require("cors");
const path = require("path");
const passport = require("./config/passport");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const userRoutes = require("./routes/userRoutes");
const recordRoutes = require("./routes/recordRoutes");
const emergencyContactRoutes = require("./routes/emergencyContactRoutes");
const healthAlertRoutes = require("./routes/healthAlertRoutes");
const medicineScheduleRoutes = require("./routes/medicineScheduleRoutes");
const bodyMetricsRoutes = require("./routes/bodyMetricsRoutes");
const dailyChecklistRoutes = require("./routes/dailyChecklistRoutes");
const { registerUser, loginUser } = require("./controllers/authController");

const app = express();

/* Middleware */
app.use(cors());
app.use(express.json()); // Allows JSON body
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(passport.initialize());
/* Routes */
app.use("/api/auth", authRoutes);
app.post("/api/signup", registerUser);
app.post("/api/login", loginUser);
app.use("/api/products", productRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/user", userRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/emergency-contacts", emergencyContactRoutes);
app.use("/api/health-alerts", healthAlertRoutes);
app.use("/api/medicines", medicineScheduleRoutes);
app.use("/api/body-metrics", bodyMetricsRoutes);
app.use("/api/daily-checklist", dailyChecklistRoutes);

app.get("/", (req, res) => {
  res.send("Backend running successfully!");
});

module.exports = app;
