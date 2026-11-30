// Usage: set ADMIN_EMAIL and ADMIN_PASSWORD, then npm run create-admin
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { register } = require("../lib/schemas");
(async () => {
  const data = register.parse({ name: process.env.ADMIN_NAME || "Administrator", email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  await mongoose.connect(process.env.MONGO_URI);
  await User.create({ ...data, role: "admin", password: await bcrypt.hash(data.password, 10) });
  console.log("Admin created");
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
