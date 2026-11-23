const { verifyAccessToken } = require("../config/jwt");
const db = require("../config/database");

/**
 * Optional authentication for public reads that personalise their response
 * (for example `likedByMe` on posts).
 *
 * - No token, or a token that is not a valid access token: anonymous request.
 * - Expired token: 401 TOKEN_EXPIRED, so a signed-in client refreshes and
 *   retries instead of silently receiving anonymous data.
 * - Valid token for an existing user: `req.user` is set.
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) return next();

    const token = authHeader.split(" ")[1];
    if (!token) return next();

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        return res.status(401).json({ message: "Access token expired", code: "TOKEN_EXPIRED" });
      }
      return next();
    }

    const user = await db.users.findOne({ _id: decoded.id });
    if (user) {
      const { password, ...userWithoutPassword } = user;
      req.user = userWithoutPassword;
    }
    next();
  } catch (error) {
    console.error("Optional auth error:", error);
    next();
  }
};

module.exports = optionalAuth;
