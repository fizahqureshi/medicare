const mongoose = require("mongoose");

const medicineScheduleSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        medicineName: {
            type: String,
            required: true,
        },
        dosage: {
            type: String,
            required: true, // e.g., "1 tablet", "2 spoons"
        },
        frequency: {
            type: String,
            enum: ["Once Daily", "Twice Daily", "Thrice Daily", "Four Times Daily", "As Needed"],
            required: true,
        },
        times: {
            type: [String], // e.g., ["08:00", "14:00", "20:00"]
            required: true,
        },
        reason: {
            type: String,
            default: "", // why this medicine
        },
        startDate: {
            type: Date,
            required: true,
        },
        endDate: {
            type: Date,
            default: null,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        takenLog: [
            {
                date: {
                    type: Date,
                    default: Date.now,
                },
                takenAt: {
                    type: String, // time when taken
                    default: "",
                },
                status: {
                    type: String,
                    enum: ["taken", "skipped", "pending"],
                    default: "pending",
                },
            },
        ],
    },
    { timestamps: true }
);

module.exports = mongoose.model("MedicineSchedule", medicineScheduleSchema);
