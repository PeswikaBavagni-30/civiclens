const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const users = require("../controllers/userController");
const issues = require("../controllers/issueController");
const { escalateOverdue } = require("../services/sla");
const analytics = require("../controllers/analyticsController");
const { protect, optionalAuth, allow } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const v = require("../middleware/validate");
const s = require("../lib/schemas");

const limit = (max, minutes, perUser) => rateLimit({
  windowMs: minutes * 60e3, limit: max, standardHeaders: "draft-8", legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  ...(perUser && { keyGenerator: (req) => String(req.user._id) }),
  message: { message: "Too many requests. Please try again later." },
});

module.exports = () => {
  const r = Router();
  // Called by Vercel Cron, which sends CRON_SECRET as a bearer token.
  r.get("/cron/sla", async (req, res) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ message: "Not authorized" });
    res.json({ escalated: await escalateOverdue() });
  });
  r.use(limit(600, 15));
  const auth = limit(20, 15);
  r.post("/users/register", auth, v.body(s.register), users.register);
  r.post("/users/login", auth, v.body(s.login), users.login);
  r.get("/users/profile", protect, users.profile);
  r.get("/users/officers", protect, allow("admin"), users.officers);
  r.post("/users/officers", protect, allow("admin"), v.body(s.officer), users.createOfficer);

  r.get("/issues", optionalAuth, v.query(s.list), issues.list);
  r.get("/issues/map", issues.map);
  r.get("/issues/my", protect, v.query(s.list), issues.mine);
  r.get("/issues/assigned", protect, allow("officer"), v.query(s.list), issues.assigned);
  r.post("/issues/triage", protect, limit(10, 1, true), upload, v.body(s.triage), issues.triage);
  r.post("/issues/duplicates", protect, limit(20, 1, true), v.body(s.duplicates), issues.duplicates);
  r.post("/issues", protect, limit(20, 60, true), upload, v.body(s.issue), issues.create);
  r.get("/issues/:id", v.id, optionalAuth, issues.get);
  r.put("/issues/:id/status", v.id, protect, allow("officer", "admin"), upload, v.body(s.status), issues.status);
  r.put("/issues/:id/assign", v.id, protect, allow("admin"), v.body(s.assign), issues.assign);
  r.post("/issues/:id/upvote", v.id, protect, issues.upvote);
  r.post("/issues/:id/feedback", v.id, protect, v.body(s.feedback), issues.feedback);

  r.get("/analytics/overview", analytics.overview);
  r.get("/analytics", protect, allow("admin"), analytics.summary);
  return r;
};
