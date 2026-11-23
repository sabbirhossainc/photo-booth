// The Express app, separate from starting the server so tests can use it.
// Load and validate configuration first; exits if required settings are missing.
const config = require("./config/env");

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const db = require("./config/database");
const { errorHandler } = require("./middleware/errorHandler");

// Import routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const postRoutes = require("./routes/posts");
const notificationRoutes = require("./routes/notifications");
const uploadRoutes = require("./routes/uploads");

const app = express();

// Render (and most hosts) sit behind one reverse proxy; trust it so rate
// limits and logs see the real client IP.
app.set("trust proxy", 1);

// Security headers. The API is called cross-origin by the web app, so its
// resources must be loadable cross-origin; framing is always denied.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: { action: "deny" },
  })
);

// CORS: only allow configured browser origins. Requests without an Origin
// header (curl, server-to-server, uptime pings) are not browser requests and
// pass through without CORS headers.
const corsMiddleware = cors({
  origin: (origin, callback) => callback(null, !origin || config.corsOrigins.includes(origin)),
});
app.use(corsMiddleware);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Health check: mounted before rate limiting so scheduled pings never count
// against visitors' limits.
app.get("/api/health", async (req, res) => {
  try {
    await db.ping();
    res.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed:", error.message);
    res.status(503).json({ status: "unavailable" });
  }
});

// Rate limits: a general limit for everything, and a stricter one for
// credential and token endpoints.
const limiterOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later.", code: "RATE_LIMITED" },
};
app.use(rateLimit({ ...limiterOptions, limit: 300 }));
app.use(
  ["/api/auth/login", "/api/auth/signup", "/api/auth/refresh-token", "/api/auth/demo"],
  rateLimit({ ...limiterOptions, limit: 20 })
);
// Password reset has its own, stricter counter so it can't be used to lock
// people out of logging in (and vice versa).
app.use(["/api/auth/forgot-password", "/api/auth/reset-password"], rateLimit({ ...limiterOptions, limit: 10 }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/uploads", uploadRoutes);

// Basic route
app.get("/", (req, res) => {
  res.json({ message: "Welcome to the Photo Booth API" });
});

// Error handling middleware
app.use(errorHandler);

module.exports = app;
