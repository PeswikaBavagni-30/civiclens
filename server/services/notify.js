const User = require("../models/User");
const { userFromToken } = require("../middleware/authMiddleware");
let io, mailer;

const attach = (server, origins) => {
  const { Server } = require("socket.io");
  io = new Server(server, { cors: { origin: origins } });
  io.use(async (socket, next) => {
    try {
      const user = await userFromToken(socket.handshake.auth?.token);
      if (!user) return next(new Error("Not authorized"));
      socket.join(`user:${user._id}`);
      if (user.role === "admin") socket.join("admins");
      next();
    } catch (e) { next(e); }
  });
  return io;
};

const mail = async (userId, subject, text) => {
  if (!process.env.SMTP_HOST || !userId) return;
  try {
    mailer ||= require("nodemailer").createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === "465",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    const user = await User.findById(userId);
    if (user) await mailer.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: user.email, subject, text });
  } catch (e) { console.error("Email failed:", e.message); }
};

// Fire-and-forget: a notification failure must never fail the request.
const issueChanged = (issue, event) => {
  const payload = { id: String(issue._id), title: issue.title, status: issue.status, event };
  const rooms = ["admins", `user:${issue.reportedBy}`];
  if (issue.assignedTo) rooms.push(`user:${issue.assignedTo}`);
  io?.to(rooms).emit("issue:changed", payload);
  const label = event === "escalated" ? "passed its deadline and was escalated" : `is now ${issue.status.replace("_", " ")}`;
  const text = `Your report "${issue.title}" ${label}.`;
  if (event !== "submitted") mail(issue.reportedBy, `CivicLens: ${issue.title}`, text);
  if (event === "assigned" || event === "escalated" || event === "reopened")
    mail(issue.assignedTo, `CivicLens (assigned to you): ${issue.title}`, `"${issue.title}" was ${event}.`);
};
module.exports = { attach, issueChanged };
