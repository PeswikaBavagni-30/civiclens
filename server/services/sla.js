const cron = require("node-cron");
const Issue = require("../models/Issue");
const AuditLog = require("../models/AuditLog");
const { OPEN_STATUSES } = require("../lib/constants");
const { issueChanged } = require("./notify");

const escalateOverdue = async (now = new Date()) => {
  let count = 0;
  for (;;) {
    // One atomic claim per issue, so parallel servers never escalate it twice.
    const issue = await Issue.findOneAndUpdate(
      { status: { $in: OPEN_STATUSES }, dueAt: { $lt: now }, escalatedAt: null },
      { $set: { escalatedAt: now } }, { returnDocument: "after" });
    if (!issue) return count;
    await AuditLog.create({ issue: issue._id, actorRole: "system", action: "escalated", note: "SLA deadline passed" });
    issueChanged(issue, "escalated");
    count++;
  }
};
const start = () => cron.schedule("*/5 * * * *", () => escalateOverdue().catch((e) => console.error("SLA job:", e.message)));
module.exports = { escalateOverdue, start };
