const { z } = require("zod");
const { CATEGORIES, SEVERITIES, STATUSES } = require("./constants");

const email = z.string().trim().toLowerCase().pipe(z.email());
// bcrypt only reads the first 72 bytes
const password = z.string().min(8).refine((p) => Buffer.byteLength(p) <= 72, "Password is too long");
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const jsonLocation = z.preprocess(
  (v) => {
    if (typeof v !== "string") return v;
    try { return JSON.parse(v); } catch { return undefined; }
  },
  z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
);
const title = z.string().trim().min(5).max(120);
const description = z.string().trim().min(10).max(2000);

module.exports = {
  objectId,
  register: z.object({ name: z.string().trim().min(2).max(80), email, password }),
  login: z.object({ email, password: z.string().min(1).max(200) }),
  officer: z.object({ name: z.string().trim().min(2).max(80), email, password, department: z.enum(CATEGORIES) }),
  triage: z.object({ title: z.string().trim().max(120).default(""), description }),
  duplicates: z.object({ title, description, location: jsonLocation }),
  issue: z.object({
    title, description, category: z.enum(CATEGORIES),
    severity: z.enum(SEVERITIES).default("medium"),
    location: jsonLocation, triageToken: z.string().max(2000).optional(),
  }),
  status: z.object({
    status: z.enum(STATUSES), note: z.string().trim().max(500).optional(),
    severity: z.enum(SEVERITIES).optional(),
  }),
  assign: z.object({ officerId: objectId, note: z.string().trim().max(500).optional() }),
  feedback: z.object({ action: z.enum(["confirm", "reopen"]), note: z.string().trim().max(500).optional() }),
  list: z.object({
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z.enum([...STATUSES, "open"]).optional(),
    category: z.enum(CATEGORIES).optional(),
    severity: z.enum(SEVERITIES).optional(),
    overdue: z.enum(["true", "false"]).optional(),
    q: z.string().trim().max(100).optional(),
    sort: z.enum(["newest", "upvotes", "due"]).default("newest"),
  }),
};
