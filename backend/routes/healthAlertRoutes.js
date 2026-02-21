const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const {
  createHealthAlert,
  getActiveHealthAlerts,
  getCriticalHealthAlerts,
  getAllHealthAlerts,
  resolveHealthAlert,
  deleteHealthAlert,
  getEmergencyContactsForAlert,
} = require("../controllers/healthAlertController");

router.post("/create", protect, createHealthAlert);
router.get("/active", protect, getActiveHealthAlerts);
router.get("/critical", protect, getCriticalHealthAlerts);
router.get("/emergency-contacts", protect, getEmergencyContactsForAlert);
router.get("/", protect, getAllHealthAlerts);
router.put("/:alertId/resolve", protect, resolveHealthAlert);
router.delete("/:alertId", protect, deleteHealthAlert);

module.exports = router;
