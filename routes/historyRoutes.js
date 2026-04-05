const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getHistory, saveHistory, deleteHistory } = require("../controllers/historyController");

router.route("/")
  .get(protect, getHistory)
  .post(protect, saveHistory);

router.route("/:id")
  .delete(protect, deleteHistory);

module.exports = router;
