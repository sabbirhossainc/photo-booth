const express = require("express");
const authController = require("../controllers/authController");
const catchAsync = require("../libs/catch-async");
const auth = require("../middleware/auth");
const config = require("../config/env");
const router = express.Router();

// Register a new user
router.post("/signup", catchAsync(authController.signup));

// Login a user
router.post("/login", catchAsync(authController.login));

// Log in as the shared demo account
router.post("/demo", catchAsync(authController.demoLogin));

// Password reset needs an email channel to deliver the token. There is none
// yet, so both endpoints are switched off in production.
const disabledInProduction = (req, res, next) => {
  if (config.isProduction) {
    return res.status(501).json({ message: "Password reset is not available", code: "NOT_IMPLEMENTED" });
  }
  next();
};

// Request password reset
router.post("/forgot-password", disabledInProduction, catchAsync(authController.forgotPassword));

// Reset password
router.post("/reset-password", disabledInProduction, catchAsync(authController.resetPassword));

// Refresh access token using refresh token
router.post("/refresh-token", catchAsync(authController.refreshToken));

// Logout user (optional auth middleware for clearing all tokens)
router.post("/logout", auth, catchAsync(authController.logout));

module.exports = router;
