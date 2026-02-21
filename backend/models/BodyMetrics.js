const mongoose = require("mongoose");

const bodyMetricsSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        weight: {
            type: Number,
            required: true, // in kg
        },
        height: {
            type: Number,
            default: null, // in cm (only needed once for BMI calculation)
        },
        bmi: {
            type: Number,
            default: null,
        },
        waist: {
            type: Number,
            default: null, // in cm
        },
        chest: {
            type: Number,
            default: null, // in cm
        },
        hips: {
            type: Number,
            default: null, // in cm
        },
        notes: {
            type: String,
            default: "",
        },
        recordDate: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

// Calculate BMI before saving
bodyMetricsSchema.pre("save", function (next) {
    if (this.weight && this.height) {
        this.bmi = this.weight / ((this.height / 100) * (this.height / 100));
        this.bmi = parseFloat(this.bmi.toFixed(2));
    }
    next();
});

module.exports = mongoose.model("BodyMetrics", bodyMetricsSchema);
