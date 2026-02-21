const User = require("../models/User");
const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");

const buildUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
});

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(buildUserResponse(user));
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user: buildUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

exports.getDashboardSummary = async (req, res) => {
  try {
    const today = new Date();

    const [user, upcomingCount, historyCount, recordsCount] = await Promise.all([
      User.findById(req.userId).select("name email phone"),
      Appointment.countDocuments({
        user: req.userId,
        date: { $gte: today },
        status: { $in: ["Pending", "Confirmed"] },
      }),
      Appointment.countDocuments({
        user: req.userId,
        $or: [{ date: { $lt: today } }, { status: { $in: ["Completed", "Cancelled"] } }],
      }),
      MedicalRecord.countDocuments({ user: req.userId }),
    ]);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      user: buildUserResponse(user),
      stats: {
        upcomingAppointments: upcomingCount,
        appointmentHistory: historyCount,
        medicalRecords: recordsCount,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
