const BodyMetrics = require("../models/BodyMetrics");

// ===============================
// ADD BODY METRICS ENTRY
// ===============================
exports.addBodyMetrics = async (req, res) => {
  try {
    const userId = req.user.id;
    const { weight, height, waist, chest, hips, notes } = req.body;

    if (!weight) {
      return res.status(400).json({
        message: "Weight is required",
      });
    }

    if (weight <= 0 || weight > 300) {
      return res.status(400).json({
        message: "Please enter a valid weight (between 0-300 kg)",
      });
    }

    const metrics = new BodyMetrics({
      userId,
      weight,
      height: height || null,
      waist: waist || null,
      chest: chest || null,
      hips: hips || null,
      notes: notes || "",
    });

    await metrics.save();

    return res.status(201).json({
      message: "Body metrics recorded successfully",
      data: metrics,
    });
  } catch (error) {
    console.error("Error adding body metrics:", error);
    return res.status(500).json({
      message: "Error adding body metrics",
      error: error.message,
    });
  }
};

// ===============================
// GET LATEST BODY METRICS
// ===============================
exports.getLatestMetrics = async (req, res) => {
  try {
    const userId = req.user.id;

    const metrics = await BodyMetrics.findOne({ userId }).sort({
      recordDate: -1,
    });

    if (!metrics) {
      return res.status(404).json({
        message: "No body metrics found",
        data: null,
      });
    }

    return res.status(200).json({
      message: "Latest metrics retrieved successfully",
      data: metrics,
    });
  } catch (error) {
    console.error("Error fetching latest metrics:", error);
    return res.status(500).json({
      message: "Error fetching latest metrics",
      error: error.message,
    });
  }
};

// ===============================
// GET METRICS HISTORY
// ===============================
exports.getMetricsHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 30 } = req.query;

    const metrics = await BodyMetrics.find({ userId })
      .sort({ recordDate: -1 })
      .limit(parseInt(limit));

    return res.status(200).json({
      message: "Metrics history retrieved successfully",
      data: metrics,
    });
  } catch (error) {
    console.error("Error fetching metrics history:", error);
    return res.status(500).json({
      message: "Error fetching metrics history",
      error: error.message,
    });
  }
};

// ===============================
// GET WEIGHT PROGRESS
// ===============================
exports.getWeightProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const metrics = await BodyMetrics.find({
      userId,
      recordDate: { $gte: startDate },
    })
      .sort({ recordDate: 1 })
      .select("weight recordDate");

    if (metrics.length === 0) {
      return res.status(404).json({
        message: "No weight data available for the period",
        data: [],
      });
    }

    const weightChange = metrics[metrics.length - 1].weight - metrics[0].weight;

    return res.status(200).json({
      message: "Weight progress retrieved successfully",
      data: {
        entries: metrics,
        startWeight: metrics[0].weight,
        currentWeight: metrics[metrics.length - 1].weight,
        weightChange,
        days: parseInt(days),
      },
    });
  } catch (error) {
    console.error("Error fetching weight progress:", error);
    return res.status(500).json({
      message: "Error fetching weight progress",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE BODY METRICS ENTRY
// ===============================
exports.updateBodyMetrics = async (req, res) => {
  try {
    const userId = req.user.id;
    const { metricsId } = req.params;
    const { weight, height, waist, chest, hips, notes } = req.body;

    const metrics = await BodyMetrics.findOne({
      _id: metricsId,
      userId,
    });

    if (!metrics) {
      return res.status(404).json({
        message: "Body metrics entry not found",
      });
    }

    if (weight) {
      if (weight <= 0 || weight > 300) {
        return res.status(400).json({
          message: "Please enter a valid weight",
        });
      }
      metrics.weight = weight;
    }

    if (height) metrics.height = height;
    if (waist !== undefined) metrics.waist = waist;
    if (chest !== undefined) metrics.chest = chest;
    if (hips !== undefined) metrics.hips = hips;
    if (notes !== undefined) metrics.notes = notes;

    await metrics.save();

    return res.status(200).json({
      message: "Body metrics updated successfully",
      data: metrics,
    });
  } catch (error) {
    console.error("Error updating body metrics:", error);
    return res.status(500).json({
      message: "Error updating body metrics",
      error: error.message,
    });
  }
};

// ===============================
// DELETE BODY METRICS ENTRY
// ===============================
exports.deleteBodyMetrics = async (req, res) => {
  try {
    const userId = req.user.id;
    const { metricsId } = req.params;

    const metrics = await BodyMetrics.findOneAndDelete({
      _id: metricsId,
      userId,
    });

    if (!metrics) {
      return res.status(404).json({
        message: "Body metrics entry not found",
      });
    }

    return res.status(200).json({
      message: "Body metrics deleted successfully",
      data: metrics,
    });
  } catch (error) {
    console.error("Error deleting body metrics:", error);
    return res.status(500).json({
      message: "Error deleting body metrics",
      error: error.message,
    });
  }
};
