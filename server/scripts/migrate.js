// Upgrades v1 issues (pending/resolved, no geo) in place. Dry run unless --apply. Back up first.
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const Issue = require("../models/Issue");
const AuditLog = require("../models/AuditLog");
const { embed } = require("../services/embeddings");
const { CATEGORIES, dueDate } = require("../lib/constants");

const migrate = async (apply) => {
  const old = await Issue.collection.find({ embeddingModel: { $exists: false } }).toArray();
  let skipped = 0;
  for (const d of old) {
    if (typeof d.location?.lat !== "number" || typeof d.location?.lng !== "number") { skipped++; continue; }
    if (!apply) continue;
    const category = CATEGORIES.includes(d.category) ? d.category : "Other";
    const status = d.status === "resolved" ? "resolved" : "submitted";
    const created = d.createdAt || d._id.getTimestamp();
    const { vector, model } = await embed(`${d.title}. ${d.description}`);
    const set = {
      category, status, severity: "medium", upvotes: [], upvoteCount: 0, embedding: vector, embeddingModel: model,
      geo: { type: "Point", coordinates: [d.location.lng, d.location.lat] },
      // Open v1 reports get a fresh deadline, so they are not all escalated at once.
      dueAt: dueDate(category, "medium", status === "resolved" ? created : new Date()),
    };
    if (status === "resolved") set.resolvedAt = d.updatedAt || created;
    await Issue.collection.updateOne({ _id: d._id }, { $set: set });
    await AuditLog.create({ issue: d._id, actorRole: "system", action: "migrated", to: status });
  }
  console.log(`${apply ? "Migrated" : "Would migrate"} ${old.length - skipped}; skipped ${skipped} without a location`);
};
module.exports = { migrate };
if (require.main === module) mongoose.connect(process.env.MONGO_URI, { autoIndex: false }).then(() => migrate(process.argv.includes("--apply")))
  .catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
