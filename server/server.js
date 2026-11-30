require("dotenv").config({ quiet: true });
const http = require("http");
const mongoose = require("mongoose");
const { createApp, origins } = require("./app");
const notify = require("./services/notify");
const sla = require("./services/sla");

const start = async () => {
  for (const k of ["MONGO_URI", "JWT_SECRET"]) if (!process.env[k]) throw new Error(`${k} is not set`);
  await mongoose.connect(process.env.MONGO_URI);
  const server = http.createServer(createApp());
  notify.attach(server, origins());
  sla.start();
  require("./services/embeddings").embed("warm up"); // load the model before the first report
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`CivicLens API on port ${port}`));
};
module.exports = { start };
if (require.main === module) start().catch((e) => { console.error("Startup failed:", e.message); process.exit(1); });
