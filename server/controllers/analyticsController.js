const Issue = require("../models/Issue");
const { OPEN_STATUSES } = require("../lib/constants");

exports.summary = async (req, res) => {
  const now = new Date();
  const since = new Date(now - 30 * 86400e3);
  const by = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 } }];
  const [r] = await Issue.aggregate([{ $facet: {
    status: by("status"), category: by("category"), severity: by("severity"),
    totals: [{ $group: { _id: null, total: { $sum: 1 },
      open: { $sum: { $cond: [{ $in: ["$status", OPEN_STATUSES] }, 1, 0] } },
      overdue: { $sum: { $cond: [{ $and: [{ $in: ["$status", OPEN_STATUSES] }, { $gt: ["$dueAt", null] }, { $lt: ["$dueAt", now] }] }, 1, 0] } } } }],
    resolution: [{ $match: { status: { $in: ["resolved", "closed"] }, resolvedAt: { $ne: null } } },
      { $group: { _id: "$category", count: { $sum: 1 },
        hours: { $avg: { $divide: [{ $subtract: ["$resolvedAt", "$createdAt"] }, 3600e3] } },
        breached: { $sum: { $cond: [{ $gt: ["$resolvedAt", "$dueAt"] }, 1, 0] } } } }, { $sort: { _id: 1 } }],
    created: [{ $match: { createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d" } }, count: { $sum: 1 } } }],
    fixed: [{ $match: { resolvedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { date: "$resolvedAt", format: "%Y-%m-%d" } }, count: { $sum: 1 } } }],
    ai: [{ $match: { "ai.provider": { $exists: true } } },
      { $group: { _id: "$ai.provider", count: { $sum: 1 }, agreed: { $sum: { $cond: [{ $eq: ["$ai.category", "$category"] }, 1, 0] } } } }],
  } }]);
  const t = r.totals[0] || { total: 0, open: 0, overdue: 0 };
  const resolved = r.resolution.reduce((s, x) => s + x.count, 0);
  const breached = r.resolution.reduce((s, x) => s + x.breached, 0);
  const hours = r.resolution.reduce((s, x) => s + x.hours * x.count, 0);
  const days = [...Array(31)].map((_, k) => new Date(since.getTime() + k * 86400e3).toISOString().slice(0, 10));
  const at = (rows, d) => rows.find((x) => x._id === d)?.count || 0;
  res.json({
    total: t.total, open: t.open, overdue: t.overdue, resolved,
    avgResolutionHours: resolved ? hours / resolved : null,
    breachRate: resolved ? breached / resolved : null,
    byStatus: r.status, byCategory: r.category, bySeverity: r.severity, resolution: r.resolution, ai: r.ai,
    trend: days.map((d) => ({ date: d, created: at(r.created, d), resolved: at(r.fixed, d) })),
  });
};
exports.overview = async (req, res) => {
  const [total, open, resolved] = await Promise.all([
    Issue.countDocuments(), Issue.countDocuments({ status: { $in: OPEN_STATUSES } }),
    Issue.countDocuments({ status: { $in: ["resolved", "closed"] } })]);
  res.json({ total, open, resolved });
};
