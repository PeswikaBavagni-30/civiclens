// Vercel entry point: the same Express app, with one cached database connection per instance.
const mongoose = require("../server/node_modules/mongoose");
const { createApp } = require("../server/app");
const app = createApp();
let ready;
module.exports = async (req, res) => {
  try {
    ready ||= mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 });
    await ready;
  } catch (e) {
    ready = undefined;
    console.error("Database:", e.name);
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ message: "Database unavailable" }));
  }
  return app(req, res);
};
