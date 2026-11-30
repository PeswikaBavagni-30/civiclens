process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";
process.env.STORAGE = "local";
process.env.EMBEDDINGS = "off";
delete process.env.ANTHROPIC_API_KEY;
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { createApp } = require("../app");
const { UPLOAD_DIR } = require("../services/storage");
const User = require("../models/User");
const Issue = require("../models/Issue");
const { escalateOverdue } = require("../services/sla");
const { keywordTriage } = require("../services/triage");
const { migrate } = require("../scripts/migrate");

let db, app;
const tokens = {};
let officerId;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(20)]);
const PASSWORD = " spaced pass ";
const as = (who, r) => r.set("Authorization", `Bearer ${tokens[who]}`);
const login = async (email) => (await request(app).post("/api/users/login").send({ email, password: PASSWORD })).body.token;
const report = (extra = {}, who = "citizen") => as(who, request(app).post("/api/issues")).send({
  title: "Deep pothole on road", description: "A deep pothole near the bus stop", category: "Roads",
  location: JSON.stringify({ lat: 17.4, lng: 78.5 }), ...extra });
const setStatus = (id, who, status, f = {}) => as(who, request(app).put(`/api/issues/${id}/status`)).send({ status, ...f });
const images = [];

before(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  await Promise.all([User.init(), Issue.init()]);
  app = createApp();
  for (const n of ["citizen", "other", "admin"])
    assert.equal((await request(app).post("/api/users/register").send({ name: "Test " + n, email: n + "@t.com", password: PASSWORD })).status, 201);
  await User.updateOne({ email: "admin@t.com" }, { role: "admin" });
  for (const n of ["citizen", "other", "admin"]) tokens[n] = await login(n + "@t.com");
  for (const [n, department] of [["officer", "Roads"], ["officer2", "Electricity"]]) {
    const r = await as("admin", request(app).post("/api/users/officers")).send({ name: n, email: n + "@t.com", password: PASSWORD, department });
    assert.equal(r.status, 201);
    if (n === "officer") officerId = r.body.user._id;
    tokens[n] = await login(n + "@t.com");
  }
});
after(async () => {
  for (const i of images) fs.rmSync(path.join(UPLOAD_DIR, path.basename(i)), { force: true });
  await mongoose.disconnect();
  await db.stop();
});

test("auth: duplicates, bad credentials, injection and role escalation are refused", async () => {
  assert.equal((await request(app).post("/api/users/register").send({ name: "Dup", email: "CITIZEN@t.com", password: PASSWORD })).status, 409);
  assert.equal((await request(app).post("/api/users/login").send({ email: "citizen@t.com", password: "wrong" })).status, 401);
  assert.equal((await request(app).post("/api/users/login").send({ email: { $gt: "" }, password: "x" })).status, 400);
  const r = await request(app).post("/api/users/register").send({ name: "Evil", email: "evil@t.com", password: PASSWORD, role: "admin" });
  assert.equal(r.body.user.role, "user");
  assert.equal((await as("citizen", request(app).get("/api/analytics"))).status, 403);
  assert.equal((await request(app).get("/api/issues/my")).status, 401);
});

test("full workflow with permissions, proof photo, reopen and confirm", async () => {
  const id = (await report()).body.issue._id;
  assert.equal((await setStatus(id, "citizen", "verified")).status, 403);
  assert.equal((await setStatus(id, "officer", "verified")).status, 403);
  assert.equal((await setStatus(id, "admin", "resolved")).status, 409);
  assert.equal((await setStatus(id, "admin", "verified")).status, 200);
  const wrong = await User.findOne({ email: "officer2@t.com" });
  const assign = (o) => as("admin", request(app).put(`/api/issues/${id}/assign`)).send({ officerId: o });
  assert.equal((await assign(String(wrong._id))).status, 400);
  assert.equal((await assign(officerId)).status, 200);
  assert.equal((await setStatus(id, "officer2", "in_progress")).status, 403);
  assert.equal((await setStatus(id, "officer", "in_progress")).status, 200);
  assert.equal((await setStatus(id, "officer", "resolved")).status, 400);
  const resolve = () => as("officer", request(app).put(`/api/issues/${id}/status`)).field("status", "resolved").attach("image", png, "p.png");
  let r = await resolve();
  assert.equal(r.status, 200);
  images.push(r.body.issue.resolvedImage);
  const fb = (who, b) => as(who, request(app).post(`/api/issues/${id}/feedback`)).send(b);
  assert.equal((await fb("other", { action: "confirm" })).status, 403);
  assert.equal((await fb("citizen", { action: "reopen" })).status, 400);
  assert.equal((await fb("citizen", { action: "reopen", note: "Still there" })).body.issue.status, "reopened");
  await setStatus(id, "officer", "in_progress");
  r = await resolve();
  images.push(r.body.issue.resolvedImage);
  assert.equal((await fb("citizen", { action: "confirm" })).body.issue.status, "closed");
  assert.equal((await request(app).get(`/api/issues/${id}`)).body.timeline.length, 9);
});

