const jwt = require("jsonwebtoken");
const Issue = require("../models/Issue");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { ApiError } = require("../lib/errors");
const { OPEN_STATUSES, TRANSITIONS, ASSIGNABLE, dueDate } = require("../lib/constants");
const { saveImage } = require("../services/storage");
const { triage } = require("../services/triage");
const { embed } = require("../services/embeddings");
const { findDuplicates } = require("../services/duplicates");
const { issueChanged } = require("../services/notify");

const idOf = (v) => (v == null ? null : String(v._id || v));
const isOverdue = (i) => OPEN_STATUSES.includes(i.status) && i.dueAt && i.dueAt < new Date();

// Reporter identity is visible to staff only.
const view = (i, viewer) => {
  const out = {
    _id: i._id, title: i.title, description: i.description, category: i.category, severity: i.severity,
    location: i.location, image: i.image, resolvedImage: i.resolvedImage, status: i.status,
    upvotes: i.upvoteCount || 0, dueAt: i.dueAt, escalated: !!i.escalatedAt, overdue: !!isOverdue(i),
    createdAt: i.createdAt, resolvedAt: i.resolvedAt,
    mine: !!viewer && idOf(i.reportedBy) === idOf(viewer),
    upvoted: !!viewer && (i.upvotes || []).some((u) => idOf(u) === idOf(viewer)),
    assignedToMe: !!viewer && idOf(i.assignedTo) === idOf(viewer),
  };
  if (viewer && viewer.role !== "user") {
    out.reporter = i.reportedBy?.name;
    out.assignee = i.assignedTo?.name;
    out.ai = i.ai?.provider ? i.ai : undefined;
  }
  return out;
};

