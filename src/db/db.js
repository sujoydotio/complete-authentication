const mongoose = require("mongoose");

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("DB is connected successfully");
  } catch (err) {
    console.error("Error in connectDB:", err);
  }
}

module.exports = connectDB;
