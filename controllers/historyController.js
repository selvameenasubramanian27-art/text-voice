const History = require("../models/History");

const getHistory = async (req, res) => {
  try {
    const history = await History.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const saveHistory = async (req, res) => {
  try {
    const { title, textContent, sourceType } = req.body;

    if (!textContent) {
      return res.status(400).json({ message: "Text content is required" });
    }

    const historyRecord = new History({
      user: req.user._id,
      title: title || "Untitled",
      textContent,
      sourceType: sourceType || "text"
    });

    const createdHistory = await historyRecord.save();
    res.status(201).json(createdHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteHistory = async (req, res) => {
  try {
    const historyId = req.params.id;
    const history = await History.findById(historyId);

    if (!history) {
      return res.status(404).json({ message: "History not found" });
    }

    if (history.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized to delete this history" });
    }

    await History.findByIdAndDelete(historyId);
    res.json({ message: "History removed" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

module.exports = { getHistory, saveHistory, deleteHistory };
