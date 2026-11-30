const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

const detectImage = (b) => {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { ext: "png", mime: "image/png" };
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
};
const useCloudinary = () =>
  !["local", "mongo"].includes(process.env.STORAGE) &&
  /^[\w-]{1,40}$/.test(process.env.CLOUDINARY_CLOUD_NAME || "") && // ignores placeholder text
  ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].every((k) => process.env[k]);

const saveImage = async (file) => {
  if (!file) return undefined;
  if (useCloudinary()) {
    const { v2: cloudinary } = require("cloudinary");
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await new Promise((resolve, reject) =>
      cloudinary.uploader.upload_stream({ folder: "civiclens_issues", resource_type: "image" },
        (err, r) => (err ? reject(new Error(err.message)) : resolve(r))).end(file.buffer));
    return result.secure_url;
  }
  if (process.env.STORAGE === "mongo") {
    const id = `${randomUUID()}.${file.detected.ext}`;
    await require("../models/Image").create({ name: id, mime: file.detected.mime, data: file.buffer });
    return `/uploads/${id}`;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${file.detected.ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
};
module.exports = { detectImage, saveImage, UPLOAD_DIR };
