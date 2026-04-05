const mongoose = require("mongoose");

const historySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    title: {
      type: String,
      required: true,
      default: "Untitled",
    },
    textContent: {
      type: String,
      required: true,
    },
    sourceType: {
      type: String,
      enum: ["text", "pdf"],
      default: "text",
    },
  },
  { timestamps: true }
);

const History = mongoose.model("History", historySchema);
module.exports = History;
