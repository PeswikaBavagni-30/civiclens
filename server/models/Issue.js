const mongoose = require("mongoose");
const { CATEGORIES, SEVERITIES, STATUSES } = require("../lib/constants");
const ref = { type: mongoose.Schema.Types.ObjectId, ref: "User" };

const schema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, enum: CATEGORIES, required: true },
  severity: { type: String, enum: SEVERITIES, default: "medium" },
  location: { lat: { type: Number, required: true }, lng: { type: Number, required: true } },
  geo: { type: { type: String, enum: ["Point"], default: "Point" }, coordinates: [Number] },
  image: String,
  resolvedImage: String,
  status: { type: String, enum: STATUSES, default: "submitted" },
  reportedBy: { ...ref, index: true },
  assignedTo: ref,
  upvotes: [ref],
  upvoteCount: { type: Number, default: 0 },
  dueAt: Date,
  escalatedAt: Date,
  resolvedAt: Date,
  embedding: { type: [Number], select: false },
  embeddingModel: String,
  ai: { category: String, severity: String, confidence: Number, provider: String },
}, { timestamps: true });

schema.pre("validate", function () {
  if (this.location?.lat != null) this.geo = { type: "Point", coordinates: [this.location.lng, this.location.lat] };
});
schema.index({ geo: "2dsphere" });
schema.index({ createdAt: -1 });
schema.index({ status: 1, createdAt: -1 });
schema.index({ category: 1, status: 1, createdAt: -1 });
schema.index({ assignedTo: 1, status: 1 });
schema.index({ status: 1, dueAt: 1 });
schema.index({ upvoteCount: -1, createdAt: -1 });
module.exports = mongoose.model("Issue", schema);
