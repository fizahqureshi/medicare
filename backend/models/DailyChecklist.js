const mongoose = require("mongoose");

const dailyChecklistSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        date: {
            type: Date,
            required: true,
            index: true,
        },
        waterIntake: {
            target: {
                type: Number,
                default: 8, // glasses
            },
            completed: {
                type: Number,
                default: 0,
            },
        },
        exercise: {
            target: {
                type: Number,
                default: 30, // minutes
            },
            completed: {
                type: Number,
                default: 0,
            },
            isCompleted: {
                type: Boolean,
                default: false,
            },
        },
        sleep: {
            target: {
                type: Number,
                default: 8, // hours
            },
            completed: {
                type: Number,
                default: 0,
            },
        },
        medication: {
            isCompleted: {
                type: Boolean,
                default: false,
            },
            missedCount: {
                type: Number,
                default: 0,
            },
        },
        healthyMeals: {
            target: {
                type: Number,
                default: 3,
            },
            completed: {
                type: Number,
                default: 0,
            },
        },
        notes: {
            type: String,
            default: "",
        },
        completionPercentage: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true }
);

// Calculate completion percentage
dailyChecklistSchema.pre("save", function (next) {
    let completed = 0;
    let total = 5;

    if (this.waterIntake.completed >= this.waterIntake.target) completed++;
    if (this.exercise.isCompleted) completed++;
    if (this.sleep.completed >= this.sleep.target) completed++;
    if (this.medication.isCompleted) completed++;
    if (this.healthyMeals.completed >= this.healthyMeals.target) completed++;

    this.completionPercentage = (completed / total) * 100;
    next();
});

module.exports = mongoose.model("DailyChecklist", dailyChecklistSchema);
