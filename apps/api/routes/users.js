const express = require("express");
const userController = require("../controllers/userController");
const auth = require("../middleware/auth");
const optionalAuth = require("../middleware/optionalAuth");
const catchAsync = require("../libs/catch-async");
const router = express.Router();

// Get current user profile
router.get("/me", auth, catchAsync(userController.getMe));

// Get user profile by ID
router.get("/:id", optionalAuth, catchAsync(userController.getUserById));

// Update user profile
router.patch("/me", auth, catchAsync(userController.updateMe));

// Update user avatar
router.patch("/me/avatar", auth, catchAsync(userController.updateAvatar));

// Change password
router.patch("/me/password", auth, catchAsync(userController.changePassword));

// Poke another user
router.post("/:id/poke", auth, catchAsync(userController.pokeUser));

module.exports = router;
