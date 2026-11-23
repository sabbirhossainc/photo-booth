const db = require("../config/database");
const { createHash, randomBytes } = require("crypto");
const jwt = require("jsonwebtoken");

const RESET_TOKEN_LIFETIME_MS = 60 * 60 * 1000; // 1 hour
const RESET_TOKEN_PATTERN = /^[a-f0-9]{64}$/;

/**
 * Token model for handling password reset tokens and refresh tokens
 */
class Token {
  /**
   * Hash a reset token for storage and lookup. Only the hash is ever stored,
   * so a database leak cannot be turned into working reset links.
   * @param {String} token - Plain token
   * @returns {String} SHA-256 hex digest
   */
  static hashResetToken(token) {
    return createHash("sha256").update(token).digest("hex");
  }

  /**
   * Create a password reset token. Earlier unused tokens for the user stop
   * working but stay on record (inactive) until they expire, so requests can
   * be counted for rate limiting.
   * @param {String} userId - User ID
   * @returns {String} The plain token (to be emailed; it is not stored)
   */
  static async createPasswordResetToken(userId) {
    await db.tokens.update(
      { userId, type: "password-reset", active: true },
      { $set: { active: false } },
      { multi: true }
    );

    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_LIFETIME_MS);

    await db.tokens.insert({
      userId,
      token: Token.hashResetToken(token),
      type: "password-reset",
      active: true,
      expiresAt,
      createdAt: new Date(),
    });

    return token;
  }

  /**
   * Remove a reset token that was created but could not be delivered, so it
   * neither works nor counts against the user's hourly limit.
   * @param {String} token - Plain token
   * @returns {Number} Number of deleted records
   */
  static async discardPasswordResetToken(token) {
    return await db.tokens.remove({ token: Token.hashResetToken(token), type: "password-reset" });
  }

  /**
   * How many reset tokens were created for a user in the last hour
   * @param {String} userId - User ID
   * @returns {Number} Count
   */
  static async countRecentPasswordResets(userId) {
    return await db.tokens.count({
      userId,
      type: "password-reset",
      createdAt: { $gt: new Date(Date.now() - RESET_TOKEN_LIFETIME_MS) },
    });
  }

  /**
   * Store a refresh token
   * @param {String} userId - User ID
   * @param {String} refreshToken - Refresh token
   * @returns {Object} Token document
   */
  static async storeRefreshToken(userId, refreshToken) {
    // Expire the record at the same moment as the token itself (its exp
    // claim), so the configured lifetime is the only source of truth.
    const { exp } = jwt.decode(refreshToken) || {};
    if (!exp) {
      throw new Error("Refresh token has no expiry");
    }
    const expiresAt = new Date(exp * 1000);

    const tokenDoc = {
      userId,
      token: refreshToken,
      type: "refresh",
      expiresAt,
      createdAt: new Date(),
    };

    await db.tokens.insert(tokenDoc);
    return tokenDoc;
  }

  /**
   * Verify a refresh token
   * @param {String} token - Refresh token
   * @returns {Object} Token document
   */
  static async verifyRefreshToken(token) {
    const tokenDoc = await db.tokens.findOne({
      token,
      type: "refresh",
    });

    if (!tokenDoc) {
      throw new Error("Invalid refresh token");
    }

    if (new Date() > new Date(tokenDoc.expiresAt)) {
      // Clean up expired token
      await this.deleteToken(token);
      throw new Error("Refresh token has expired");
    }

    return tokenDoc;
  }

  /**
   * Delete refresh tokens for a user (useful for logout)
   * @param {String} userId - User ID
   * @returns {Number} Number of deleted records
   */
  static async deleteRefreshTokensForUser(userId) {
    return await db.tokens.remove({
      userId,
      type: "refresh",
    });
  }

  /**
   * Verify a password reset token
   * @param {String} token - Plain token from the emailed link
   * @returns {Object} Token document
   * @throws {Error} With code INVALID_RESET_TOKEN if unknown, replaced, used or expired
   */
  static async verifyPasswordResetToken(token) {
    const invalid = () => Object.assign(new Error("This reset link is no longer valid"), { code: "INVALID_RESET_TOKEN" });

    // Cheap shape check before touching the database
    if (typeof token !== "string" || !RESET_TOKEN_PATTERN.test(token)) throw invalid();

    const tokenDoc = await db.tokens.findOne({
      token: Token.hashResetToken(token),
      type: "password-reset",
      active: true,
    });

    if (!tokenDoc || new Date() > new Date(tokenDoc.expiresAt)) throw invalid();

    return tokenDoc;
  }

  /**
   * Delete every password reset token of a user (after a successful reset)
   * @param {String} userId - User ID
   * @returns {Number} Number of deleted records
   */
  static async deletePasswordResetTokensForUser(userId) {
    return await db.tokens.remove({ userId, type: "password-reset" });
  }

  /**
   * Delete a token
   * @param {String} token - Token
   * @returns {Number} Number of deleted records
   */
  static async deleteToken(token) {
    return await db.tokens.remove({ token });
  }
}

module.exports = Token;
