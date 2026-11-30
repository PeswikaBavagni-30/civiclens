const MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
let pipe;

// Hashed word vector: the dependency-free fallback when the model is off or unavailable.
const hashed = (text) => {
  const v = new Array(256).fill(0);
  for (const w of text.toLowerCase().match(/[\p{L}\p{M}\p{N}]{3,}/gu) || []) {
    let h = 0;
    for (const c of w) h = (h * 31 + c.codePointAt(0)) >>> 0;
    v[h % 256] += 1;
  }
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};

const embed = async (text) => {
  if (process.env.EMBEDDINGS !== "off") {
    try {
      pipe ||= import("@huggingface/transformers").then((t) => {
        t.env.cacheDir = require("path").join(__dirname, "..", ".cache");
        return t.pipeline("feature-extraction", MODEL, { dtype: "q8" });
      });
      const out = await (await pipe)(text, { pooling: "mean", normalize: true });
      return { vector: Array.from(out.data), model: MODEL };
    } catch (e) {
      pipe = undefined;
      console.error("Embedding model unavailable, using hashed vectors:", e.message);
    }
  }
  return { vector: hashed(text), model: "hashed-256" };
};
const cosine = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const THRESHOLDS = { [MODEL]: 0.6, "hashed-256": 0.35 };
module.exports = { embed, cosine, THRESHOLDS };
