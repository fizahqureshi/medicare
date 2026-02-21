const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const {
  addBodyMetrics,
  getLatestMetrics,
  getMetricsHistory,
  getWeightProgress,
  updateBodyMetrics,
  deleteBodyMetrics,
} = require("../controllers/bodyMetricsController");

router.post("/add", protect, addBodyMetrics);
router.get("/latest", protect, getLatestMetrics);
router.get("/history", protect, getMetricsHistory);
router.get("/progress", protect, getWeightProgress);
router.put("/:metricsId", protect, updateBodyMetrics);
router.delete("/:metricsId", protect, deleteBodyMetrics);

module.exports = router;
