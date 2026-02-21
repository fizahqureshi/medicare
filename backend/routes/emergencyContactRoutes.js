const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const {
  addEmergencyContact,
  getEmergencyContacts,
  getPrimaryEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
} = require("../controllers/emergencyContactController");

router.post("/add", protect, addEmergencyContact);
router.get("/", protect, getEmergencyContacts);
router.get("/primary", protect, getPrimaryEmergencyContact);
router.put("/:contactId", protect, updateEmergencyContact);
router.delete("/:contactId", protect, deleteEmergencyContact);

module.exports = router;
