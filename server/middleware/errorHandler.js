// Multer errors (wrong file size, too many files, etc.) come through as
// err.name === "MulterError" without a .status — map them to a clean 400
// instead of falling through to a generic 500.
const MULTER_ERROR_MESSAGES = {
  LIMIT_FILE_SIZE: "That photo is too large — 5MB max per file",
  LIMIT_FILE_COUNT: "Too many photos — 5 max per upload",
  LIMIT_UNEXPECTED_FILE: "Unexpected file field",
};

// Catches any error passed to next(err) (or thrown in an async route,
// since Express 5 forwards those automatically) and always responds with
// the same JSON shape: { "error": "message" }.
function errorHandler(err, req, res, next) {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  if (err.name === "MulterError") {
    const message = MULTER_ERROR_MESSAGES[err.code] || "Upload failed";
    return res.status(400).json({ error: message });
  }

  const status = err.status || 500;
  const message = status === 500 ? "Something went wrong" : err.message;

  res.status(status).json({ error: message });
}

module.exports = errorHandler;
