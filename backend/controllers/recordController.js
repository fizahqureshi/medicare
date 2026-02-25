const MedicalRecord = require("../models/MedicalRecord");

exports.getRecords = async (req, res) => {
  try {
    const { recordType } = req.query;
    const filter = { user: req.userId };
    
    if (recordType) {
      filter.recordType = recordType;
    }
    
    const records = await MedicalRecord.find(filter).sort({ createdAt: -1 });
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

exports.createRecord = async (req, res) => {
  try {
    const {
      title,
      description,
      doctorId,
      doctorName,
      specialization,
      diagnosis,
      medicines,
      notes,
      recordType,
      visitDate,
      recordDate,
    } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const fileUrl = req.file ? `/uploads/records/${req.file.filename}` : "";

    const record = await MedicalRecord.create({
      user: req.userId,
      title,
      description: description || "",
      doctorId: doctorId || "",
      doctorName: doctorName || "",
      specialization: specialization || "",
      diagnosis: diagnosis || "",
      medicines: medicines || "",
      notes: notes || "",
      recordType: recordType || "Prescription",
      visitDate: visitDate ? new Date(visitDate) : new Date(),
      recordDate: recordDate ? new Date(recordDate) : new Date(),
      fileUrl,
    });

    res.status(201).json({
      message: "Record created successfully",
      record,
    });
  } catch (error) {
    console.error("createRecord error:", error);
    console.error("createRecord body:", req.body);
    console.error("createRecord userId:", req.userId);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

exports.deleteRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);

    if (!record) {
      return res.status(404).json({ message: "Record not found" });
    }

    if (record.user.toString() !== req.userId) {
      return res.status(403).json({ message: "Not authorized to delete this record" });
    }

    await MedicalRecord.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: "Record deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
