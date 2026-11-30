const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { ApiError } = require("../lib/errors");

// The account is re-read each time, so role changes take effect immediately.
const userFromToken = async (token) => {
  let id;
  try {
    ({ id } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }));
  } catch {
    return null;
  }
  return id ? User.findById(id) : null;
};
const load = (req) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  return scheme === "Bearer" && token ? userFromToken(token) : null;
};

const protect = async (req, res, next) => {
  req.user = await load(req);
  if (!req.user) throw new ApiError(401, "Not authorized");
  next();
};
const optionalAuth = async (req, res, next) => {
  req.user = await load(req);
  next();
};
const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new ApiError(403, "Access denied");
  next();
};
module.exports = { protect, optionalAuth, allow, userFromToken };
