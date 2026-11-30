// Regenerates openapi.json: node docs/build.js
const fs = require("fs");
const { z } = require("zod");
const s = require("../lib/schemas");
const js = (x) => z.toJSONSchema(x, { io: "input", unrepresentable: "any" });
const R = [
  ["post", "/users/register", "Create a citizen account", s.register], ["post", "/users/login", "Log in", s.login],
  ["get", "/users/profile", "Current user", null, 1], ["get", "/users/officers", "List officers (admin)", null, 1],
  ["post", "/users/officers", "Create an officer (admin)", s.officer, 1],
  ["get", "/issues", "Paginated, filterable issues", s.list], ["get", "/issues/map", "Points for the map"],
  ["get", "/issues/my", "My issues", s.list, 1], ["get", "/issues/assigned", "Assigned to me (officer)", s.list, 1],
  ["post", "/issues/triage", "Suggest category and severity", s.triage, 1, 1],
  ["post", "/issues/duplicates", "Similar open issues within 100 m", s.duplicates, 1],
  ["post", "/issues", "Report an issue", s.issue, 1, 1], ["get", "/issues/{id}", "Issue with timeline"],
  ["put", "/issues/{id}/status", "Move through the workflow (staff)", s.status, 1, 1],
  ["put", "/issues/{id}/assign", "Assign an officer (admin)", s.assign, 1],
  ["post", "/issues/{id}/upvote", "Toggle upvote; keep:true never removes", null, 1],
  ["post", "/issues/{id}/feedback", "Confirm or reopen (reporter)", s.feedback, 1],
  ["get", "/analytics/overview", "Public totals"], ["get", "/analytics", "Analytics (admin)", null, 1], ["get", "/health", "Health check"],
];
const paths = {};
for (const [m, p, summary, schema, auth, file] of R) {
  const op = { summary, tags: [p.split("/")[1]], responses: { [m === "post" && /register|officers|issues$/.test(p) ? 201 : 200]: { description: "OK" } } };
  if (auth) op.security = [{ bearer: [] }];
  op.parameters = p.includes("{id}") ? [{ name: "id", in: "path", required: true, schema: { type: "string" } }] : [];
  if (schema) {
    const { $schema, ...j } = js(schema);
    if (m === "get") for (const [name, sc] of Object.entries(j.properties)) op.parameters.push({ name, in: "query", schema: sc });
    else {
      if (file) j.properties.image = { type: "string", format: "binary" };
      op.requestBody = { content: { [file ? "multipart/form-data" : "application/json"]: { schema: j } } };
    }
  }
  (paths[p] ||= {})[m] = op;
}
fs.writeFileSync(__dirname + "/openapi.json", JSON.stringify({ openapi: "3.1.0", info: { title: "CivicLens API", version: "2.0.0" },
  servers: [{ url: "/api" }], components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } } }, paths }, null, 2));
