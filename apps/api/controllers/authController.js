const User = require("../models/User");
const Token = require("../models/Token");
const bcrypt = require("bcrypt");
const config = require("../config/env");
const mailer = require("../libs/mailer");
const { generateTokens, verifyRefreshToken } = require("../config/jwt");

/**
 * Handle user signup
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Create user
    const user = await User.create({ name, email, password });

    // Generate JWT tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Store refresh token in database
    await Token.storeRefreshToken(user._id, refreshToken);

    res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(400).json({ message: error.message });
  }
};

/**
 * Handle user login
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: "Both email and password are required" });
    }

    // Find user
    const user = await User.findByEmail(email);

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Compare passwords
    const isMatch = await User.comparePassword(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Store refresh token in database
    await Token.storeRefreshToken(user._id, refreshToken);

    // Remove password from user object
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      accessToken,
      refreshToken,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const RESET_REQUESTS_PER_HOUR = 3;
const MIN_PASSWORD_LENGTH = 6;
const RESET_REQUESTED_MESSAGE = "If that email is registered, a reset link is on its way";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Handle forgot password request.
 *
 * Unknown emails, the demo account and over-limit accounts all get exactly
 * the same answer as a successful request, after a short fixed wait standing
 * in for the time sending takes, so the response never reveals whether an
 * account exists. Only a provider failure for a real account differs (503),
 * so users are not told an email is coming when it is not.
 *
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const forgotPassword = async (req, res) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";

    // Validate input
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Not configured: the same for everyone, so it reveals nothing about accounts
    if (!mailer.isAvailable()) {
      return res.status(503).json({ message: "Password reset email is temporarily unavailable", code: "EMAIL_UNAVAILABLE" });
    }

    const user = await User.findByEmail(email);
    const isDemo = user && (user.isDemo || (config.demo.email && user.email === config.demo.email));
    const overLimit = user && !isDemo && (await Token.countRecentPasswordResets(user._id)) >= RESET_REQUESTS_PER_HOUR;

    if (!user || isDemo || overLimit) {
      await sleep(config.mail.timingPadMs);
      return res.json({ message: RESET_REQUESTED_MESSAGE });
    }

    // The plain token exists only here and in the email; it is never logged
    const token = await Token.createPasswordResetToken(user._id);
    try {
      await mailer.sendPasswordResetEmail({ to: user.email, name: user.name, token });
    } catch (error) {
      await Token.discardPasswordResetToken(token);
      if (error.code === "EMAIL_UNAVAILABLE") {
        return res.status(503).json({ message: "Password reset email is temporarily unavailable", code: "EMAIL_UNAVAILABLE" });
      }
      throw error;
    }

    res.json({ message: RESET_REQUESTED_MESSAGE });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Handle password reset: set a new password from an emailed token, then end
 * every existing session of the account.
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};

    // Validate input
    if (typeof token !== "string" || typeof newPassword !== "string" || !token || !newPassword) {
      return res.status(400).json({ message: "Token and new password are required" });
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters long` });
    }

    // Verify token
    let tokenDoc;
    try {
      tokenDoc = await Token.verifyPasswordResetToken(token);
    } catch (error) {
      if (error.code === "INVALID_RESET_TOKEN") {
        return res.status(400).json({ message: error.message, code: error.code });
      }
      throw error;
    }

    // Find user
    const user = await User.findById(tokenDoc.userId);

    if (!user) {
      return res.status(400).json({ message: "This reset link is no longer valid", code: "INVALID_RESET_TOKEN" });
    }

    // The shared demo account's password must stay the same for everyone
    if (user.isDemo) {
      return res.status(403).json({ message: "The demo account's password can't be changed", code: "DEMO_READ_ONLY" });
    }

    // Hash new password and save it
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    await User.update(user._id, { password: hashedPassword });

    // The link is single-use, and every session that existed before is ended
    await Token.deletePasswordResetTokensForUser(user._id);
    await Token.deleteRefreshTokensForUser(user._id);

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Reset password error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Handle token refresh
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    // Validate input
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token is required" });
    }

    // Verify refresh token (JWT verification)
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    // Verify refresh token exists in database and is not expired
    try {
      await Token.verifyRefreshToken(refreshToken);
    } catch (error) {
      return res.status(401).json({ message: error.message });
    }

    // Find user
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate new tokens
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user);

    // Delete old refresh token and store new one
    await Token.deleteToken(refreshToken);
    await Token.storeRefreshToken(user._id, newRefreshToken);

    // Remove password from user object
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      accessToken,
      refreshToken: newRefreshToken,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Handle user logout
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      // Delete the specific refresh token
      await Token.deleteToken(refreshToken);
    }

    // If user is authenticated, delete all refresh tokens for the user
    if (req.user) {
      await Token.deleteRefreshTokensForUser(req.user._id);
    }

    res.json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Log in as the shared demo account (created by the seed script), so
 * visitors can try the app without signing up.
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const demoLogin = async (req, res) => {
  const user = await User.findDemo();

  if (!user) {
    return res.status(503).json({ message: "The demo account is not set up yet", code: "DEMO_UNAVAILABLE" });
  }

  const { accessToken, refreshToken } = generateTokens(user);
  await Token.storeRefreshToken(user._id, refreshToken);

  const { password: _, ...userWithoutPassword } = user;
  res.json({ accessToken, refreshToken, user: userWithoutPassword });
};

module.exports = {
  signup,
  login,
  demoLogin,
  forgotPassword,
  resetPassword,
  refreshToken,
  logout,
};
