const Appointment = require("../models/Appointment");

const DEFAULT_TIME_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
];

// Doctors List
const DOCTORS_LIST = [
  { id: 1, name: "Dr. Sara Ahmed", field: "Cardiologist", experience: "5+ years" },
  { id: 2, name: "Dr. Ahmed Hassan", field: "Neurologist", experience: "8+ years" },
  { id: 3, name: "Dr. Ayan Khan", field: "Dentist", experience: "6+ years" },
  { id: 4, name: "Dr. Ayzal Malik", field: "Dermatologist", experience: "7+ years" },
  { id: 5, name: "Dr. Fatima Ali", field: "General Practitioner", experience: "10+ years" },
  { id: 6, name: "Dr. Muhammad Hasan", field: "Orthopedic Surgeon", experience: "9+ years" },
  { id: 7, name: "Dr. Zainab Khan", field: "Pediatrician", experience: "4+ years" },
  { id: 8, name: "Dr. Hassan Raza", field: "Gastroenterologist", experience: "6+ years" },
];


// ===============================
// BOOK APPOINTMENT
// ===============================
exports.bookAppointment = async (req, res) => {
  try {
    const { doctorName, date, time } = req.body;

    if (!doctorName || !date || !time) {
      return res.status(400).json({
        message: "Please provide doctorName, date and time",
      });
    }

    const appointmentDate = new Date(date);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        if (appointmentDate < todayStart) {
          return res.status(400).json({
            message: "Cannot book appointment in the past",
          });
        }

    if (Number.isNaN(appointmentDate.getTime())) {
      return res.status(400).json({
        message: "Invalid date format",
      });
    }

    const dayStart = new Date(appointmentDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(appointmentDate);
    dayEnd.setHours(23, 59, 59, 999);

    // 🔥 CLASH DETECTION
    const existingAppointment = await Appointment.findOne({
      doctorName,
      date: { $gte: dayStart, $lte: dayEnd },
      time,
      status: { $ne: "Cancelled" },
    });

    if (existingAppointment) {
      return res.status(400).json({
        message: "This time slot is already booked!",
      });
    }

    const appointment = await Appointment.create({
      user: req.userId,
      doctorName,
      date: appointmentDate,
      time,
      status: "Confirmed",
    });

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


// ===============================
// GET UPCOMING APPOINTMENTS
// ===============================
exports.getUpcomingAppointments = async (req, res) => {
  try {
    const today = new Date();

    const appointments = await Appointment.find({
      user: req.userId,
      date: { $gte: today },
      status: { $in: ["Pending", "Confirmed"] },
    })
      .sort({ date: 1, time: 1 });

    res.status(200).json(appointments);

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


// ===============================
// GET APPOINTMENT HISTORY
// ===============================
exports.getAppointmentHistory = async (req, res) => {
  try {
    const today = new Date();

    const appointments = await Appointment.find({
      user: req.userId,
      $or: [
        { date: { $lt: today } },
        { status: "Completed" },
        { status: "Cancelled" },
      ],
    })
      .sort({ date: -1 });

    res.status(200).json(appointments);

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


// ===============================
// CANCEL APPOINTMENT
// ===============================
exports.cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    if (appointment.user.toString() !== req.userId) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (appointment.status === "Completed") {
      return res.status(400).json({
        message: "Completed appointment cannot be cancelled",
      });
    }

    appointment.status = "Cancelled";
    await appointment.save();

    res.status(200).json({
      message: "Appointment cancelled successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


// ===============================
// MARK AS COMPLETED
// ===============================
exports.markAsCompleted = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    if (appointment.user.toString() !== req.userId) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (appointment.status === "Cancelled") {
      return res.status(400).json({
        message: "Cancelled appointment cannot be marked as completed",
      });
    }

    appointment.status = "Completed";
    await appointment.save();

    res.status(200).json({
      message: "Appointment marked as completed",
      appointment,
    });

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


// ===============================
// DOCTOR AVAILABILITY
// ===============================
exports.getDoctorAvailability = async (req, res) => {
  try {
    const { doctorName, date } = req.query;

    if (!doctorName || !date) {
      return res.status(400).json({
        message: "doctorName and date are required",
      });
    }

    const selectedDate = new Date(date);
    if (Number.isNaN(selectedDate.getTime())) {
      return res.status(400).json({
        message: "Invalid date format",
      });
    }

    const dayStart = new Date(selectedDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(selectedDate);
    dayEnd.setHours(23, 59, 59, 999);

    const bookedAppointments = await Appointment.find({
      doctorName,
      date: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ["Pending", "Confirmed"] },
    }).select("time -_id");

    const bookedSlots = bookedAppointments.map((item) => item.time);
    const availableSlots = DEFAULT_TIME_SLOTS.filter((slot) => !bookedSlots.includes(slot));

    res.status(200).json({
      doctorName,
      date: dayStart,
      bookedSlots,
      availableSlots,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

// ===============================
// GET ALL DOCTORS
// ===============================
exports.getDoctors = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      doctors: DOCTORS_LIST,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};