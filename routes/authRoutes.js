const express = require("express");
const router = express.Router();
const passport = require("passport");
const jwt = require("jsonwebtoken");
const { registerUser, authUser } = require("../controllers/authController");

router.post("/signup", registerUser);
router.post("/login", authUser);

// Google OAuth Routes
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get("/google/callback",
  passport.authenticate("google", { failureRedirect: "/login", session: false }),
  (req, res) => {
    // Generate JWT token for the authenticated user
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });

    // Redirect to frontend dashboard with token in URL hash (SPA approach)
    res.redirect(`/dashboard.html#token=${token}&email=${req.user.email}&name=${encodeURIComponent(req.user.name || "")}&avatar=${encodeURIComponent(req.user.avatar || "")}`);
  }
);

module.exports = router;
