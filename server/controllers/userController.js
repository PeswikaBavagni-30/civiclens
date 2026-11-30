const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { ApiError } = require("../lib/errors");

const view = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, department: u.department });
const create = async (data) => {
  if (await User.exists({ email: data.email })) throw new ApiError(409, "User already exists");
  return User.create({ ...data, password: await bcrypt.hash(data.password, 10) });
};

exports.register = async (req, res) => {
  res.status(201).json({ message: "User registered successfully", user: view(await create(req.body)) });
};
exports.login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+password");
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) throw new ApiError(401, "Invalid email or password");
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
  res.json({ message: "Login successful", token, user: view(user) });
};
exports.profile = (req, res) => res.json({ user: view(req.user) });
exports.createOfficer = async (req, res) => res.status(201).json({ user: view(await create({ ...req.body, role: "officer" })) });
exports.officers = async (req, res) => res.json({ officers: (await User.find({ role: "officer" }).sort("name")).map(view) });
