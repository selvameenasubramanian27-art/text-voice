const express = require("express");
const router = express.Router();
const multer = require("multer");
const { protect } = require("../middleware/authMiddleware");
const { extractTextFromPDF } = require("../controllers/pdfController");

// Configure multer for memory storage (we don't need to save the file, just parse it)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"), false);
    }
  }
});

router.post("/extract", protect, upload.single("pdf"), extractTextFromPDF);

module.exports = router;
