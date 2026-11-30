const CATEGORIES = ["Sanitation", "Roads", "Electricity", "Water Supply", "Other"];
const SEVERITIES = ["low", "medium", "high", "critical"];
const ROLES = ["user", "officer", "admin"];
const STATUSES = ["submitted", "verified", "assigned", "in_progress", "resolved", "closed", "reopened", "rejected"];
const OPEN_STATUSES = ["submitted", "verified", "assigned", "in_progress", "reopened"];

// Who may move an issue from one status to another. "assigned" is reached only
// through the assign endpoint; closing/reopening belongs to the reporter.
const TRANSITIONS = {
  submitted: { verified: ["admin"], rejected: ["admin"] },
  verified: { rejected: ["admin"] },
  assigned: { in_progress: ["officer", "admin"] },
  in_progress: { resolved: ["officer", "admin"] },
  reopened: { in_progress: ["officer", "admin"] },
};
const ASSIGNABLE = ["verified", "assigned", "in_progress", "reopened"];

const BASE_SLA_HOURS = { Electricity: 24, "Water Supply": 24, Sanitation: 48, Roads: 120, Other: 96 };
const SEVERITY_FACTOR = { critical: 0.25, high: 0.5, medium: 1, low: 1.5 };
const slaHours = (category, severity) => BASE_SLA_HOURS[category] * SEVERITY_FACTOR[severity];
const dueDate = (category, severity, from = new Date()) =>
  new Date(from.getTime() + slaHours(category, severity) * 3600e3);

module.exports = { CATEGORIES, SEVERITIES, ROLES, STATUSES, OPEN_STATUSES, TRANSITIONS, ASSIGNABLE, slaHours, dueDate };
