const Issue = require("../models/Issue");
const { OPEN_STATUSES } = require("../lib/constants");
const { embed, cosine, THRESHOLDS } = require("./embeddings");
const RADIUS_METRES = 100;

const findDuplicates = async ({ title, description, location }) => {
  const { vector, model } = await embed(`${title}. ${description}`);
  const nearby = await Issue.find({
    status: { $in: OPEN_STATUSES }, embeddingModel: model,
    geo: { $nearSphere: { $geometry: { type: "Point", coordinates: [location.lng, location.lat] }, $maxDistance: RADIUS_METRES } },
  }).select("+embedding").limit(50).lean();
  return nearby
    .map((i) => ({ issue: i, similarity: cosine(vector, i.embedding) }))
    .filter((d) => d.similarity >= THRESHOLDS[model])
    .sort((a, b) => b.similarity - a.similarity).slice(0, 3);
};
module.exports = { findDuplicates, RADIUS_METRES };
