const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const session = require("express-session");
const passport = require("passport");
const connectDB = require("./config/db");

dotenv.config();

// Passport Config
require("./config/passport");

// Connect to MongoDB
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Express Session Middleware required for Passport OAuth
app.use(
  session({
    secret: process.env.JWT_SECRET || "fallback_secret",
    resave: false,
    saveUninitialized: false,
  })
);

// Passport Middleware
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/pdf", require("./routes/pdfRoutes"));
app.use("/api/history", require("./routes/historyRoutes"));

// Serve Frontend
const frontendPath = path.join(__dirname, "..", "frontend");
app.use(express.static(frontendPath));

app.get("/", (req, res) => {
  res.sendFile(path.join(frontendPath, "landing.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(frontendPath, "login.html"));
});

app.get("/signup", (req, res) => {
  res.sendFile(path.join(frontendPath, "signup.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(frontendPath, "dashboard.html"));
});

app.get("/history", (req, res) => {
  res.sendFile(path.join(frontendPath, "history.html"));
});

// Create gTTS endpoint for audio export (optional/bonus feature)
const gtts = require('gtts');

app.post("/api/tts/export", (req, res) => {
  const { text, lang = 'en' } = req.body;
  if (!text) {
    return res.status(400).json({ message: "Text is required" });
  }

  try {
    const gttsInstance = new gtts(text, lang);
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': 'attachment; filename="speech.mp3"',
    });
    gttsInstance.stream().pipe(res);
  } catch (error) {
    res.status(500).json({ message: "Error generating audio", error: error.message });
  }
});


app.listen(PORT, "127.0.0.1", () => {
  console.log(`🚀 Server running on http://127.0.0.1:${PORT}`);
});
