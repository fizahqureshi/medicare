const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");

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

const DOCTORS_LIST = [
  {
    id: "doc-1",
    name: "Dr. Sara Ahmed",
    specialization: "Cardiologist",
    experienceYears: 5,
    profileImage: "https://ui-avatars.com/api/?name=Sara+Ahmed&background=5B6CFF&color=fff",
  },
  {
    id: "doc-2",
    name: "Dr. Ahmed Hassan",
    specialization: "Neurologist",
    experienceYears: 8,
    profileImage: "https://ui-avatars.com/api/?name=Ahmed+Hassan&background=16C79A&color=fff",
  },
  {
    id: "doc-3",
    name: "Dr. Ayan Khan",
    specialization: "Dentist",
    experienceYears: 6,
    profileImage: "https://ui-avatars.com/api/?name=Ayan+Khan&background=7A4DFF&color=fff",
  },
  {
    id: "doc-4",
    name: "Dr. Ayzal Malik",
    specialization: "Dermatologist",
    experienceYears: 7,
    profileImage: "https://ui-avatars.com/api/?name=Ayzal+Malik&background=5B6CFF&color=fff",
  },
  {
    id: "doc-5",
    name: "Dr. Fatima Ali",
    specialization: "General Practitioner",
    experienceYears: 10,
    profileImage: "https://ui-avatars.com/api/?name=Fatima+Ali&background=16C79A&color=fff",
  },
  {
    id: "doc-6",
    name: "Dr. Muhammad Hasan",
    specialization: "Orthopedic Surgeon",
    experienceYears: 9,
    profileImage: "https://ui-avatars.com/api/?name=Muhammad+Hasan&background=7A4DFF&color=fff",
  },
  {
    id: "doc-7",
    name: "Dr. Zainab Khan",
    specialization: "Pediatrician",
    experienceYears: 4,
    profileImage: "https://ui-avatars.com/api/?name=Zainab+Khan&background=5B6CFF&color=fff",
  },
  {
    id: "doc-8",
    name: "Dr. Hassan Raza",
    specialization: "Gastroenterologist",
    experienceYears: 6,
    profileImage: "https://ui-avatars.com/api/?name=Hassan+Raza&background=16C79A&color=fff",
  },
];

const ACTIVE_SLOT_STATUSES = ["pending", "confirmed", "Pending", "Confirmed"];

