const mongoose = require("mongoose");
const { ROLES, CATEGORIES } = require("../lib/constants");

module.exports = mongoose.model("User", new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, default: "user" },
  department: { type: String, enum: CATEGORIES },
}, { timestamps: true }));
