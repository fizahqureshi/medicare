const EmergencyContact = require("../models/EmergencyContact");

// ===============================
// ADD EMERGENCY CONTACT
// ===============================
exports.addEmergencyContact = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, relationship, phone, email, isPrimary } = req.body;

    if (!name || !relationship || !phone) {
      return res.status(400).json({
        message: "Please provide name, relationship, and phone number",
      });
    }

    // Validate phone format
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone.replace(/\D/g, ""))) {
      return res.status(400).json({
        message: "Please provide a valid 10-digit phone number",
      });
    }

    // If setting as primary, unset other primary contacts
    if (isPrimary) {
      await EmergencyContact.updateMany(
        { userId, isPrimary: true },
        { isPrimary: false }
      );
    }

    const emergencyContact = new EmergencyContact({
      userId,
      name,
      relationship,
      phone,
      email: email || "",
      isPrimary: isPrimary || false,
    });

    await emergencyContact.save();

    return res.status(201).json({
      message: "Emergency contact added successfully",
      data: emergencyContact,
    });
  } catch (error) {
    console.error("Error adding emergency contact:", error);
    return res.status(500).json({
      message: "Error adding emergency contact",
      error: error.message,
    });
  }
};

// ===============================
// GET ALL EMERGENCY CONTACTS
// ===============================
exports.getEmergencyContacts = async (req, res) => {
  try {
    const userId = req.user.id;

    const contacts = await EmergencyContact.find({ userId }).sort({
      isPrimary: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      message: "Emergency contacts retrieved successfully",
      data: contacts,
    });
  } catch (error) {
    console.error("Error fetching emergency contacts:", error);
    return res.status(500).json({
      message: "Error fetching emergency contacts",
      error: error.message,
    });
  }
};

// ===============================
// GET PRIMARY EMERGENCY CONTACT
// ===============================
exports.getPrimaryEmergencyContact = async (req, res) => {
  try {
    const userId = req.user.id;

    const primaryContact = await EmergencyContact.findOne({
      userId,
      isPrimary: true,
    });

    if (!primaryContact) {
      return res.status(404).json({
        message: "No primary emergency contact found",
        data: null,
      });
    }

    return res.status(200).json({
      message: "Primary emergency contact retrieved successfully",
      data: primaryContact,
    });
  } catch (error) {
    console.error("Error fetching primary emergency contact:", error);
    return res.status(500).json({
      message: "Error fetching primary emergency contact",
      error: error.message,
    });
  }
};

// ===============================
// UPDATE EMERGENCY CONTACT
// ===============================
exports.updateEmergencyContact = async (req, res) => {
  try {
    const userId = req.user.id;
    const { contactId } = req.params;
    const { name, relationship, phone, email, isPrimary } = req.body;

    const contact = await EmergencyContact.findOne({
      _id: contactId,
      userId,
    });

    if (!contact) {
      return res.status(404).json({
        message: "Emergency contact not found",
      });
    }

    // Validate phone if provided
    if (phone) {
      const phoneRegex = /^[0-9]{10}$/;
      if (!phoneRegex.test(phone.replace(/\D/g, ""))) {
        return res.status(400).json({
          message: "Please provide a valid 10-digit phone number",
        });
      }
      contact.phone = phone;
    }

    if (name) contact.name = name;
    if (relationship) contact.relationship = relationship;
    if (email !== undefined) contact.email = email;

    // If setting as primary, unset other primary contacts
    if (isPrimary && !contact.isPrimary) {
      await EmergencyContact.updateMany(
        { userId, _id: { $ne: contactId }, isPrimary: true },
        { isPrimary: false }
      );
    }
    contact.isPrimary = isPrimary !== undefined ? isPrimary : contact.isPrimary;

    await contact.save();

    return res.status(200).json({
      message: "Emergency contact updated successfully",
      data: contact,
    });
  } catch (error) {
    console.error("Error updating emergency contact:", error);
    return res.status(500).json({
      message: "Error updating emergency contact",
      error: error.message,
    });
  }
};

// ===============================
// DELETE EMERGENCY CONTACT
// ===============================
exports.deleteEmergencyContact = async (req, res) => {
  try {
    const userId = req.user.id;
    const { contactId } = req.params;

    const contact = await EmergencyContact.findOneAndDelete({
      _id: contactId,
      userId,
    });

    if (!contact) {
      return res.status(404).json({
        message: "Emergency contact not found",
      });
    }

    return res.status(200).json({
      message: "Emergency contact deleted successfully",
      data: contact,
    });
  } catch (error) {
    console.error("Error deleting emergency contact:", error);
    return res.status(500).json({
      message: "Error deleting emergency contact",
      error: error.message,
    });
  }
};