const buildFilter = (f) => {
  const and = [];
  if (f.status) and.push({ status: f.status === "open" ? { $in: OPEN_STATUSES } : f.status });
  if (f.category) and.push({ category: f.category });
  if (f.severity) and.push({ severity: f.severity });
  if (f.overdue === "true") and.push({ status: { $in: OPEN_STATUSES }, dueAt: { $lt: new Date() } });
  if (f.q) {
    const rx = { $regex: f.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    and.push({ $or: [{ title: rx }, { description: rx }] });
  }
  return and.length ? { $and: and } : {};
};
const SORT = { newest: { createdAt: -1 }, upvotes: { upvoteCount: -1, createdAt: -1 }, due: { dueAt: 1 } };

const list = async (req, res, scope = {}) => {
  const { page, limit, sort } = req.filters;
  const where = { ...scope, ...buildFilter(req.filters) };
  const [docs, total] = await Promise.all([
    Issue.find(where).sort(SORT[sort]).skip((page - 1) * limit).limit(limit)
      .populate("reportedBy assignedTo", "name").lean(),
    Issue.countDocuments(where),
  ]);
  res.json({ issues: docs.map((i) => view(i, req.user)), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};
exports.list = (req, res) => list(req, res);
exports.mine = (req, res) => list(req, res, { reportedBy: req.user._id });
exports.assigned = (req, res) => list(req, res, { assignedTo: req.user._id });

exports.map = async (req, res) => {
  const issues = await Issue.find({ status: { $ne: "rejected" } })
    .select("title category severity status location").sort({ createdAt: -1 }).limit(2000).lean();
  res.json({ issues });
};

const load = async (id) => {
  const issue = await Issue.findById(id).populate("reportedBy assignedTo", "name");
  if (!issue) throw new ApiError(404, "Issue not found");
  return issue;
};
const log = (issue, req, action, extra = {}) =>
  AuditLog.create({ issue: issue._id, actor: req.user._id, actorRole: req.user.role, action, ...extra });

// Applies a change only if the status has not moved since it was read.
const change = async (issue, update) => {
  const saved = await Issue.findOneAndUpdate({ _id: issue._id, status: issue.status }, update, { returnDocument: "after" });
  if (!saved) throw new ApiError(409, "This issue was just changed by someone else. Reload and try again.");
  return saved;
};

exports.get = async (req, res) => {
  const issue = await load(req.params.id);
  const staff = req.user && req.user.role !== "user";
  const logs = await AuditLog.find({ issue: issue._id }).sort({ createdAt: 1, _id: 1 }).populate("actor", "name").lean();
  res.json({
    issue: view(issue, req.user),
    timeline: logs.map((l) => ({
      id: l._id, action: l.action, from: l.from, to: l.to, note: l.note, role: l.actorRole,
      at: l.createdAt, actor: staff ? l.actor?.name : undefined,
    })),
  });
};

exports.triage = async (req, res) => {
  const suggestion = await triage(req.body, req.file);
  const { category, severity, confidence, provider } = suggestion;
  const triageToken = jwt.sign({ ai: { category, severity, confidence, provider } }, process.env.JWT_SECRET, { expiresIn: "2h" });
  res.json({ suggestion, triageToken });
};
exports.duplicates = async (req, res) => {
  const found = await findDuplicates(req.body);
  res.json({ duplicates: found.map((d) => ({ ...view(d.issue, req.user), similarity: d.similarity == null ? null : Math.round(d.similarity * 100) })) });
};

exports.create = async (req, res) => {
  const { triageToken, ...data } = req.body;
  let ai;
  try { if (triageToken) ({ ai } = jwt.verify(triageToken, process.env.JWT_SECRET)); } catch { /* expired: keep no AI record */ }
  const [{ vector, model }, image] = await Promise.all([embed(`${data.title}. ${data.description}`), saveImage(req.file)]);
  const issue = await Issue.create({
    ...data, image, ai, reportedBy: req.user._id, embedding: vector, embeddingModel: model,
    dueAt: dueDate(data.category, data.severity),
  });
  await log(issue, req, "submitted", { to: "submitted" });
  issueChanged(issue, "submitted");
  res.status(201).json({ message: "Issue reported successfully", issue: view(issue, req.user) });
};

exports.status = async (req, res) => {
  const { status, note, severity } = req.body;
  const issue = await load(req.params.id);
  const roles = TRANSITIONS[issue.status]?.[status];
  if (!roles) throw new ApiError(409, `Cannot move from ${issue.status} to ${status}`);
  if (!roles.includes(req.user.role)) throw new ApiError(403, "Access denied");
  if (req.user.role === "officer" && idOf(issue.assignedTo) !== idOf(req.user)) throw new ApiError(403, "This issue is not assigned to you");
  if (status === "in_progress" && !issue.assignedTo) throw new ApiError(409, "Assign an officer first");
  if (status === "rejected" && !note) throw new ApiError(400, "Give a reason for rejecting this issue");
  if (status === "resolved" && !req.file) throw new ApiError(400, "A photo proving the fix is required");
  const set = { status };
  if (status === "resolved") Object.assign(set, { resolvedImage: await saveImage(req.file), resolvedAt: new Date() });
  if (severity && status === "verified" && req.user.role === "admin")
    Object.assign(set, { severity, dueAt: dueDate(issue.category, severity, issue.createdAt) });
  const saved = await change(issue, { $set: set });
  await log(issue, req, "status", { from: issue.status, to: status, note });
  issueChanged(saved, status);
  res.json({ issue: view(await load(issue._id), req.user) });
};

exports.assign = async (req, res) => {
  const issue = await load(req.params.id);
  if (!ASSIGNABLE.includes(issue.status)) throw new ApiError(409, `Cannot assign an issue that is ${issue.status}`);
  const officer = await User.findOne({ _id: req.body.officerId, role: "officer" });
  if (!officer) throw new ApiError(404, "Officer not found");
  if (officer.department !== issue.category) throw new ApiError(400, `Choose an officer from ${issue.category}`);
  const saved = await change(issue, { $set: { assignedTo: officer._id, status: "assigned" } });
  await log(issue, req, "assigned", { from: issue.status, to: "assigned", note: req.body.note });
  issueChanged(saved, "assigned");
  res.json({ issue: view(await load(issue._id), req.user) });
};

exports.upvote = async (req, res) => {
  const me = req.user._id;
  const issue = await load(req.params.id);
  if (idOf(issue.reportedBy) === idOf(me)) throw new ApiError(400, "You reported this issue");
  // The membership check is part of each update, so double clicks cannot double count.
  let saved = await Issue.findOneAndUpdate({ _id: issue._id, upvotes: { $ne: me } },
    { $addToSet: { upvotes: me }, $inc: { upvoteCount: 1 } }, { returnDocument: "after" });
  if (!saved && req.body?.keep !== true)
    saved = await Issue.findOneAndUpdate({ _id: issue._id, upvotes: me },
      { $pull: { upvotes: me }, $inc: { upvoteCount: -1 } }, { returnDocument: "after" });
  res.json({ issue: view(saved || issue, req.user) });
};

exports.feedback = async (req, res) => {
  const { action, note } = req.body;
  const issue = await load(req.params.id);
  if (idOf(issue.reportedBy) !== idOf(req.user)) throw new ApiError(403, "Only the reporter can do this");
  if (issue.status !== "resolved") throw new ApiError(409, "This issue is not waiting for your confirmation");
  if (action === "reopen" && !note) throw new ApiError(400, "Tell us what is still wrong");
  const to = action === "confirm" ? "closed" : "reopened";
  const saved = await change(issue, action === "confirm" ? { $set: { status: to } }
    : { $set: { status: to, dueAt: dueDate(issue.category, issue.severity) }, $unset: { escalatedAt: 1, resolvedAt: 1 } });
  await log(issue, req, "status", { from: "resolved", to, note });
  issueChanged(saved, to);
  res.json({ issue: view(await load(issue._id), req.user) });
};
