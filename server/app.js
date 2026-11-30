const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const multer = require("multer");
const mongoose = require("mongoose");
const swaggerUi = require("swagger-ui-express");
const routes = require("./routes");
const { UPLOAD_DIR } = require("./services/storage");

const origins = () => (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map((o) => o.trim());

const createApp = () => {
  const app = express();
  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: origins() }));
  app.use(express.json({ limit: "100kb" }));
  app.get("/", (req, res) => res.send("CivicLens API running. Docs: /api/docs"));
  app.get("/api/health", (req, res) => {
    const up = mongoose.connection.readyState === 1;
    res.status(up ? 200 : 503).json({ status: up ? "ok" : "database unavailable" });
  });
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(require("./docs/openapi.json")));
  app.use("/uploads", express.static(UPLOAD_DIR));
  app.get("/uploads/:name", async (req, res, next) => {
    if (process.env.STORAGE !== "mongo") return next();
    const image = await require("./models/Image").findOne({ name: req.params.name });
    if (!image) return next();
    res.set("Cache-Control", "public, max-age=31536000, immutable").type(image.mime).send(image.data);
  });
  app.use("/api", routes());
  app.use((req, res) => res.status(404).json({ message: "Not found" }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) return res.status(400).json({ message: err.message });
    if (err.code === 11000) return res.status(409).json({ message: "Already exists" });
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ message: status >= 500 ? "Something went wrong" : err.message });
  });
  return app;
};
module.exports = { createApp, origins };
