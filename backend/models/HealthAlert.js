const mongoose = require("mongoose");

const healthAlertSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        alertType: {
            type: String,
            enum: ["HIGH_BLOOD_PRESSURE", "LOW_BLOOD_PRESSURE", "ABNORMAL_HEART_RATE", "HIGH_BLOOD_SUGAR", "LOW_BLOOD_SUGAR", "FEVER", "other"],
            required: true,
        },
        severity: {
            type: String,
            enum: ["Critical", "High", "Medium", "Low"],
            default: "Medium",
        },
        description: {
            type: String,
            required: true,
        },
        measurementValue: {
            type: String,
            default: "",
        },
        normalRange: {
            type: String,
            default: "",
        },
        isResolved: {
            type: Boolean,
            default: false,
        },
        resolvedAt: {
            type: Date,
            default: null,
        },
        notificationSent: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("HealthAlert", healthAlertSchema);
