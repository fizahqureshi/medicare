const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const {
  addMedicineSchedule,
  getTodaysMedicines,
  getAllMedicines,
  markMedicineTaken,
  markMedicineSkipped,
  updateMedicineSchedule,
  deleteMedicineSchedule,
} = require("../controllers/medicineScheduleController");

router.post("/add", protect, addMedicineSchedule);
router.get("/today", protect, getTodaysMedicines);
router.get("/", protect, getAllMedicines);
router.put("/:medicineId/taken", protect, markMedicineTaken);
router.put("/:medicineId/skipped", protect, markMedicineSkipped);
router.put("/:medicineId", protect, updateMedicineSchedule);
router.delete("/:medicineId", protect, deleteMedicineSchedule);

module.exports = router;
