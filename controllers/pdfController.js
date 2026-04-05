const pdfParse = require("pdf-parse");

const extractTextFromPDF = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const dataBuffer = req.file.buffer;
    const data = await pdfParse(dataBuffer);

    if (!data.text || data.text.trim() === '') {
      return res.status(400).json({ message: "The uploaded PDF appears to be empty or contains no readable text." });
    }

    res.json({ text: data.text });
  } catch (error) {
    console.error("PDF Parsing Error:", error);
    res.status(500).json({ message: "Failed to read PDF file. It might be corrupted or protected.", error: error.message });
  }
};

module.exports = { extractTextFromPDF };
