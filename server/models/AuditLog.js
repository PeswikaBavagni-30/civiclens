const mongoose = require("mongoose");
module.exports = mongoose.model("AuditLog", new mongoose.Schema({
  issue: { type: mongoose.Schema.Types.ObjectId, ref: "Issue", required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  actorRole: { type: String, required: true },
  action: { type: String, required: true },
  from: String,
  to: String,
  note: String,
}, { timestamps: { createdAt: true, updatedAt: false } }));
