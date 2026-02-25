const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const protect = require("../middlewares/authMiddleware");
const { getRecords, uploadRecord, createRecord, deleteRecord } = require("../controllers/recordController");

const router = express.Router();

const uploadDir = path.join(__dirname, "..", "uploads", "records");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext).replace(/\s+/g, "-");
    cb(null, `${Date.now()}-${baseName}${ext}`);
  },
});

const upload = multer({ storage });

router.get("/", protect, getRecords);
router.post("/upload", protect, upload.single("file"), uploadRecord);
router.post("/", protect, upload.single("file"), createRecord);
router.delete("/:id", protect, deleteRecord);

module.exports = router;
