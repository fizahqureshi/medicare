const mongoose = require("mongoose");

const emergencyContactSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        name: {
            type: String,
            required: true,
        },
        relationship: {
            type: String,
            enum: ["Parent", "Sibling", "Spouse", "Child", "Friend", "Other"],
            required: true,
        },
        phone: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            default: "",
        },
        isPrimary: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("EmergencyContact", emergencyContactSchema);
