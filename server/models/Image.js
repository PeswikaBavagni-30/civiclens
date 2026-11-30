const mongoose = require("mongoose");
module.exports = mongoose.model("Image", new mongoose.Schema({ name: { type: String, unique: true }, mime: String, data: Buffer }, { timestamps: true }));
