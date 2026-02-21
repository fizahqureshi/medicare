const MedicineSchedule = require("../models/MedicineSchedule");

// ===============================
// ADD MEDICINE SCHEDULE
// ===============================
exports.addMedicineSchedule = async (req, res) => {
  try {
    const userId = req.user.id;
    const { medicineName, dosage, frequency, times, reason, startDate, endDate } = req.body;

    if (!medicineName || !dosage || !frequency || !times || !startDate) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    if (!Array.isArray(times) || times.length === 0) {
      return res.status(400).json({
        message: "Please provide at least one time for medicine",
      });
    }

    const schedule = new MedicineSchedule({
      userId,
      medicineName: medicineName.trim(),
      dosage: dosage.trim(),
      frequency,
      times,
      reason: reason || "",
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
    });

    await schedule.save();

    return res.status(201).json({
      message: "Medicine schedule added successfully",
      data: schedule,
    });
  } catch (error) {
    console.error("Error adding medicine schedule:", error);
    return res.status(500).json({
      message: "Error adding medicine schedule",
      error: error.message,
    });
  }
};

// ===============================
// GET TODAY'S MEDICINES
// ===============================
exports.getTodaysMedicines = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const medicines = await MedicineSchedule.find({
      userId,
      isActive: true,
      startDate: { $lte: new Date() },
      $or: [{ endDate: null }, { endDate: { $gte: today } }],
    });

    return res.status(200).json({
      message: "Today's medicines retrieved successfully",
      data: medicines,
    });
  } catch (error) {
    console.error("Error fetching today's medicines:", error);
    return res.status(500).json({
      message: "Error fetching today's medicines",
      error: error.message,
    });
  }
};

// ===============================
// GET ALL MEDICINE SCHEDULES
// ===============================
exports.getAllMedicines = async (req, res) => {
  try {
    const userId = req.user.id;

    const medicines = await MedicineSchedule.find({ userId }).sort({
      isActive: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      message: "All medicines retrieved successfully",
      data: medicines,
    });
  } catch (error) {
    console.error("Error fetching medicines:", error);
    return res.status(500).json({
      message: "Error fetching medicines",
      error: error.message,
    });
  }
};

// ===============================
// MARK MEDICINE AS TAKEN
// ===============================
exports.markMedicineTaken = async (req, res) => {
  try {
    const userId = req.user.id;
    const { medicineId } = req.params;
    const { date, takenAt } = req.body;

    if (!date) {
      return res.status(400).json({
        message: "Please provide date",
      });
    }

    const medicine = await MedicineSchedule.findOne({
      _id: medicineId,
      userId,
    });

    if (!medicine) {
      return res.status(404).json({
        message: "Medicine schedule not found",
      });
    }

    const logDate = new Date(date);
    logDate.setHours(0, 0, 0, 0);

    const existingLog = medicine.takenLog.find(
      (log) =>
        new Date(log.date).toDateString() === logDate.toDateString()
    );

    if (existingLog) {
      existingLog.status = "taken";
      existingLog.takenAt = takenAt || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else {
      medicine.takenLog.push({
        date: logDate,
        takenAt: takenAt || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        status: "taken",
      });
    }

    await medicine.save();

    return res.status(200).json({
      message: "Medicine marked as taken",
      data: medicine,
    });
  } catch (error) {
    console.error("Error marking medicine as taken:", error);
    return res.status(500).json({
      message: "Error marking medicine as taken",
      error: error.message,
    });
  }
};

// ===============================
// MARK MEDICINE AS SKIPPED
// ===============================
exports.markMedicineSkipped = async (req, res) => {
  try {
    const userId = req.user.id;
    const { medicineId } = req.params;
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({
        message: "Please provide date",
      });
    }

    const medicine = await MedicineSchedule.findOne({
      _id: medicineId,
      userId,
    });

    if (!medicine) {
      return res.status(404).json({
        message: "Medicine schedule not found",
      });
    }

    const logDate = new Date(date);
    logDate.setHours(0, 0, 0, 0);

    const existingLog = medicine.takenLog.find(
      (log) =>
        new Date(log.date).toDateString() === logDate.toDateString()
    );

    if (existingLog) {
      existingLog.status = "skipped";
    } else {
      medicine.takenLog.push({
        date: logDate,
        status: "skipped",
      });
    }

    await medicine.save();

    return res.status(200).json({
      message: "Medicine marked as skipped",
      data: medicine,
    });
  } catch (error) {
    console.error("Error marking medicine as skipped:", error);
    return res.status(500).json({
      message: "Error marking medicine as skipped",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE MEDICINE SCHEDULE
// ===============================
exports.updateMedicineSchedule = async (req, res) => {
  try {
    const userId = req.user.id;
    const { medicineId } = req.params;
    const { medicineName, dosage, frequency, times, reason, endDate, isActive } = req.body;

    const medicine = await MedicineSchedule.findOne({
      _id: medicineId,
      userId,
    });

    if (!medicine) {
      return res.status(404).json({
        message: "Medicine schedule not found",
      });
    }

    if (medicineName) medicine.medicineName = medicineName.trim();
    if (dosage) medicine.dosage = dosage.trim();
    if (frequency) medicine.frequency = frequency;
    if (times && Array.isArray(times)) medicine.times = times;
    if (reason !== undefined) medicine.reason = reason;
    if (endDate) medicine.endDate = new Date(endDate);
    if (isActive !== undefined) medicine.isActive = isActive;

    await medicine.save();

    return res.status(200).json({
      message: "Medicine schedule updated successfully",
      data: medicine,
    });
  } catch (error) {
    console.error("Error updating medicine schedule:", error);
    return res.status(500).json({
      message: "Error updating medicine schedule",
      error: error.message,
    });
  }
};

// ===============================
// DELETE MEDICINE SCHEDULE
// ===============================
exports.deleteMedicineSchedule = async (req, res) => {
  try {
    const userId = req.user.id;
    const { medicineId } = req.params;

    const medicine = await MedicineSchedule.findOneAndDelete({
      _id: medicineId,
      userId,
    });

    if (!medicine) {
      return res.status(404).json({
        message: "Medicine schedule not found",
      });
    }

    return res.status(200).json({
      message: "Medicine schedule deleted successfully",
      data: medicine,
    });
  } catch (error) {
    console.error("Error deleting medicine schedule:", error);
    return res.status(500).json({
      message: "Error deleting medicine schedule",
      error: error.message,
    });
  }
};
