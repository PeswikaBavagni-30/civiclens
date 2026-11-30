const { ApiError } = require("../lib/errors");
const { objectId } = require("../lib/schemas");
const parse = (schema, value) => {
  const r = schema.safeParse(value ?? {});
  if (!r.success) throw new ApiError(400, r.error.issues.map((i) => `${i.path.join(".") || "value"}: ${i.message}`).join("; "));
  return r.data;
};
const body = (schema) => (req, res, next) => { req.body = parse(schema, req.body); next(); };
const query = (schema) => (req, res, next) => { req.filters = parse(schema, req.query); next(); };
const id = (req, res, next) => { parse(objectId, req.params.id); next(); };
module.exports = { body, query, id };