test("public API never exposes reporter identity", async () => {
  await report();
  const text = (await request(app).get("/api/issues")).text;
  assert.ok(!text.includes("@t.com") && !text.includes("Test citizen") && !text.includes("embedding"));
});

test("uploads are judged by content", async () => {
  const up = (buf, name) => as("citizen", request(app).post("/api/issues")).field("title", "Deep pothole").field("description", "A long description here")
    .field("category", "Roads").field("location", '{"lat":10,"lng":70}').attach("image", buf, { filename: name, contentType: "image/png" });
  assert.equal((await up(Buffer.from("<script>alert(1)</script>"), "x.html")).status, 400);
  const ok = await up(png, "x.html");
  assert.match(ok.body.issue.image, /\.png$/);
  images.push(ok.body.issue.image);
  assert.equal((await up(Buffer.concat([png, Buffer.alloc(6e6)]), "big.png")).status, 400);
});

test("images can be stored in and served from MongoDB", async () => {
  process.env.STORAGE = "mongo";
  try {
    const r = await as("citizen", request(app).post("/api/issues")).field("title", "Deep pothole").field("description", "A long description here")
      .field("category", "Roads").field("location", '{"lat":20,"lng":70}').attach("image", png, "a.png");
    const got = await request(app).get(r.body.issue.image);
    assert.equal(got.headers["content-type"], "image/png");
    assert.ok(got.body.equals(png));
  } finally { process.env.STORAGE = "local"; }
});

test("validation: missing location, bad id, bad filters", async () => {
  assert.equal((await report({ location: undefined })).status, 400);
  assert.equal((await report({ location: "undefined" })).status, 400);
  assert.equal((await request(app).get("/api/issues/nope")).status, 400);
  assert.equal((await request(app).get("/api/issues?limit=9999")).status, 400);
  assert.equal((await request(app).get("/api/issues?q=(((")).status, 200);
});

test("duplicates need both closeness and similar text", async () => {
  await report({ location: JSON.stringify({ lat: 12, lng: 77 }) });
  const check = async (b) => (await as("other", request(app).post("/api/issues/duplicates")).send({
    title: "Pothole on road", description: "Deep pothole near bus stop", location: { lat: 12.0003, lng: 77 }, ...b })).body.duplicates.length;
  assert.equal(await check({}), 1);
  assert.equal(await check({ location: { lat: 12.01, lng: 77 } }), 0);
  assert.equal(await check({ title: "Broken transformer", description: "Voltage fluctuating every evening" }), 0);
});

test("upvotes are idempotent under concurrency", async () => {
  const id = (await report()).body.issue._id;
  const vote = (who, b) => as(who, request(app).post(`/api/issues/${id}/upvote`)).send(b);
  assert.equal((await vote("citizen")).status, 400);
  await Promise.all([1, 2, 3, 4].map(() => vote("other", { keep: true })));
  assert.equal((await Issue.findById(id)).upvoteCount, 1);
  assert.equal((await vote("other")).body.issue.upvotes, 0);
});

test("overdue issues escalate exactly once", async () => {
  const id = (await report()).body.issue._id;
  await Issue.updateOne({ _id: id }, { dueAt: new Date(0) });
  assert.equal(await escalateOverdue(), 1);
  assert.equal(await escalateOverdue(), 0);
  const a = (await as("admin", request(app).get("/api/analytics"))).body;
  assert.equal(a.overdue, 1);
  assert.equal(a.trend.length, 31);
  assert.equal(a.trend.at(-1).created, a.total);
});

test("triage suggestion is recorded; pagination works", async () => {
  const t = (await as("citizen", request(app).post("/api/issues/triage")).send({ description: "Transformer sparking near the pole" })).body;
  assert.deepEqual([t.suggestion.category, t.suggestion.severity], ["Electricity", "critical"]);
  const id = (await report({ triageToken: t.triageToken })).body.issue._id;
  assert.equal((await Issue.findById(id)).ai.category, "Electricity");
  assert.equal((await request(app).get("/api/users/profile").set("Authorization", `Bearer ${t.triageToken}`)).status, 401);
  assert.equal(keywordTriage("hello there").category, "Other");
  const p = (await request(app).get("/api/issues?limit=2&page=2")).body;
  assert.equal(p.issues.length, 2);
  assert.ok(p.pages >= 2);
});

test("migration upgrades v1 documents and dry run changes nothing", async () => {
  const { insertedId } = await Issue.collection.insertOne({ title: "Old one", description: "Old report", category: "Parks", status: "pending", location: { lat: 1, lng: 2 }, createdAt: new Date() });
  await migrate(false);
  assert.equal((await Issue.collection.findOne({ _id: insertedId })).status, "pending");
  await migrate(true);
  const d = await Issue.findById(insertedId);
  assert.deepEqual([d.status, d.category, d.geo.coordinates[0]], ["submitted", "Other", 2]);
  await d.validate();
});
