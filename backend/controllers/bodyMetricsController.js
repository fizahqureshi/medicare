const BodyMetrics = require("../models/BodyMetrics");

const getRequestUserId = (req) => req?.user?.id || req?.userId || null;
// ADD BODY METRICS ENTRY
exports.addBodyMetrics = async (req, res) => {
  try {
    const userId = getRequestUserId(req);
    const { weight, height, waist, chest, hips, notes } = req.body;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized user",
      });
    }

    const parseOptionalNumber = (value) => {
      if (value === null || value === undefined || value === "") {
        return null;
      }

      const parsedValue = Number(value);
      return Number.isFinite(parsedValue) ? parsedValue : NaN;
    };

    const parsedWeight = Number(weight);
    const parsedHeight = parseOptionalNumber(height);
    const parsedWaist = parseOptionalNumber(waist);
    const parsedChest = parseOptionalNumber(chest);
    const parsedHips = parseOptionalNumber(hips);

    if (weight === undefined || weight === null || weight === "" || !Number.isFinite(parsedWeight)) {
      return res.status(400).json({
        message: "Please enter a valid weight",
      });
    }

    if (parsedWeight <= 0 || parsedWeight > 300) {
      return res.status(400).json({
        message: "Please enter a valid weight (between 0-300 kg)",
      });
    }

    if ([parsedHeight, parsedWaist, parsedChest, parsedHips].some(Number.isNaN)) {
      return res.status(400).json({
        message: "Please enter valid numeric values for measurements",
      });
    }

    const metrics = new BodyMetrics({
      userId,
      weight: parsedWeight,
      height: parsedHeight,
      waist: parsedWaist,
      chest: parsedChest,
      hips: parsedHips,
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
// GET LATEST BODY METRICS
exports.getLatestMetrics = async (req, res) => {
  try {
    const userId = getRequestUserId(req);

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized user",
      });
    }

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

// GET METRICS HISTORY
exports.getMetricsHistory = async (req, res) => {
  try {
    const userId = getRequestUserId(req);
    const { limit = 30 } = req.query;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized user",
      });
    }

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
// GET WEIGHT PROGRESS
exports.getWeightProgress = async (req, res) => {
  try {
    const userId = getRequestUserId(req);
    const { days = 30 } = req.query;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized user",
      });
    }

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

// UPdate BODY METRICS ENTRY

exports.updateBodyMetrics = async (req, res) => {
  try {
    const userId = getRequestUserId(req);
    const { metricsId } = req.params;
    const { weight, height, waist, chest, hips, notes } = req.body;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized user",
      });
    }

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

// DELETE BODY METRICS ENTRY
exports.deleteBodyMetrics = async (req, res) => {
  try {
    const userId = getRequestUserId(req);
    const { metricsId } = req.params;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized user",
      });
    }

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
