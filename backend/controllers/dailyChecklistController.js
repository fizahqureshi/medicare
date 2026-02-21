const DailyChecklist = require("../models/DailyChecklist");

// ===============================
// GET OR CREATE TODAY'S CHECKLIST
// ===============================
exports.getTodaysChecklist = async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checklist = await DailyChecklist.findOne({
      userId,
      date: today,
    });

    if (!checklist) {
      checklist = new DailyChecklist({
        userId,
        date: today,
      });
      await checklist.save();
    }

    return res.status(200).json({
      message: "Today's checklist retrieved successfully",
      data: checklist,
    });
  } catch (error) {
    console.error("Error fetching today's checklist:", error);
    return res.status(500).json({
      message: "Error fetching today's checklist",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE WATER INTAKE
// ===============================
exports.updateWaterIntake = async (req, res) => {
  try {
    const userId = req.user.id;
    const { glassesCompleted } = req.body;

    if (glassesCompleted === undefined) {
      return res.status(400).json({
        message: "Please provide glassesCompleted",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checklist = await DailyChecklist.findOne({
      userId,
      date: today,
    });

    if (!checklist) {
      checklist = new DailyChecklist({
        userId,
        date: today,
      });
    }

    checklist.waterIntake.completed = Math.min(
      glassesCompleted,
      checklist.waterIntake.target
    );

    await checklist.save();

    return res.status(200).json({
      message: "Water intake updated successfully",
      data: checklist,
    });
  } catch (error) {
    console.error("Error updating water intake:", error);
    return res.status(500).json({
      message: "Error updating water intake",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE EXERCISE
// ===============================
exports.updateExercise = async (req, res) => {
  try {
    const userId = req.user.id;
    const { minutesCompleted, isCompleted } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checklist = await DailyChecklist.findOne({
      userId,
      date: today,
    });

    if (!checklist) {
      checklist = new DailyChecklist({
        userId,
        date: today,
      });
    }

    if (minutesCompleted !== undefined) {
      checklist.exercise.completed = minutesCompleted;
    }

    if (isCompleted !== undefined) {
      checklist.exercise.isCompleted = isCompleted;
    }

    await checklist.save();

    return res.status(200).json({
      message: "Exercise updated successfully",
      data: checklist,
    });
  } catch (error) {
    console.error("Error updating exercise:", error);
    return res.status(500).json({
      message: "Error updating exercise",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE SLEEP
// ===============================
exports.updateSleep = async (req, res) => {
  try {
    const userId = req.user.id;
    const { hoursCompleted } = req.body;

    if (hoursCompleted === undefined) {
      return res.status(400).json({
        message: "Please provide hoursCompleted",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checklist = await DailyChecklist.findOne({
      userId,
      date: today,
    });

    if (!checklist) {
      checklist = new DailyChecklist({
        userId,
        date: today,
      });
    }

    checklist.sleep.completed = Math.min(hoursCompleted, 24);

    await checklist.save();

    return res.status(200).json({
      message: "Sleep updated successfully",
      data: checklist,
    });
  } catch (error) {
    console.error("Error updating sleep:", error);
    return res.status(500).json({
      message: "Error updating sleep",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE MEDICATION TAKEN
// ===============================
exports.updateMedicationStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { isCompleted, missedCount } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checklist = await DailyChecklist.findOne({
      userId,
      date: today,
    });

    if (!checklist) {
      checklist = new DailyChecklist({
        userId,
        date: today,
      });
    }

    if (isCompleted !== undefined) {
      checklist.medication.isCompleted = isCompleted;
    }

    if (missedCount !== undefined) {
      checklist.medication.missedCount = missedCount;
    }

    await checklist.save();

    return res.status(200).json({
      message: "Medication status updated successfully",
      data: checklist,
    });
  } catch (error) {
    console.error("Error updating medication status:", error);
    return res.status(500).json({
      message: "Error updating medication status",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE HEALTHY MEALS
// ===============================
exports.updateHealthyMeals = async (req, res) => {
  try {
    const userId = req.user.id;
    const { mealsCompleted } = req.body;

    if (mealsCompleted === undefined) {
      return res.status(400).json({
        message: "Please provide mealsCompleted",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checklist = await DailyChecklist.findOne({
      userId,
      date: today,
    });

    if (!checklist) {
      checklist = new DailyChecklist({
        userId,
        date: today,
      });
    }

    checklist.healthyMeals.completed = Math.min(
      mealsCompleted,
      checklist.healthyMeals.target
    );

    await checklist.save();

    return res.status(200).json({
      message: "Healthy meals updated successfully",
      data: checklist,
    });
  } catch (error) {
    console.error("Error updating healthy meals:", error);
    return res.status(500).json({
      message: "Error updating healthy meals",
      error: error.message,
    });
  }
};

// ===============================
// GET CHECKLIST HISTORY
// ===============================
exports.getChecklistHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    startDate.setHours(0, 0, 0, 0);

    const checklists = await DailyChecklist.find({
      userId,
      date: { $gte: startDate },
    }).sort({ date: -1 });

    return res.status(200).json({
      message: "Checklist history retrieved successfully",
      data: checklists,
    });
  } catch (error) {
    console.error("Error fetching checklist history:", error);
    return res.status(500).json({
      message: "Error fetching checklist history",
      error: error.message,
    });
  }
};
