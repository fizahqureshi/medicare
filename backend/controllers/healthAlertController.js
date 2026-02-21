const HealthAlert = require("../models/HealthAlert");
const EmergencyContact = require("../models/EmergencyContact");

// ===============================
// CREATE HEALTH ALERT
// ===============================
exports.createHealthAlert = async (req, res) => {
  try {
    const userId = req.user.id;
    const { alertType, severity, description, measurementValue, normalRange } =
      req.body;

    if (!alertType || !description) {
      return res.status(400).json({
        message: "Please provide alertType and description",
      });
    }

    const validAlertTypes = [
      "HIGH_BLOOD_PRESSURE",
      "LOW_BLOOD_PRESSURE",
      "ABNORMAL_HEART_RATE",
      "HIGH_BLOOD_SUGAR",
      "LOW_BLOOD_SUGAR",
      "FEVER",
      "other",
    ];

    if (!validAlertTypes.includes(alertType)) {
      return res.status(400).json({
        message: "Invalid alert type",
      });
    }

    const healthAlert = new HealthAlert({
      userId,
      alertType,
      severity: severity || "Medium",
      description,
      measurementValue: measurementValue || "",
      normalRange: normalRange || "",
    });

    await healthAlert.save();

    return res.status(201).json({
      message: "Health alert created successfully",
      data: healthAlert,
    });
  } catch (error) {
    console.error("Error creating health alert:", error);
    return res.status(500).json({
      message: "Error creating health alert",
      error: error.message,
    });
  }
};

// ===============================
// GET ALL ACTIVE HEALTH ALERTS
// ===============================
exports.getActiveHealthAlerts = async (req, res) => {
  try {
    const userId = req.user.id;

    const alerts = await HealthAlert.find({
      userId,
      isResolved: false,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Active health alerts retrieved successfully",
      data: alerts,
    });
  } catch (error) {
    console.error("Error fetching active health alerts:", error);
    return res.status(500).json({
      message: "Error fetching active health alerts",
      error: error.message,
    });
  }
};

// ===============================
// GET CRITICAL HEALTH ALERTS
// ===============================
exports.getCriticalHealthAlerts = async (req, res) => {
  try {
    const userId = req.user.id;

    const criticalAlerts = await HealthAlert.find({
      userId,
      isResolved: false,
      severity: "Critical",
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Critical health alerts retrieved successfully",
      data: criticalAlerts,
    });
  } catch (error) {
    console.error("Error fetching critical health alerts:", error);
    return res.status(500).json({
      message: "Error fetching critical health alerts",
      error: error.message,
    });
  }
};

// ===============================
// GET ALL HEALTH ALERTS
// ===============================
exports.getAllHealthAlerts = async (req, res) => {
  try {
    const userId = req.user.id;

    const alerts = await HealthAlert.find({ userId }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "All health alerts retrieved successfully",
      data: alerts,
    });
  } catch (error) {
    console.error("Error fetching all health alerts:", error);
    return res.status(500).json({
      message: "Error fetching all health alerts",
      error: error.message,
    });
  }
};

// ===============================
// RESOLVE HEALTH ALERT
// ===============================
exports.resolveHealthAlert = async (req, res) => {
  try {
    const userId = req.user.id;
    const { alertId } = req.params;

    const alert = await HealthAlert.findOne({
      _id: alertId,
      userId,
    });

    if (!alert) {
      return res.status(404).json({
        message: "Health alert not found",
      });
    }

    alert.isResolved = true;
    alert.resolvedAt = new Date();
    await alert.save();

    return res.status(200).json({
      message: "Health alert resolved successfully",
      data: alert,
    });
  } catch (error) {
    console.error("Error resolving health alert:", error);
    return res.status(500).json({
      message: "Error resolving health alert",
      error: error.message,
    });
  }
};

// ===============================
// DELETE HEALTH ALERT
// ===============================
exports.deleteHealthAlert = async (req, res) => {
  try {
    const userId = req.user.id;
    const { alertId } = req.params;

    const alert = await HealthAlert.findOneAndDelete({
      _id: alertId,
      userId,
    });

    if (!alert) {
      return res.status(404).json({
        message: "Health alert not found",
      });
    }

    return res.status(200).json({
      message: "Health alert deleted successfully",
      data: alert,
    });
  } catch (error) {
    console.error("Error deleting health alert:", error);
    return res.status(500).json({
      message: "Error deleting health alert",
      error: error.message,
    });
  }
};

// ===============================
// GET EMERGENCY CONTACTS FOR ALERT NOTIFICATION
// ===============================
exports.getEmergencyContactsForAlert = async (req, res) => {
  try {
    const userId = req.user.id;

    const contacts = await EmergencyContact.find({
      userId,
    }).sort({ isPrimary: -1 });

    return res.status(200).json({
      message: "Emergency contacts retrieved for notification",
      data: contacts,
    });
  } catch (error) {
    console.error("Error fetching emergency contacts for alert:", error);
    return res.status(500).json({
      message: "Error fetching emergency contacts for alert",
      error: error.message,
    });
  }
};
