// npm run eval : category accuracy and duplicate-text precision/recall. Uses whichever providers are configured.
require("dotenv").config({ quiet: true });
const data = require("../data/eval.json");
const { triage } = require("../services/triage");
const { embed, cosine, THRESHOLDS } = require("../services/embeddings");
(async () => {
  let right = 0;
  const providers = {};
  for (const [description, want] of data.triage) {
    const r = await triage({ description });
    providers[r.provider] = (providers[r.provider] || 0) + 1;
    if (r.category === want) right++;
  }
  console.log(`Triage: ${right}/${data.triage.length} categories correct`, providers);
  const rows = [];
  let model;
  for (const [a, b, same] of data.pairs) {
    const [x, y] = await Promise.all([embed(a), embed(b)]);
    model = x.model;
    rows.push({ sim: cosine(x.vector, y.vector), same });
  }
  for (const t of [0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7]) {
    const hit = rows.filter((r) => r.sim >= t);
    const tp = hit.filter((r) => r.same).length;
    console.log(`Duplicates [${model}] @${t}: precision ${tp}/${hit.length}, recall ${tp}/${rows.filter((r) => r.same).length}${t === THRESHOLDS[model] ? "  <- in use" : ""}`);
  }
})();
