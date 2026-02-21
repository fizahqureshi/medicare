const MedicalRecord = require("../models/MedicalRecord");

exports.getRecords = async (req, res) => {
  try {
    const records = await MedicalRecord.find({ user: req.userId }).sort({ createdAt: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

exports.uploadRecord = async (req, res) => {
  try {
    const { title, description, recordDate } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Record title is required" });
    }

    const fileUrl = req.file ? `/uploads/records/${req.file.filename}` : "";

    const record = await MedicalRecord.create({
      user: req.userId,
      title,
      description: description || "",
      fileUrl,
      recordDate: recordDate ? new Date(recordDate) : new Date(),
    });

    res.status(201).json({
      message: "Medical record uploaded successfully",
      record,
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
