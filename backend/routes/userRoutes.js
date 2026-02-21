const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const { getProfile, updateProfile, getDashboardSummary } = require("../controllers/userController");

router.get("/profile", protect, getProfile);
router.get("/dashboard", protect, getDashboardSummary);
router.put("/update", protect, updateProfile);

module.exports = router;
