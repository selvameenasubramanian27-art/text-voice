const express = require("express");
const router = express.Router();

// 🔥 TEST ROUTE
router.get("/test", (req, res) => {
  res.json({
    status: "success",
    message: "Auth API working perfectly 🚀"
  });
});

module.exports = router;

