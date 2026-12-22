import multer from "multer";
import crypto from "crypto";
import fs from "fs";
import path from "path";

// Folder where uploaded profile pictures are stored (served at /uploads).
export const UPLOAD_DIR = path.resolve("uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

const MAX_FILE_SIZE = 1024 * 1024 * 5; // 5 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Random name: never trust the client-supplied filename.
  filename: (req, file, cb) =>
    cb(null, crypto.randomUUID() + ALLOWED_TYPES[file.mimetype]),
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_TYPES[file.mimetype]) {
    const err = new Error("Only JPG or PNG images are allowed");
    err.code = "INVALID_FILE_TYPE";
    return cb(err);
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

// Turns upload errors into clean 400 responses instead of Express's default error page.
export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File must be 5 MB or less"
        : err.message;
    return res.status(400).json({ message });
  }
  if (err.code === "INVALID_FILE_TYPE") {
    return res.status(400).json({ message: err.message });
  }
  next(err);
};

export default upload;
