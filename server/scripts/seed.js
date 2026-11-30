// Fills an EMPTY database with clearly labelled sample data. Never deletes anything.
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Issue = require("../models/Issue");
const AuditLog = require("../models/AuditLog");
const { embed } = require("../services/embeddings");
const { dueDate } = require("../lib/constants");

const SAMPLES = {
  Roads: ["Deep pothole near bus stop", "Broken footpath outside market", "Traffic signal not working", "Damaged speed breaker", "Road caved in after rain"],
  Sanitation: ["Garbage pile not collected", "Overflowing drain on main street", "Broken public dustbin", "Sewage smell near park", "Illegal waste dumping"],
  Electricity: ["Streetlight not working", "Loose wire hanging from pole", "Frequent power cuts in colony", "Transformer sparking", "Streetlights on all day"],
  "Water Supply": ["Pipe leaking for days", "No drinking water since morning", "Muddy water from taps", "Low water pressure", "Broken valve wasting water"],
};
const FLOW = ["submitted", "verified", "assigned", "in_progress", "resolved", "closed"];

const seed = async () => {
  if (await User.exists({}) || await Issue.exists({})) throw new Error("Database is not empty; refusing to seed");
  const password = await bcrypt.hash(process.env.DEMO_PASSWORD || "Demo@12345", 10);
  const mk = (name, email, role, department) => User.create({ name, email, role, department, password });
  const admin = await mk("Demo Admin", "admin@civiclens.demo", "admin");
  const citizen = await mk("Demo Citizen", "citizen@civiclens.demo", "user");
  const other = await mk("Sample Resident", "resident@civiclens.demo", "user");
  const officers = {};
  for (const c of Object.keys(SAMPLES)) officers[c] = await mk(`${c} Officer`, `${c.split(" ")[0].toLowerCase()}@civiclens.demo`, "officer", c);
  let n = 0;
  for (let round = 0; round < 3; round++) for (const [category, titles] of Object.entries(SAMPLES)) for (const title of titles) {
    const k = n++;
    const severity = ["medium", "high", "low", "medium", "critical"][(k + round) % 5];
    const steps = 1 + ((k * 5 + round) % 6);
    const createdAt = new Date(Date.now() - ((k * 11) % 29 + 0.5) * 86400e3);
    const description = `[Sample data] ${title}. Residents have asked for this to be looked at.`;
    const { vector, model } = await embed(`${title}. ${description}`);
    const resolvedAt = steps >= 5 ? new Date(Math.min(Date.now(), createdAt.getTime() + (6 + (k * 13) % 90) * 3600e3)) : undefined;
    const issue = await Issue.create({
      title, description, category, severity, status: FLOW[steps - 1],
      location: { lat: 17.385 + (((k * 37) % 100) - 50) / 900, lng: 78.4867 + (((k * 61) % 100) - 50) / 900 },
      reportedBy: k % 3 ? other._id : citizen._id, assignedTo: steps >= 3 ? officers[category]._id : undefined,
      upvotes: k % 3 ? [citizen._id] : [], upvoteCount: k % 3 ? 1 : 0,
      createdAt, dueAt: dueDate(category, severity, createdAt), resolvedAt, embedding: vector, embeddingModel: model,
    });
    const end = resolvedAt || new Date(createdAt.getTime() + 4 * 3600e3);
    await AuditLog.insertMany(FLOW.slice(0, steps).map((to, i) => {
      const role = i === 0 || i === 5 ? "user" : i < 3 ? "admin" : "officer";
      return { issue: issue._id, actor: { user: issue.reportedBy, admin: admin._id, officer: officers[category]._id }[role],
        actorRole: role, action: i === 0 ? "submitted" : i === 2 ? "assigned" : "status", from: FLOW[i - 1], to,
        createdAt: new Date(createdAt.getTime() + ((end - createdAt) * i) / 5) };
    }));
  }
  console.log(`Seeded ${n} sample issues`);
};
module.exports = { seed };
if (require.main === module) mongoose.connect(process.env.MONGO_URI).then(seed)
  .catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
