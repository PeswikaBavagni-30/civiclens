const multer = require("multer");
const { ApiError } = require("../lib/errors");
const { detectImage } = require("../services/storage");

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

// Trust the file's bytes, never the client's MIME type or extension.
const checkImage = (req, res, next) => {
  if (req.file) {
    req.file.detected = detectImage(req.file.buffer);
    if (!req.file.detected) throw new ApiError(400, "Only JPEG, PNG or WebP images are allowed");
  }
  next();
};
module.exports = [upload.single("image"), checkImage];
