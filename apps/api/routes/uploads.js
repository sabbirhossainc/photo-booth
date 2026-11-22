const express = require("express");
const auth = require("../middleware/auth");
const media = require("../config/media");
const router = express.Router();

// Issue a short-lived signature so the browser can upload one image directly
// to Cloudinary. Body: { kind: "post" | "avatar" }
router.post("/signature", auth, (req, res) => {
  const { kind } = req.body || {};

  if (!media.KINDS.includes(kind)) {
    return res.status(400).json({ message: `kind must be one of: ${media.KINDS.join(", ")}` });
  }

  if (!media.isConfigured()) {
    return res.status(503).json({ message: "Media uploads are not configured", code: "MEDIA_UNAVAILABLE" });
  }

  res.json(media.signUpload(kind));
});

module.exports = router;
