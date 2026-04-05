const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`\n❌ MongoDB Connection Error: ${error.message}`);
    console.error("Make sure your current IP address is whitelisted in MongoDB Atlas 'Network Access'!\n");
    // We remove process.exit(1) here so the local server stays alive even if DB fails to connect.
  }
};

module.exports = connectDB;
