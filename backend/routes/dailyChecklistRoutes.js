const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const {
  getTodaysChecklist,
  updateWaterIntake,
  updateExercise,
  updateSleep,
  updateMedicationStatus,
  updateHealthyMeals,
  getChecklistHistory,
} = require("../controllers/dailyChecklistController");

router.get("/today", protect, getTodaysChecklist);
router.put("/water", protect, updateWaterIntake);
router.put("/exercise", protect, updateExercise);
router.put("/sleep", protect, updateSleep);
router.put("/medication", protect, updateMedicationStatus);
router.put("/meals", protect, updateHealthyMeals);
router.get("/history", protect, getChecklistHistory);

module.exports = router;
