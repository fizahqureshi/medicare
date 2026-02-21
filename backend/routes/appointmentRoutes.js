const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const {
  bookAppointment,
  getUpcomingAppointments,
  getAppointmentHistory,
  cancelAppointment,
  markAsCompleted,
  getDoctorAvailability,
  getDoctors,
} = require("../controllers/appointmentController");

router.get("/doctors", getDoctors);
router.post("/book", protect, bookAppointment);
router.get("/availability", protect, getDoctorAvailability);
router.get("/upcoming", protect, getUpcomingAppointments);
router.get("/history", protect, getAppointmentHistory);
router.put("/:id/cancel", protect, cancelAppointment);
router.put("/:id/complete", protect, markAsCompleted);

module.exports = router;
