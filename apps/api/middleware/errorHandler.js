/**
 * Global error handling middleware.
 * Responses only ever contain a short message and, where relevant, a code;
 * stack traces and database details stay in the server log.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error("Error:", err);

  // Request body over the size limit (express.json / urlencoded)
  if (err.type === "entity.too.large" || err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "Request body is too large", code: "PAYLOAD_TOO_LARGE" });
  }

  // Malformed JSON body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed request body", code: "BAD_REQUEST" });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }

  // Default error message
  res.status(500).json({ message: "Internal server error" });
};

module.exports = { errorHandler };
