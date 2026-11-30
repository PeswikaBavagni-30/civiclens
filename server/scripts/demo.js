// Full API on a throwaway in-memory database. Does not touch MONGO_URI from .env.
const { MongoMemoryServer } = require("mongodb-memory-server");
(async () => {
  require("dotenv").config({ quiet: true });
  const db = await MongoMemoryServer.create();
  Object.assign(process.env, { MONGO_URI: db.getUri("civiclens_demo"), JWT_SECRET: require("crypto").randomUUID(), STORAGE: "local" });
  delete process.env.SMTP_HOST;
  await require("../server").start();
  await require("./seed").seed();
  console.log("Demo ready");
})().catch((e) => { console.error(e); process.exit(1); });