const getDayRange = (dateInput) => {
  const selectedDate = new Date(dateInput);
  if (Number.isNaN(selectedDate.getTime())) {
    return null;
  }

  const dayStart = new Date(selectedDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(selectedDate);
  dayEnd.setHours(23, 59, 59, 999);

  return { selectedDate, dayStart, dayEnd };
};

const getTodayStart = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const normalizeStatus = (status) => {
  if (!status || typeof status !== "string") {
    return "pending";
  }
  return status.trim().toLowerCase();
};

const decorateAppointment = (appointmentDoc) => {
  const item = appointmentDoc.toObject ? appointmentDoc.toObject() : appointmentDoc;
  const doctorMeta =
    DOCTORS_LIST.find((doctor) => doctor.id === item.doctorId) ||
    DOCTORS_LIST.find((doctor) => doctor.name === item.doctorName);

  return {
    ...item,
    doctorName: item.doctorName || doctorMeta?.name || "",
    specialization: item.specialization || doctorMeta?.specialization || "",
    experienceYears: item.experienceYears || doctorMeta?.experienceYears || 0,
    profileImage: item.profileImage || doctorMeta?.profileImage || "",
    status: normalizeStatus(item.status),
  };
};

const resolveDoctor = ({ doctorId, doctorName }) => {
  if (doctorId) {
    return DOCTORS_LIST.find((doctor) => doctor.id === doctorId) || null;
  }

  if (doctorName) {
    return DOCTORS_LIST.find((doctor) => doctor.name === doctorName) || null;
  }

  return null;
};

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

exports.getDoctorAvailability = async (req, res) => {
  try {
    const { doctorId, doctorName, date } = req.query;

    if (!date) {
      return res.status(400).json({ message: "date is required" });
    }

    const doctor = resolveDoctor({ doctorId, doctorName });
    if (!doctor) {
      return res.status(400).json({ message: "Valid doctorId or doctorName is required" });
    }

    const dayRange = getDayRange(date);
    if (!dayRange) {
      return res.status(400).json({ message: "Invalid date format" });
    }

    const bookedAppointments = await Appointment.find({
      doctorId: doctor.id,
      date: { $gte: dayRange.dayStart, $lte: dayRange.dayEnd },
      status: { $in: ACTIVE_SLOT_STATUSES },
    }).select("time -_id");

    const bookedSlots = bookedAppointments.map((appointment) => appointment.time);
    const availableSlots = DEFAULT_TIME_SLOTS.filter((slot) => !bookedSlots.includes(slot));

    res.status(200).json({
      doctorId: doctor.id,
      doctorName: doctor.name,
      date: dayRange.dayStart,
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

exports.bookAppointment = async (req, res) => {
  try {
    const {
      patientId,
      doctorId,
      date,
      time,
      problemDescription,
    } = req.body;

    if (!doctorId || !date || !time || !problemDescription?.trim()) {
      return res.status(400).json({
        message: "doctorId, date, time and problemDescription are required",
      });
    }

    if (patientId && patientId !== req.userId) {
      return res.status(403).json({ message: "Not authorized for this patientId" });
    }

    const doctor = resolveDoctor({ doctorId });
    if (!doctor) {
      return res.status(400).json({ message: "Invalid doctor selected" });
    }

    const dayRange = getDayRange(date);
    if (!dayRange) {
      return res.status(400).json({ message: "Invalid date format" });
    }

    if (dayRange.dayStart < getTodayStart()) {
      return res.status(400).json({ message: "Cannot book appointment in the past" });
    }

    const existingSlot = await Appointment.findOne({
      doctorId: doctor.id,
      date: { $gte: dayRange.dayStart, $lte: dayRange.dayEnd },
      time,
      status: { $in: ACTIVE_SLOT_STATUSES },
    });

    if (existingSlot) {
      return res.status(409).json({ message: "This time slot is already reserved." });
    }

    const appointment = await Appointment.create({
      patientId: req.userId,
      doctorId: doctor.id,
      doctorName: doctor.name,
      specialization: doctor.specialization,
      experienceYears: doctor.experienceYears,
      profileImage: doctor.profileImage,
      date: dayRange.selectedDate,
      time,
      problemDescription: problemDescription.trim(),
      status: "pending",
    });

    res.status(201).json({
      message: "Appointment request sent successfully.",
      appointment: decorateAppointment(appointment),
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


exports.getAppointments = async (req, res) => {
  try {
    const { patientId, status } = req.query;

    if (patientId && patientId !== req.userId) {
      return res.status(403).json({ message: "Not authorized for this patientId" });
    }

    const filter = {
      patientId: patientId || req.userId,
    };

    if (status) {
      const statuses = status
        .split(",")
        .map((item) => normalizeStatus(item))
        .filter(Boolean);
      if (statuses.length) {
        filter.status = { $in: statuses };
      }
    }

    const appointments = await Appointment.find(filter).sort({ date: -1, createdAt: -1 });
    res.status(200).json(appointments.map(decorateAppointment));
  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


exports.getUpcomingAppointments = async (req, res) => {
  try {
    const todayStart = getTodayStart();

    const appointments = await Appointment.find({
      patientId: req.userId,
      date: { $gte: todayStart },
      status: { $in: ["confirmed", "Confirmed"] },
    })
      .sort({ date: 1, time: 1 });

    res.status(200).json(appointments.map(decorateAppointment));

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};


exports.getAppointmentHistory = async (req, res) => {
  try {
    const todayStart = getTodayStart();

    const appointments = await Appointment.find({
      patientId: req.userId,
      $or: [
        { date: { $lt: todayStart } },
        { status: { $in: ["completed", "Completed"] } },
        { status: { $in: ["cancelled", "Cancelled"] } },
      ],
    })
      .sort({ date: -1 });

    res.status(200).json(appointments.map(decorateAppointment));

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

exports.cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    if (appointment.patientId.toString() !== req.userId) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (normalizeStatus(appointment.status) === "completed") {
      return res.status(400).json({
        message: "Completed appointment cannot be cancelled",
      });
    }

    appointment.status = "cancelled";
    await appointment.save();

    res.status(200).json({
      message: "Appointment cancelled successfully",
      appointment: decorateAppointment(appointment),
    });

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

exports.markAsCompleted = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    if (appointment.patientId.toString() !== req.userId) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (normalizeStatus(appointment.status) === "cancelled") {
      return res.status(400).json({
        message: "Cancelled appointment cannot be marked as completed",
      });
    }

    appointment.status = "completed";
    await appointment.save();

    // Auto-create prescription record
    try {
      await MedicalRecord.create({
        user: appointment.patientId,
        title: `Consultation with ${appointment.doctorName || "Doctor"}`,
        description: `Appointment on ${new Date(appointment.date).toDateString()} at ${appointment.time}`,
        doctorId: appointment.doctorId || "",
        doctorName: appointment.doctorName || "",
        specialization: appointment.specialization || "",
        diagnosis: appointment.problemDescription || "",
        medicines: "",
        notes: "Prescription pending - to be updated by doctor",
        recordType: "Prescription",
        visitDate: appointment.date,
        recordDate: new Date(),
      });
    } catch (recordError) {
      console.error("Failed to create prescription record:", recordError.message);
      // Don't fail the completion if record creation fails
    }

    res.status(200).json({
      message: "Appointment marked as completed",
      appointment: decorateAppointment(appointment),
    });

  } catch (error) {
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};