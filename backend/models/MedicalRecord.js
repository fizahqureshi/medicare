const mongoose = require("mongoose");

const medicalRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    fileUrl: {
      type: String,
      default: "",
    },
    recordDate: {
      type: Date,
      default: Date.now,
    },
    doctorId: {
      type: String,
      default: "",
    },
    doctorName: {
      type: String,
      default: "",
    },
    specialization: {
      type: String,
      default: "",
    },
    diagnosis: {
      type: String,
      default: "",
    },
    medicines: {
      type: String,
      default: "",
    },
    notes: {
      type: String,
      default: "",
    },
    recordType: {
      type: String,
      enum: ["Prescription", "Report", "Lab Test", "Vaccination"],
      default: "Prescription",
    },
    visitDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicalRecord", medicalRecordSchema);
